import { Request, Response, NextFunction } from 'express';
import { Order } from '../models/Order';
import { User } from '../models/User';
import { Product } from '../models/Product';

function startOf(period: 'day' | 'week' | 'month'): Date {
  const d = new Date();
  if (period === 'day') { d.setHours(0, 0, 0, 0); return d; }
  if (period === 'week') { d.setDate(d.getDate() - 7); d.setHours(0, 0, 0, 0); return d; }
  d.setDate(1); d.setHours(0, 0, 0, 0); return d;
}

export async function getDashboardKPIs(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const today = startOf('day');
    const yesterday = new Date(today); yesterday.setDate(yesterday.getDate() - 1);

    const [todayOrders, yesterdayOrders, monthOrders, newUsers] = await Promise.all([
      Order.find({ createdAt: { $gte: today }, status: { $ne: 'cancelled' } }).select('total'),
      Order.find({ createdAt: { $gte: yesterday, $lt: today }, status: { $ne: 'cancelled' } }).select('total'),
      Order.find({ createdAt: { $gte: startOf('month') }, status: { $ne: 'cancelled' } }).select('total'),
      User.countDocuments({ createdAt: { $gte: today } }),
    ]);

    const todayRevenue = todayOrders.reduce((s, o) => s + o.total, 0);
    const yesterdayRevenue = yesterdayOrders.reduce((s, o) => s + o.total, 0);
    const monthRevenue = monthOrders.reduce((s, o) => s + o.total, 0);
    const aov = todayOrders.length > 0 ? todayRevenue / todayOrders.length : 0;
    const revenueChange = yesterdayRevenue > 0 ? ((todayRevenue - yesterdayRevenue) / yesterdayRevenue) * 100 : 100;

    res.json({
      success: true,
      data: {
        todayRevenue,
        revenueChange: Math.round(revenueChange * 10) / 10,
        todayOrders: todayOrders.length,
        monthOrders: monthOrders.length,
        monthRevenue,
        newUsers,
        aov: Math.round(aov * 100) / 100,
      },
    });
  } catch (err) { next(err); }
}

export async function getRevenueSeries(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const period = (req.query.period as string) || 'daily';
    const days = period === 'monthly' ? 365 : period === 'weekly' ? 84 : 30;
    const since = new Date(); since.setDate(since.getDate() - days);

    const groupFormat = period === 'monthly' ? '%Y-%m' : period === 'weekly' ? '%Y-%U' : '%Y-%m-%d';

    const data = await Order.aggregate([
      { $match: { createdAt: { $gte: since }, status: { $ne: 'cancelled' } } },
      {
        $group: {
          _id: { $dateToString: { format: groupFormat, date: '$createdAt' } },
          revenue: { $sum: '$total' },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    res.json({ success: true, data });
  } catch (err) { next(err); }
}

export async function getTopProducts(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const products = await Product.find().sort('-salesCount').limit(10).select('name sku salesCount price images');
    res.json({ success: true, data: products });
  } catch (err) { next(err); }
}

export async function getCategoryBreakdown(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const since = new Date(); since.setDate(since.getDate() - 30);
    const data = await Order.aggregate([
      { $match: { createdAt: { $gte: since }, status: { $ne: 'cancelled' } } },
      { $unwind: '$items' },
      {
        $lookup: {
          from: 'products',
          localField: 'items.product',
          foreignField: '_id',
          as: 'productInfo',
        },
      },
      { $unwind: '$productInfo' },
      {
        $group: {
          _id: '$productInfo.category',
          revenue: { $sum: '$items.totalPrice' },
          count: { $sum: '$items.quantity' },
        },
      },
      { $sort: { revenue: -1 } },
    ]);
    res.json({ success: true, data });
  } catch (err) { next(err); }
}

export async function getOrdersByStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await Order.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);
    res.json({ success: true, data });
  } catch (err) { next(err); }
}

export async function getNewUsers(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const since = new Date(); since.setDate(since.getDate() - 30);
    const data = await User.aggregate([
      { $match: { createdAt: { $gte: since } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);
    res.json({ success: true, data });
  } catch (err) { next(err); }
}

export async function getLowStock(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const products = await Product.find({
      isPublished: true,
      $expr: { $lte: ['$stock', '$lowStockThreshold'] },
    }).select('name sku stock lowStockThreshold images category').sort('stock');
    res.json({ success: true, data: products });
  } catch (err) { next(err); }
}
