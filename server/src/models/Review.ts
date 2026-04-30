import { Schema, model, Document, Types } from 'mongoose';

export interface IReview extends Document {
  product: Types.ObjectId;
  customer: Types.ObjectId;
  orderItem?: Types.ObjectId;
  rating: 1 | 2 | 3 | 4 | 5;
  title: string;
  body: string;
  images?: string[];
  isVerifiedPurchase: boolean;
  isApproved: boolean;
  helpfulVotes: number;
  reportCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const reviewSchema = new Schema<IReview>(
  {
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    customer: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    orderItem: { type: Schema.Types.ObjectId },
    rating: { type: Number, required: true, min: 1, max: 5, enum: [1, 2, 3, 4, 5] },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    body: { type: String, required: true, trim: true, maxlength: 2000 },
    images: [{ type: String }],
    isVerifiedPurchase: { type: Boolean, default: false },
    isApproved: { type: Boolean, default: false },
    helpfulVotes: { type: Number, default: 0 },
    reportCount: { type: Number, default: 0 },
  },
  { timestamps: true },
);

reviewSchema.index({ product: 1, isApproved: 1 });
reviewSchema.index({ customer: 1 });
reviewSchema.index({ isApproved: 1, createdAt: -1 });

// Prevent duplicate reviews per customer per product
reviewSchema.index({ product: 1, customer: 1 }, { unique: true });

export const Review = model<IReview>('Review', reviewSchema);
