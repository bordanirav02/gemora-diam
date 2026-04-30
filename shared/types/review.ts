export interface Review {
  _id: string;
  product: string;
  customer: string | { _id: string; firstName: string; lastName: string; avatar?: string };
  orderItem?: string;
  rating: 1 | 2 | 3 | 4 | 5;
  title: string;
  body: string;
  images?: string[];
  isVerifiedPurchase: boolean;
  isApproved: boolean;
  helpfulVotes: number;
  reportCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateReviewInput {
  productId: string;
  rating: 1 | 2 | 3 | 4 | 5;
  title: string;
  body: string;
  images?: string[];
}

export interface ReviewAggregate {
  averageRating: number;
  totalReviews: number;
  distribution: { 1: number; 2: number; 3: number; 4: number; 5: number };
}
