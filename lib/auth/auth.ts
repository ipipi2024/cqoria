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
      server: {
        host: process.env.EMAIL_SERVER_HOST,
        port: Number(process.env.EMAIL_SERVER_PORT),
        auth: {
          user: process.env.EMAIL_SERVER_USER,
          pass: process.env.EMAIL_SERVER_PASSWORD,
        },
      },
      from: process.env.EMAIL_FROM!,
      sendVerificationRequest: async ({ identifier: email, url }) => {
        console.log('Attempting to send email to:', email);
        
        try {
          const { sendEmail } = await import('../email/sendEmail');
          await sendEmail({
            to: email,
            subject: 'Sign in to Cqoria',
            html: `
              <div style="max-width: 600px; margin: 0 auto; padding: 20px; font-family: Arial, sans-serif;">
                <h1 style="color: #1e40af; margin-bottom: 20px;">Welcome to Cqoria</h1>
                <p style="color: #374151; margin-bottom: 20px;">Click the link below to sign in to your account:</p>
                <a href="${url}" style="display: inline-block; background-color: #3b82f6; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">Sign in to Cqoria</a>
                <p style="color: #6b7280; margin-top: 20px; font-size: 14px;">If you didn't request this email, you can safely ignore it.</p>
                <p style="color: #6b7280; font-size: 12px; margin-top: 30px;">This link will expire in 24 hours.</p>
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