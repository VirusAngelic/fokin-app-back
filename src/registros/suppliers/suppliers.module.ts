import { Module } from '@nestjs/common';
import { SuppliersService } from './suppliers.service';
import { SuppliersController } from './suppliers.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { Brand, BrandSchema } from '@/registros/brands/schema/brand.schema';
import {
  Suppliers,
  SuppliersSchema
} from '@/registros/suppliers/schema/suppliers.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Suppliers.name, schema: SuppliersSchema },
      { name: Brand.name, schema: BrandSchema }
    ])
  ],
  controllers: [SuppliersController],
  providers: [SuppliersService]
})
export class SuppliersModule {}
