import { Injectable } from '@nestjs/common';
import { ProductDto } from './dto/product.dto';
import { InjectModel } from '@nestjs/mongoose';
import { Product, ProductDocument } from '@/inventario/schema/product.schema';
import { Model } from 'mongoose';
import { GenerateProductQrCode } from './generators/codes-generator';

@Injectable()
export class InventarioService {
  constructor(
    @InjectModel(Product.name) private productoModel: Model<ProductDocument>,
  ) {}

  async registerProduct(registerProduct: ProductDto) {
    const register = await this.productoModel.create(registerProduct);
    return register;
  }

  findAll() {
    return this.productoModel.find();
  }

  findOne(id: string) {
    const product = this.productoModel.findById(id);
    return product;
  }

  update(id: number, _updateInventarioDto: ProductDto) {
    return `This action updates a #${id} inventario`;
  }

  remove(id: number) {
    return `This action removes a #${id} inventario`;
  }

  async generateQrCode(id: string) {
    const product = await this.productoModel.findByIdAndUpdate(
      id,
      {
        qrcode: await GenerateProductQrCode({ id }),
      },
      { new: true, runValidators: true },
    );
    return product;
  }
}
