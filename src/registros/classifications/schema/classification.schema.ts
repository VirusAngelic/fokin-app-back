import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type ClassificationDocument = HydratedDocument<Classification>;

@Schema({ versionKey: false })
export class Classification {
  @Prop()
  name: string;

  @Prop()
  description: string;

  @Prop({ type: Map, of: String })
  properties: Map<string, string>;
}
export const ClassificationSchema =
  SchemaFactory.createForClass(Classification);
