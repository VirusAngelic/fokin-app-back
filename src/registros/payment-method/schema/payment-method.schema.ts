import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type PaymentMethodDocument = HydratedDocument<PaymentMethod>;
@Schema()
export class PaymentMethod {
  @Prop({ required: true })
  name: string;

  @Prop({ required: true })
  description: string;

  @Prop({ type: Boolean, default: true })
  active: boolean;

  @Prop({ default: Date.now })
  createdAt: string;
}
export const PaymentMethodSchema = SchemaFactory.createForClass(PaymentMethod);
