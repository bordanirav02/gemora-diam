import { Request, Response, NextFunction } from 'express';
import { Order } from '../models/Order';
import { Product } from '../models/Product';
import { Coupon } from '../models/Coupon';
import { AppError } from '../middleware/errorHandler';
import { generateOrderNumber } from '../utils/generateOrderNumber';
import { createAdminNotification } from '../utils/createNotification';
import { sendEmail, orderConfirmationEmailHtml, orderShippedEmailHtml } from '../utils/sendEmail';
import { User } from '../models/User';
import { getIO } from '../socket';
import type { IOrder } from '../models/Order';

const TAX_RATE = 0.08;
const FREE_SHIPPING_THRESHOLD = 200;
const SHIPPING_COST = 15;

export async function createOrder(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { items, shippingAddress, billingAddress, paymentMethod, couponCode, guestEmail, notes } = req.body;
    const customerId = req.user?.id;

    // Validate items and compute pricing
    const orderItems = [];
    let subtotal = 0;

    for (const item of items) {
      const product = await Product.findById(item.productId);
      if (!product || !product.isPublished) {
        return next(new AppError(`Product ${item.productId} not found`, 404));
      }

      let price = product.price;
      let variantName: string | undefined;
      let sku = product.sku;

      if (item.variantSku) {
        const variant = product.variants.find((v) => v.sku === item.variantSku);
        if (!variant) return next(new AppError(`Variant ${item.variantSku} not found`, 404));
        if (variant.stock < item.quantity) return next(new AppError(`Insufficient stock for ${variant.name}`, 400));
        if (variant.price) price = variant.price;
        variantName = variant.name;
        sku = variant.sku;
        variant.stock -= item.quantity;
      } else {
        if (product.stock < item.quantity) return next(new AppError(`Insufficient stock for ${product.name}`, 400));
        product.stock -= item.quantity;
      }

      product.salesCount += item.quantity;
      await product.save();

      const primaryImage = product.images.find((img) => img.isPrimary) || product.images[0];
      orderItems.push({
        product: product._id,
        name: product.name,
        sku,
        image: primaryImage?.url || '',
        variant: variantName,
        quantity: item.quantity,
        unitPrice: price,
        totalPrice: price * item.quantity,
      });
      subtotal += price * item.quantity;
    }

    // Apply coupon
    let discount = 0;
    if (couponCode) {
      const coupon = await Coupon.findOne({ code: couponCode.toUpperCase(), isActive: true });
      if (coupon && new Date() >= coupon.validFrom && new Date() <= coupon.validUntil) {
        if (!coupon.usageLimit || coupon.usageCount < coupon.usageLimit) {
          if (!coupon.minOrderAmount || subtotal >= coupon.minOrderAmount) {
            if (coupon.type === 'percent') discount = (subtotal * coupon.value) / 100;
            else if (coupon.type === 'fixed') discount = coupon.value;
            if (coupon.maxDiscountAmount) discount = Math.min(discount, coupon.maxDiscountAmount);
            await Coupon.findByIdAndUpdate(coupon._id, {
              $inc: { usageCount: 1 },
              ...(customerId ? { $addToSet: { usedBy: customerId } } : {}),
            });
          }
        }
      }
    }

    const afterDiscount = subtotal - discount;
    const shippingCost = couponCode ? 0 : afterDiscount >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_COST;
    const tax = afterDiscount * TAX_RATE;
    const total = afterDiscount + shippingCost + tax;

    const orderNumber = await generateOrderNumber();
    const order = await Order.create({
      orderNumber,
      customer: customerId || undefined,
      guestEmail: customerId ? undefined : guestEmail,
      items: orderItems,
      shippingAddress,
      billingAddress,
      paymentMethod,
      couponCode: couponCode?.toUpperCase(),
      notes,
      subtotal,
      discount,
      shippingCost,
      tax,
      total,
      statusHistory: [{ status: 'pending', changedAt: new Date() }],
    });

    // Send confirmation email
    const emailTo = customerId
      ? (await User.findById(customerId).select('email firstName'))
      : null;
    if (emailTo) {
      await sendEmail({
        to: emailTo.email,
        subject: `Order Confirmed — ${orderNumber}`,
        html: orderConfirmationEmailHtml(orderNumber, emailTo.firstName, total),
      });
    } else if (guestEmail) {
      await sendEmail({
        to: guestEmail,
        subject: `Order Confirmed — ${orderNumber}`,
        html: orderConfirmationEmailHtml(orderNumber, 'Valued Customer', total),
      });
    }

    await createAdminNotification({
      type: 'new_order',
      title: 'New Order',
      message: `Order ${orderNumber} placed — $${total.toFixed(2)}`,
      link: `/orders/${order._id}`,
      metadata: { orderNumber, total },
    });

    res.status(201).json({ success: true, data: order, message: 'Order placed successfully' });
  } catch (err) { next(err); }
}

export async function getMyOrders(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Number(req.query.limit) || 10);
    const [orders, total] = await Promise.all([
      Order.find({ customer: req.user!.id }).sort('-createdAt').skip((page - 1) * limit).limit(limit),
      Order.countDocuments({ customer: req.user!.id }),
    ]);
    res.json({ success: true, data: orders, pagination: { total, page, limit, pages: Math.ceil(total / limit) } });
  } catch (err) { next(err); }
}

export async function getMyOrderById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const order = await Order.findOne({ _id: req.params.id, customer: req.user!.id });
    if (!order) return next(new AppError('Order not found', 404));
    res.json({ success: true, data: order });
  } catch (err) { next(err); }
}

export async function listAllOrders(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Number(req.query.limit) || 20);
    const filter: Record<string, unknown> = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.search) {
      filter.$or = [
        { orderNumber: new RegExp(String(req.query.search), 'i') },
        { guestEmail: new RegExp(String(req.query.search), 'i') },
      ];
    }
    if (req.query.from) filter.createdAt = { $gte: new Date(String(req.query.from)) };
    if (req.query.to) filter.createdAt = { ...(filter.createdAt as object || {}), $lte: new Date(String(req.query.to)) };

    const [orders, total] = await Promise.all([
      Order.find(filter).populate('customer', 'firstName lastName email').sort('-createdAt').skip((page - 1) * limit).limit(limit),
      Order.countDocuments(filter),
    ]);
    res.json({ success: true, data: orders, pagination: { total, page, limit, pages: Math.ceil(total / limit) } });
  } catch (err) { next(err); }
}

export async function getOrderById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const order = await Order.findById(req.params.id).populate('customer', 'firstName lastName email phone');
    if (!order) return next(new AppError('Order not found', 404));
    res.json({ success: true, data: order });
  } catch (err) { next(err); }
}

export async function updateOrderStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { status, note } = req.body;
    const order = await Order.findById(req.params.id).populate('customer', 'email firstName');
    if (!order) return next(new AppError('Order not found', 404));

    order.status = status as IOrder['status'];
    order.statusHistory.push({ status, note, changedAt: new Date(), changedBy: req.user!.id as unknown as import('mongoose').Types.ObjectId });

    if (status === 'delivered') order.deliveredAt = new Date();
    if (status === 'cancelled') order.cancelledAt = new Date();
    if (status === 'refunded') order.refundedAt = new Date();

    await order.save();

    // Emit socket event to customer and admin rooms
    const io = getIO();
    io.to(`user:${order.customer}`).emit('order:status:updated', {
      orderId: order._id,
      orderNumber: order.orderNumber,
      newStatus: status,
      updatedAt: new Date(),
    });
    io.to('admin').emit('order:status:updated', {
      orderId: order._id,
      orderNumber: order.orderNumber,
      newStatus: status,
      updatedAt: new Date(),
    });

    // Send shipped email
    if (status === 'shipped') {
      const customer = order.customer as unknown as { email: string; firstName: string } | null;
      const to = customer?.email || order.guestEmail;
      if (to) {
        await sendEmail({
          to,
          subject: `Your order ${order.orderNumber} has shipped`,
          html: orderShippedEmailHtml(order.orderNumber, customer?.firstName || 'Valued Customer', order.trackingNumber),
        });
      }
    }

    res.json({ success: true, data: order, message: 'Order status updated' });
  } catch (err) { next(err); }
}

export async function addTracking(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { trackingNumber, trackingUrl, estimatedDelivery } = req.body;
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { trackingNumber, trackingUrl, estimatedDelivery: estimatedDelivery ? new Date(estimatedDelivery) : undefined },
      { new: true },
    );
    if (!order) return next(new AppError('Order not found', 404));
    res.json({ success: true, data: order, message: 'Tracking info added' });
  } catch (err) { next(err); }
}

export async function cancelOrder(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const order = await Order.findOne({ _id: req.params.id, customer: req.user!.id });
    if (!order) return next(new AppError('Order not found', 404));
    if (order.status !== 'pending') return next(new AppError('Only pending orders can be cancelled', 400));
    order.status = 'cancelled';
    order.cancelledAt = new Date();
    order.statusHistory.push({ status: 'cancelled', note: 'Cancelled by customer', changedAt: new Date() });
    await order.save();

    await createAdminNotification({
      type: 'order_cancelled',
      title: 'Order Cancelled',
      message: `Order ${order.orderNumber} was cancelled by customer`,
      link: `/orders/${order._id}`,
    });

    res.json({ success: true, message: 'Order cancelled' });
  } catch (err) { next(err); }
}

export async function processRefund(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return next(new AppError('Order not found', 404));
    if (order.status !== 'delivered') return next(new AppError('Only delivered orders can be refunded', 400));
    order.status = 'refunded';
    order.paymentStatus = 'refunded';
    order.refundedAt = new Date();
    order.statusHistory.push({ status: 'refunded', note: 'Refund processed by admin', changedAt: new Date(), changedBy: req.user!.id as unknown as import('mongoose').Types.ObjectId });
    await order.save();
    res.json({ success: true, message: 'Refund processed' });
  } catch (err) { next(err); }
}
