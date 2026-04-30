import { Schema, model, Document, Types } from 'mongoose';

export type NotificationType = 'new_order' | 'low_stock' | 'new_review' | 'new_user' | 'order_cancelled';

export interface INotification extends Document {
  type: NotificationType;
  title: string;
  message: string;
  link?: string;
  isRead: boolean;
  recipient: Types.ObjectId;
  metadata?: Record<string, unknown>;
  createdAt: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    type: {
      type: String,
      enum: ['new_order', 'low_stock', 'new_review', 'new_user', 'order_cancelled'],
      required: true,
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    link: { type: String },
    isRead: { type: Boolean, default: false },
    recipient: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    metadata: { type: Schema.Types.Mixed },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

notificationSchema.index({ recipient: 1, isRead: 1 });
notificationSchema.index({ createdAt: -1 });

export const Notification = model<INotification>('Notification', notificationSchema);
