import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import dbConnect from '@/lib/db/mongoose';
import { User } from '@/models/User';

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json();

    if (!email) {
      return NextResponse.json(
        { error: 'Email is required' },
        { status: 400 }
      );
    }

    await dbConnect();

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      // For security, we don't reveal if the email exists or not
      return NextResponse.json(
        { message: 'If an account with that email exists, we have sent a password reset link.' },
        { status: 200 }
      );
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetTokenExpiry = new Date(Date.now() + 3600000); // 1 hour from now

    // Update user with reset token
    await User.findByIdAndUpdate(user._id, {
      resetPasswordToken: resetToken,
      resetPasswordExpires: resetTokenExpiry,
    });

    // Send email with reset link
    const resetUrl = `${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/auth/reset-password?token=${resetToken}`;

    try {
      const { sendEmail } = await import('@/lib/email/sendEmail');
      await sendEmail({
        to: email,
        subject: 'Reset your CQORIA password',
        html: `
          <div style="max-width: 600px; margin: 0 auto; padding: 48px 32px; font-family: Inter, system-ui, sans-serif; background-color: #fefce8; border-radius: 12px;">
            <div style="text-align: center; margin-bottom: 32px;">
              <div style="width: 80px; height: 80px; background-color: #059669; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; margin-bottom: 24px;">
                <svg style="width: 40px; height: 40px; color: white;" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </div>
              <h1 style="color: #065f46; margin: 0 0 16px 0; font-size: 32px; font-weight: 700; line-height: 1.2;">Reset Your Password</h1>
              <p style="color: #4b5563; margin: 0 0 32px 0; font-size: 18px; line-height: 1.6;">🔒 Someone requested a password reset for your CQORIA account.</p>
            </div>

            <div style="background-color: #f0fdf9; border: 1px solid #bbf7d0; border-radius: 12px; padding: 24px; margin-bottom: 24px; text-align: center;">
              <a href="${resetUrl}" style="display: inline-block; background-color: #059669; color: white; padding: 16px 32px; text-decoration: none; border-radius: 12px; font-weight: 500; font-size: 16px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1); transition: all 0.2s;">
                Reset Your Password
              </a>
            </div>

            <div style="background-color: #fef3c7; border: 1px solid #fbbf24; border-radius: 12px; padding: 16px; margin-bottom: 24px;">
              <p style="color: #92400e; margin: 0; font-size: 14px; line-height: 1.5;">
                ⚠️ <strong>Important:</strong> This link will expire in 1 hour. If you didn't request this reset, you can safely ignore this email.
              </p>
            </div>

            <div style="text-align: center; border-top: 1px solid #bbf7d0; padding-top: 24px;">
              <p style="color: #6b7280; margin: 0 0 8px 0; font-size: 14px;">Having trouble? Copy and paste this link into your browser:</p>
              <p style="color: #059669; margin: 0; font-size: 12px; word-break: break-all;">${resetUrl}</p>
            </div>
          </div>
        `,
      });
    } catch (emailError) {
      console.error('Failed to send reset email:', emailError);
      return NextResponse.json(
        { error: 'Failed to send reset email. Please try again.' },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { message: 'If an account with that email exists, we have sent a password reset link.' },
      { status: 200 }
    );
  } catch (error) {
    console.error('Forgot password error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}