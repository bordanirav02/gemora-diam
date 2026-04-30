export type ProductCategory =
  | 'rings'
  | 'necklaces'
  | 'earrings'
  | 'bracelets'
  | 'watches'
  | 'sets';

export interface ProductImage {
  _id?: string;
  url: string;
  alt: string;
  isPrimary: boolean;
}

export interface ProductDimensions {
  length?: number;
  width?: number;
  height?: number;
  unit: 'mm' | 'cm';
}

export interface ProductVariant {
  _id?: string;
  name: string;
  sku: string;
  price?: number;
  stock: number;
  attributes: Record<string, string>;
}

export interface Product {
  _id: string;
  sku: string;
  name: string;
  slug: string;
  brand: string;
  category: ProductCategory;
  subcategory?: string;
  description: string;
  shortDescription: string;
  price: number;
  compareAtPrice?: number;
  costPrice?: number;
  images: ProductImage[];
  material: string[];
  gemstone?: string;
  caratWeight?: number;
  metalPurity?: string;
  finish?: string;
  dimensions?: ProductDimensions;
  weight?: number;
  ringSize?: string[];
  variants: ProductVariant[];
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
  createdAt: string;
  updatedAt: string;
}

export interface ProductFilters {
  category?: ProductCategory;
  minPrice?: number;
  maxPrice?: number;
  material?: string;
  rating?: number;
  isFeatured?: boolean;
  isNewArrival?: boolean;
  search?: string;
  sort?: 'price_asc' | 'price_desc' | 'newest' | 'best_selling' | 'rating' | 'featured';
  page?: number;
  limit?: number;
}
