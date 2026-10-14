import { Module } from '@nestjs/common';
import { InventarioService } from './inventario.service';
import { InventoryController } from './inventario.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { Product, ProductSchema } from '@/inventario/schema/product.schema';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Product.name, schema: ProductSchema }]),
  ],
  controllers: [InventoryController],
  providers: [InventarioService],
})
export class InventarioModule {}
