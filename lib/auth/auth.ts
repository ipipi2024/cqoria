// lib/auth/auth.ts
import { NextAuthOptions } from 'next-auth';
import EmailProvider from 'next-auth/providers/email';
import { MongoDBAdapter } from '@auth/mongodb-adapter';
import clientPromise from './mongodb-client';
import dbConnect from '../db/mongoose';
import { User } from '@/models/User';

export const authOptions: NextAuthOptions = {
  adapter: MongoDBAdapter(clientPromise),
  providers: [
    EmailProvider({
      from: process.env.EMAIL_FROM!,
      sendVerificationRequest: async ({ identifier: email, url }) => {
        console.log('Attempting to send email to:', email);
        try {
          const { sendEmail } = await import('../email/sendEmail');
          await sendEmail({
            to: email,
            subject: 'Sign in to Cqoria',
            html: `
              <div style="max-width: 600px; margin: 0 auto; padding: 48px 32px; font-family: Inter, system-ui, sans-serif; background-color: #fefce8; border-radius: 12px;">
                <div style="text-align: center; margin-bottom: 32px;">
                  <div style="width: 80px; height: 80px; background-color: #059669; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; margin-bottom: 24px;">
                    <svg style="width: 40px; height: 40px; color: white;" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 8l7.89 4.26c.3.16.67.16.97 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <h1 style="color: #065f46; margin: 0 0 16px 0; font-size: 32px; font-weight: 700; line-height: 1.2;">Welcome to CQORIA</h1>
                  <p style="color: #4b5563; margin: 0 0 32px 0; font-size: 18px; line-height: 1.6;">🪄 Your magic link is ready! Click below to sign in to your account.</p>
                </div>

                <div style="background-color: #f0fdf9; border: 1px solid #bbf7d0; border-radius: 12px; padding: 24px; margin-bottom: 24px; text-align: center;">
                  <a href="${url}" style="display: inline-block; background-color: #059669; color: white; padding: 16px 32px; text-decoration: none; border-radius: 12px; font-weight: 500; font-size: 16px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1); transition: all 0.2s;">
                    Sign in to CQORIA
                  </a>
                </div>

                <div style="background-color: #f0fdf9; border: 1px solid #bbf7d0; border-radius: 12px; padding: 16px; margin-bottom: 24px;">
                  <p style="color: #065f46; margin: 0; font-size: 14px; line-height: 1.5;">
                    📱 <strong>Mobile tip:</strong> Copy and paste this link into your browser if clicking doesn't work.
                  </p>
                </div>

                <div style="text-align: center; border-top: 1px solid #bbf7d0; padding-top: 24px;">
                  <p style="color: #6b7280; margin: 0 0 8px 0; font-size: 14px;">If you didn't request this email, you can safely ignore it.</p>
                  <p style="color: #6b7280; margin: 0; font-size: 12px;">This magic link will expire in 24 hours for your security.</p>
                </div>
              </div>
            `,
          });
          console.log('Email sent successfully to:', email);
        } catch (error) {
          console.error('Failed to send email:', error);
          throw new Error(`Failed to send verification email: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
      },
    }),
  ],
  callbacks: {
    async signIn({ user, account }) {
      console.log('SignIn callback - User:', user.email, 'Account:', account?.provider);
      return true;
    },
    async session({ session, token }) {
      try {
        if (session?.user && token.sub) {
          await dbConnect();
          const user = await User.findById(token.sub).lean();
          if (user && !Array.isArray(user) && user._id) {
            session.user = {
              ...session.user,
              id: user._id.toString(),
              name: user.name || null,
              image: user.image || null,
            };
          }
        }
      } catch (error) {
        console.error('Error in session callback:', error);
      }
      return session;
    },
    async jwt({ token, user, account }) {
      if (user && account) {
        token.sub = user.id;
      }
      return token;
    },
  },
  pages: {
    signIn: '/auth/signin',
    verifyRequest: '/auth/verify-request',
    error: '/auth/error',
  },
  session: {
    strategy: 'jwt',
  },
  debug: process.env.NODE_ENV === 'development',
  events: {
    async signIn({ user, account, isNewUser }) {
      console.log('User signed in:', { email: user.email, isNewUser, provider: account?.provider });
      
      if (isNewUser && user.email && !user.name) {
        try {
          await dbConnect();
          const defaultName = user.email.split('@')[0];
          await User.findByIdAndUpdate(user.id, { 
            name: defaultName 
          });
        } catch (error) {
          console.error('Error setting default name for new user:', error);
        }
      }
    },
    async createUser({ user }) {
      console.log('New user created:', user.email);
    },
  },
};