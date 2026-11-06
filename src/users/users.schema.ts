import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type UserDocument = HydratedDocument<User>;

@Schema({
  timestamps: { createdAt: 'dateCreated', updatedAt: 'lastModified' }
})
export class User {
  @Prop()
  sellerId: string;

  @Prop()
  userName: string;

  @Prop()
  sellerEmail: string;

  @Prop()
  password: string;

  @Prop()
  fullName: string;

  @Prop()
  dateCreated: Date;

  @Prop()
  lastModified: Date;

  @Prop()
  isActive: boolean;

  @Prop()
  PIN: string;
}
export const UserSchema = SchemaFactory.createForClass(User);
