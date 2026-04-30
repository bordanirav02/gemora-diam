import { z } from 'zod';

const addressSchema = z.object({
  label: z.enum(['Home', 'Work', 'Other']),
  fullName: z.string().min(1, 'Full name is required'),
  line1: z.string().min(1, 'Address line 1 is required'),
  line2: z.string().optional(),
  city: z.string().min(1, 'City is required'),
  state: z.string().min(1, 'State is required'),
  zip: z.string().min(1, 'ZIP code is required'),
  country: z.string().min(1, 'Country is required'),
  isDefault: z.boolean().optional().default(false),
  phone: z.string().min(1, 'Phone number is required'),
});

const orderItemSchema = z.object({
  productId: z.string().min(1, 'Product ID is required'),
  variantSku: z.string().optional(),
  quantity: z.number().int().min(1, 'Quantity must be at least 1'),
});

export const createOrderSchema = z.object({
  items: z.array(orderItemSchema).min(1, 'Order must have at least one item'),
  shippingAddress: addressSchema,
  billingAddress: addressSchema.optional(),
  paymentMethod: z.enum(['card', 'paypal', 'cod']),
  couponCode: z.string().optional(),
  guestEmail: z.string().email().optional(),
  notes: z.string().max(500).optional(),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum([
    'pending',
    'confirmed',
    'processing',
    'shipped',
    'delivered',
    'cancelled',
    'refunded',
  ]),
  note: z.string().optional(),
});

export const addTrackingSchema = z.object({
  trackingNumber: z.string().min(1, 'Tracking number is required'),
  trackingUrl: z.string().url().optional(),
  estimatedDelivery: z.string().optional(),
});

export const validateCouponSchema = z.object({
  code: z.string().min(1, 'Coupon code is required'),
  orderAmount: z.number().positive('Order amount must be positive'),
});

export const createCouponSchema = z.object({
  code: z.string().min(1).max(20).toUpperCase(),
  type: z.enum(['percent', 'fixed', 'free_shipping']),
  value: z.number().positive(),
  minOrderAmount: z.number().positive().optional(),
  maxDiscountAmount: z.number().positive().optional(),
  usageLimit: z.number().int().positive().optional(),
  validFrom: z.string().datetime(),
  validUntil: z.string().datetime(),
  isActive: z.boolean().optional().default(true),
  applicableCategories: z.array(z.string()).optional(),
});

export const addressInputSchema = addressSchema;

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;
export type AddTrackingInput = z.infer<typeof addTrackingSchema>;
export type ValidateCouponInput = z.infer<typeof validateCouponSchema>;
export type CreateCouponInput = z.infer<typeof createCouponSchema>;
export type AddressInput = z.infer<typeof addressInputSchema>;
