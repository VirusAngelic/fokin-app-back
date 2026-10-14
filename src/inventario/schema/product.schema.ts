import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, ObjectId } from 'mongoose';
import { Brand } from '@/registros/brands/schema/brand.schema';
import { Classification } from '@/registros/classifications/schema';
import { Suppliers } from '@/registros/suppliers/schema/suppliers.schema';

@Schema()
export class Product {
  @Prop()
  name: string;

  @Prop({ type: Map, of: Object })
  properties: Map<string, any>;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Brand', isRequired: true })
  brand: Brand | ObjectId;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'Classification',
    isRequired: true,
  })
  classification: Classification | ObjectId;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'Suppliers',
    isRequired: true,
  })
  supplier: Suppliers | ObjectId;

  @Prop({ type: Buffer })
  qrcode: Buffer;
}

export type ProductDocument = HydratedDocument<Product>;
export const ProductSchema = SchemaFactory.createForClass(Product);
