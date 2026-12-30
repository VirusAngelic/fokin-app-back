import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CostsService } from './costs.service';
import { CostsController } from './costs.controller';
import { Cost, CostSchema } from '@/registros/costs/schema/costs.schema';
import { Sale, SaleSchema } from '@/registros/sales/schema/sales.schema';
import { Product, ProductSchema } from '@/inventario/schema/product.schema';
import {
  Suppliers,
  SuppliersSchema
} from '@/registros/suppliers/schema/suppliers.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Cost.name, schema: CostSchema },
      { name: Product.name, schema: ProductSchema },
      { name: Sale.name, schema: SaleSchema },
      { name: Suppliers.name, schema: SuppliersSchema }
    ])
  ],
  controllers: [CostsController],
  providers: [CostsService]
})
export class CostsModule {}
