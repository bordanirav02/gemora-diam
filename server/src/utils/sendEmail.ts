import nodemailer from 'nodemailer';
import { logger } from './logger';

interface EmailOptions {
  to: string;
  subject: string;
  html: string;
}

function createTransporter() {
  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: Number(process.env.EMAIL_PORT) || 587,
    secure: false,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
}

export async function sendEmail(options: EmailOptions): Promise<void> {
  try {
    const transporter = createTransporter();
    await transporter.sendMail({
      from: process.env.EMAIL_FROM,
      to: options.to,
      subject: options.subject,
      html: options.html,
    });
    logger.info(`Email sent to ${options.to}: ${options.subject}`);
  } catch (error) {
    logger.error('Failed to send email:', error);
    // Non-fatal — don't throw, just log
  }
}

export function welcomeEmailHtml(firstName: string): string {
  return `
    <div style="font-family: Georgia, serif; max-width: 600px; margin: 0 auto; padding: 40px 20px; color: #1A1A1A;">
      <h1 style="font-size: 28px; font-weight: 300; letter-spacing: 2px; border-bottom: 1px solid #B8973A; padding-bottom: 16px;">GEMORA DIAM</h1>
      <h2 style="font-size: 22px; font-weight: 300; margin-top: 32px;">Welcome, ${firstName}</h2>
      <p style="font-size: 15px; line-height: 1.8; color: #6B6560;">
        Thank you for joining Gemora Diam. Discover our curated collection of ethically sourced, handcrafted fine jewelry.
      </p>
      <a href="${process.env.CLIENT_URL}/collections" style="display: inline-block; margin-top: 24px; padding: 12px 32px; background: #1C1A17; color: #FAFAF8; text-decoration: none; font-size: 13px; letter-spacing: 2px; text-transform: uppercase;">
        Explore Collections
      </a>
    </div>
  `;
}

export function orderConfirmationEmailHtml(orderNumber: string, firstName: string, total: number): string {
  return `
    <div style="font-family: Georgia, serif; max-width: 600px; margin: 0 auto; padding: 40px 20px; color: #1A1A1A;">
      <h1 style="font-size: 28px; font-weight: 300; letter-spacing: 2px; border-bottom: 1px solid #B8973A; padding-bottom: 16px;">GEMORA DIAM</h1>
      <h2 style="font-size: 22px; font-weight: 300; margin-top: 32px;">Order Confirmed</h2>
      <p style="font-size: 15px; line-height: 1.8; color: #6B6560;">Dear ${firstName},</p>
      <p style="font-size: 15px; line-height: 1.8; color: #6B6560;">
        Your order <strong style="color: #B8973A;">${orderNumber}</strong> has been confirmed. Total: <strong>$${total.toFixed(2)}</strong>
      </p>
      <a href="${process.env.CLIENT_URL}/track-order" style="display: inline-block; margin-top: 24px; padding: 12px 32px; background: #1C1A17; color: #FAFAF8; text-decoration: none; font-size: 13px; letter-spacing: 2px; text-transform: uppercase;">
        Track Order
      </a>
    </div>
  `;
}

export function orderShippedEmailHtml(orderNumber: string, firstName: string, trackingNumber?: string): string {
  return `
    <div style="font-family: Georgia, serif; max-width: 600px; margin: 0 auto; padding: 40px 20px; color: #1A1A1A;">
      <h1 style="font-size: 28px; font-weight: 300; letter-spacing: 2px; border-bottom: 1px solid #B8973A; padding-bottom: 16px;">GEMORA DIAM</h1>
      <h2 style="font-size: 22px; font-weight: 300; margin-top: 32px;">Your Order Has Shipped</h2>
      <p style="font-size: 15px; line-height: 1.8; color: #6B6560;">Dear ${firstName},</p>
      <p style="font-size: 15px; line-height: 1.8; color: #6B6560;">
        Your order <strong style="color: #B8973A;">${orderNumber}</strong> is on its way.
        ${trackingNumber ? `Tracking number: <strong>${trackingNumber}</strong>` : ''}
      </p>
    </div>
  `;
}
