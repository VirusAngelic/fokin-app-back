import { Module } from '@nestjs/common';
import { BrandsService } from './brands.service';
import { BrandsController } from './brands.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { Brand, BrandSchema } from '@/registros/brands/schema/brand.schema';
import {
  Suppliers,
  SuppliersSchema
} from '@/registros/suppliers/schema/suppliers.schema';

@Module({
  controllers: [BrandsController],
  providers: [BrandsService],
  imports: [
    MongooseModule.forFeature([
      { name: Brand.name, schema: BrandSchema },
      { name: Suppliers.name, schema: SuppliersSchema }
    ])
  ]
})
export class BrandsModule {}
