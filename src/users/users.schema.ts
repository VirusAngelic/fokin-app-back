import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type UserDocument = HydratedDocument<User>;

export enum UserRole {
  Admin = 'admin',
  User = 'user'
}

@Schema({
  timestamps: { createdAt: 'dateCreated', updatedAt: 'lastModified' }
})
export class User {
  @Prop()
  sellerId: string;

  @Prop({ unique: true })
  userName: string;

  @Prop({ unique: true })
  sellerEmail: string;

  @Prop({ select: false })
  password: string;

  @Prop()
  fullName: string;

  @Prop()
  dateCreated: Date;

  @Prop()
  lastModified: Date;

  @Prop()
  isActive: boolean;

  @Prop({ type: String, enum: Object.values(UserRole), default: UserRole.User })
  role: UserRole;

  @Prop({ select: false })
  PIN: string;
}
export const UserSchema = SchemaFactory.createForClass(User);
