import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SalesService } from './sales.service';
import { SalesController } from './sales.controller';
import { Sale, SaleSchema } from '@/registros/sales/schema/sales.schema';
import { Cost, CostSchema } from '@/registros/costs/schema/costs.schema';
import {
  Customer,
  CustomerSchema
} from '@/registros/customer/schema/customers.schema';
import {
  PaymentMethod,
  PaymentMethodSchema
} from '@/registros/payment-method/schema/payment-method.schema';
import { Product, ProductSchema } from '@/inventario/schema/product.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Sale.name, schema: SaleSchema },
      { name: Cost.name, schema: CostSchema },
      { name: Customer.name, schema: CustomerSchema },
      { name: PaymentMethod.name, schema: PaymentMethodSchema },
      { name: Product.name, schema: ProductSchema }
    ])
  ],
  controllers: [SalesController],
  providers: [SalesService]
})
export class SalesModule {}
