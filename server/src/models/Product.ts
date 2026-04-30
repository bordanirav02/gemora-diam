import { Schema, model, Document, Types } from 'mongoose';

export interface IProductImage {
  _id?: Types.ObjectId;
  url: string;
  alt: string;
  isPrimary: boolean;
}

export interface IProductVariant {
  _id?: Types.ObjectId;
  name: string;
  sku: string;
  price?: number;
  stock: number;
  attributes: Map<string, string>;
}

export interface IProductDimensions {
  length?: number;
  width?: number;
  height?: number;
  unit: 'mm' | 'cm';
}

export interface IProduct extends Document {
  sku: string;
  name: string;
  slug: string;
  brand: string;
  category: 'rings' | 'necklaces' | 'earrings' | 'bracelets' | 'watches' | 'sets';
  subcategory?: string;
  description: string;
  shortDescription: string;
  price: number;
  compareAtPrice?: number;
  costPrice?: number;
  images: IProductImage[];
  material: string[];
  gemstone?: string;
  caratWeight?: number;
  metalPurity?: string;
  finish?: string;
  dimensions?: IProductDimensions;
  weight?: number;
  ringSize?: string[];
  variants: IProductVariant[];
  stock: number;
  lowStockThreshold: number;
  tags: string[];
  isFeatured: boolean;
  isNewArrival: boolean;
  isBestSeller: boolean;
  isPublished: boolean;
  seoTitle?: string;
  seoDescription?: string;
  rating: number;
  reviewCount: number;
  salesCount: number;
  views: number;
  createdAt: Date;
  updatedAt: Date;
}

const productImageSchema = new Schema<IProductImage>(
  {
    url: { type: String, required: true },
    alt: { type: String, required: true },
    isPrimary: { type: Boolean, default: false },
  },
  { _id: true },
);

const productVariantSchema = new Schema<IProductVariant>(
  {
    name: { type: String, required: true },
    sku: { type: String, required: true },
    price: { type: Number },
    stock: { type: Number, required: true, min: 0, default: 0 },
    attributes: { type: Map, of: String },
  },
  { _id: true },
);

const productSchema = new Schema<IProduct>(
  {
    sku: { type: String, required: true, unique: true, trim: true, uppercase: true },
    name: { type: String, required: true, trim: true, maxlength: 200 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    brand: { type: String, required: true, trim: true },
    category: {
      type: String,
      required: true,
      enum: ['rings', 'necklaces', 'earrings', 'bracelets', 'watches', 'sets'],
    },
    subcategory: { type: String, trim: true },
    description: { type: String, required: true },
    shortDescription: { type: String, required: true, maxlength: 500 },
    price: { type: Number, required: true, min: 0 },
    compareAtPrice: { type: Number, min: 0 },
    costPrice: { type: Number, min: 0, select: false },
    images: [productImageSchema],
    material: [{ type: String, required: true }],
    gemstone: { type: String },
    caratWeight: { type: Number, min: 0 },
    metalPurity: { type: String },
    finish: { type: String },
    dimensions: {
      length: Number,
      width: Number,
      height: Number,
      unit: { type: String, enum: ['mm', 'cm'], default: 'mm' },
    },
    weight: { type: Number, min: 0 },
    ringSize: [{ type: String }],
    variants: [productVariantSchema],
    stock: { type: Number, required: true, min: 0, default: 0 },
    lowStockThreshold: { type: Number, default: 5 },
    tags: [{ type: String, lowercase: true, trim: true }],
    isFeatured: { type: Boolean, default: false },
    isNewArrival: { type: Boolean, default: false },
    isBestSeller: { type: Boolean, default: false },
    isPublished: { type: Boolean, default: false },
    seoTitle: { type: String, maxlength: 60 },
    seoDescription: { type: String, maxlength: 160 },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0 },
    salesCount: { type: Number, default: 0 },
    views: { type: Number, default: 0 },
  },
  { timestamps: true },
);

productSchema.index({ slug: 1 });
productSchema.index({ sku: 1 });
productSchema.index({ category: 1 });
productSchema.index({ isPublished: 1, isFeatured: 1 });
productSchema.index({ name: 'text', description: 'text', tags: 'text' });
productSchema.index({ price: 1 });
productSchema.index({ rating: -1 });
productSchema.index({ salesCount: -1 });

export const Product = model<IProduct>('Product', productSchema);
