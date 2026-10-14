import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Brand, BrandDocument } from '@/registros/brands/schema/brand.schema';
import { Model } from 'mongoose';
import { AddBrandDto } from '@/registros/brands/dto';

@Injectable()
export class BrandsService {
  constructor(
    @InjectModel(Brand.name) private readonly brandModel: Model<BrandDocument>,
  ) {}

  async createBrand(addBrandDto: AddBrandDto) {
    const createdBrand = await this.brandModel.create(addBrandDto);
    return createdBrand;
  }

  async getAllBrands() {
    const brands = await this.brandModel.find();
    return brands;
  }

  async deleteBrand(id: string) {
    const brand = await this.brandModel.findByIdAndDelete(id).exec();
    return brand;
  }
}
