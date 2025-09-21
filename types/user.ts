import { Document } from 'mongoose';

export interface IUser extends Document {
  _id: string;
  name?: string;
  email: string;
  emailVerified?: Date;
  image?: string;
  password: string;
  resetPasswordToken?: string;
  resetPasswordExpires?: Date;
  role: 'user' | 'admin';
  createdAt: Date;
  updatedAt: Date;
}

export type UserDocument = IUser;