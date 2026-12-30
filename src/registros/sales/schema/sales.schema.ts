import { Product } from '@/inventario/schema/product.schema';
import { Cost } from '@/registros/costs/schema/costs.schema';
import { Customer } from '@/registros/customer/schema/customers.schema';
import { PaymentMethod } from '@/registros/payment-method/schema/payment-method.schema';
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { ObjectId, Schema as MongooseSchema, HydratedDocument } from 'mongoose';

@Schema({ _id: false })
class SaleItem {
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Product', required: true })
  product: Product | ObjectId;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'Cost',
    required: true,
    immutable: true
  })
  cost: Cost | ObjectId;

  @Prop({ required: true })
  quantity: number;

  @Prop({ required: true, immutable: true })
  unitPrice: number;

  @Prop({ required: true, immutable: true })
  totalPrice: number;

  @Prop()
  status: string;
}

export const SaleItemSchema = SchemaFactory.createForClass(SaleItem);

@Schema({ versionKey: false })
export class Sale {
  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'Customer',
    required: true,
    immutable: true
  })
  customer: Customer | ObjectId;

  @Prop({ immutable: true })
  saleDate: Date;

  @Prop()
  deliveryDate: Date;

  @Prop()
  notes: string;

  @Prop()
  status: string;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'PaymentMethod',
    required: true,
    immutable: true
  })
  paymentMethod: PaymentMethod | ObjectId;

  @Prop()
  amount: number;

  @Prop()
  shippingCost: number;

  @Prop()
  subtotal: number;

  @Prop()
  discount: number;

  @Prop({ type: [SaleItemSchema], default: [], immutable: true })
  items: SaleItem[];
}

export type SaleDocument = HydratedDocument<Sale>;
export const SaleSchema = SchemaFactory.createForClass(Sale);
