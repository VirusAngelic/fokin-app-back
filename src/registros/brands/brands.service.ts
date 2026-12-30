import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Brand, BrandDocument } from '@/registros/brands/schema/brand.schema';
import {
  Suppliers,
  SuppliersDocument
} from '@/registros/suppliers/schema/suppliers.schema';
import { Model } from 'mongoose';
import { AddBrandDto, UpdateBrandDto } from '@/registros/brands/dto';

@Injectable()
export class BrandsService {
  constructor(
    @InjectModel(Brand.name) private readonly brandModel: Model<BrandDocument>,
    @InjectModel(Suppliers.name)
    private readonly suppliersModel: Model<SuppliersDocument>
  ) {}

  async createBrand(addBrandDto: AddBrandDto) {
    const createdBrand = await this.brandModel.create(addBrandDto);
    return createdBrand;
  }

  async getAllBrands() {
    const brands = await this.brandModel.find();
    return brands;
  }

  async updateBrand(id: string, updateBrandDto: UpdateBrandDto) {
    const updatedBrand = await this.brandModel
      .findByIdAndUpdate(id, updateBrandDto, { new: true })
      .exec();
    return updatedBrand;
  }

  async deleteBrand(id: string) {
    const brand = await this.brandModel.findByIdAndDelete(id).exec();
    // Keep the relation consistent: no supplier may list a deleted brand.
    if (brand) {
      await this.suppliersModel
        .updateMany({ brands: id }, { $pull: { brands: id } })
        .exec();
    }
    return brand;
  }
}
