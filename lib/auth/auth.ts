// lib/auth/auth.ts
import { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import { MongoDBAdapter } from '@auth/mongodb-adapter';
import clientPromise from './mongodb-client';
import dbConnect from '../db/mongoose';
import { User } from '@/models/User';
import { IUser } from '@/types/user';
import bcrypt from 'bcrypt';

export const authOptions: NextAuthOptions = {
  adapter: MongoDBAdapter(clientPromise),
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' }
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        try {
          await dbConnect();

          const user = await User.findOne({ email: credentials.email }).lean() as IUser | null;

          if (!user || !user.password) {
            return null;
          }

          const isPasswordValid = await bcrypt.compare(credentials.password, user.password);

          if (!isPasswordValid) {
            return null;
          }

          return {
            id: user._id.toString(),
            email: user.email,
            name: user.name,
            image: user.image,
          };
        } catch (error) {
          console.error('Authentication error:', error);
          return null;
        }
      }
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
    error: '/auth/error',
  },
  session: {
    strategy: 'jwt',
  },
  debug: process.env.NODE_ENV === 'development',
  events: {
    async signIn({ user, account, isNewUser }) {
      console.log('User signed in:', { email: user.email, isNewUser, provider: account?.provider });
    },
  },
};