import { Module } from '@nestjs/common';
import { InventarioService } from './inventario.service';
import { InventoryController } from './inventario.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { Product, ProductSchema } from '@/inventario/schema/product.schema';
import { Sale, SaleSchema } from '@/registros/sales/schema/sales.schema';
import { Cost, CostSchema } from '@/registros/costs/schema/costs.schema';
import {
  Suppliers,
  SuppliersSchema
} from '@/registros/suppliers/schema/suppliers.schema';

import {
  Classification,
  ClassificationSchema
} from '@/registros/classifications/schema/classification.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Product.name, schema: ProductSchema },
      { name: Cost.name, schema: CostSchema },
      { name: Sale.name, schema: SaleSchema },
      { name: Suppliers.name, schema: SuppliersSchema },
      { name: Classification.name, schema: ClassificationSchema }
    ])
  ],
  controllers: [InventoryController],
  providers: [InventarioService]
})
export class InventarioModule {}
