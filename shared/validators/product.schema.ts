import { z } from 'zod';

const productVariantSchema = z.object({
  name: z.string().min(1),
  sku: z.string().min(1),
  price: z.number().positive().optional(),
  stock: z.number().int().min(0),
  attributes: z.record(z.string()),
});

const productImageSchema = z.object({
  url: z.string().url(),
  alt: z.string().min(1),
  isPrimary: z.boolean(),
});

export const createProductSchema = z.object({
  sku: z.string().min(1, 'SKU is required').max(50),
  name: z.string().min(1, 'Name is required').max(200),
  brand: z.string().min(1, 'Brand is required'),
  category: z.enum(['rings', 'necklaces', 'earrings', 'bracelets', 'watches', 'sets']),
  subcategory: z.string().optional(),
  description: z.string().min(1, 'Description is required'),
  shortDescription: z.string().min(1).max(500),
  price: z.number().positive('Price must be positive'),
  compareAtPrice: z.number().positive().optional(),
  costPrice: z.number().positive().optional(),
  images: z.array(productImageSchema).optional().default([]),
  material: z.array(z.string()).min(1, 'At least one material is required'),
  gemstone: z.string().optional(),
  caratWeight: z.number().positive().optional(),
  metalPurity: z.string().optional(),
  finish: z.string().optional(),
  dimensions: z
    .object({
      length: z.number().positive().optional(),
      width: z.number().positive().optional(),
      height: z.number().positive().optional(),
      unit: z.enum(['mm', 'cm']),
    })
    .optional(),
  weight: z.number().positive().optional(),
  ringSize: z.array(z.string()).optional(),
  variants: z.array(productVariantSchema).optional().default([]),
  stock: z.number().int().min(0, 'Stock cannot be negative'),
  lowStockThreshold: z.number().int().min(0).default(5),
  tags: z.array(z.string()).optional().default([]),
  isFeatured: z.boolean().optional().default(false),
  isNewArrival: z.boolean().optional().default(false),
  isBestSeller: z.boolean().optional().default(false),
  isPublished: z.boolean().optional().default(false),
  seoTitle: z.string().max(60).optional(),
  seoDescription: z.string().max(160).optional(),
});

export const updateProductSchema = createProductSchema.partial();

export const productQuerySchema = z.object({
  category: z.enum(['rings', 'necklaces', 'earrings', 'bracelets', 'watches', 'sets']).optional(),
  minPrice: z.coerce.number().positive().optional(),
  maxPrice: z.coerce.number().positive().optional(),
  material: z.string().optional(),
  rating: z.coerce.number().min(1).max(5).optional(),
  isFeatured: z.coerce.boolean().optional(),
  isNewArrival: z.coerce.boolean().optional(),
  search: z.string().optional(),
  sort: z
    .enum(['price_asc', 'price_desc', 'newest', 'best_selling', 'rating', 'featured'])
    .optional()
    .default('featured'),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(12),
});

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type ProductQuery = z.infer<typeof productQuerySchema>;
