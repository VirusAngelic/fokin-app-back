import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, ObjectId } from 'mongoose';
import { Brand } from '@/registros/brands/schema/brand.schema';

export type SuppliersDocument = HydratedDocument<Suppliers>;

class PhoneNumbers {
  @Prop()
  number: string;

  @Prop()
  label: string;
}

@Schema({ versionKey: false })
export class Suppliers {
  @Prop()
  name: string;

  @Prop()
  address: string;

  @Prop({ type: [PhoneNumbers] })
  phoneNumbers: Array<PhoneNumbers>;

  // A supplier carries several brands and a brand can have several suppliers.
  @Prop({
    type: [{ type: MongooseSchema.Types.ObjectId, ref: 'Brand' }],
    default: []
  })
  brands: Array<Brand | ObjectId>;
}
export const SuppliersSchema = SchemaFactory.createForClass(Suppliers);
