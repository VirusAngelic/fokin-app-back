import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import {
  Suppliers,
  SuppliersDocument
} from '@/registros/suppliers/schema/suppliers.schema';
import { Brand, BrandDocument } from '@/registros/brands/schema/brand.schema';
import { Model } from 'mongoose';
import { AddSupplierDto } from '@/registros/suppliers/dto/add-supplier.dto';
import { UpdateSupplierDto } from '@/registros/suppliers/dto/update-supplier.dto';

@Injectable()
export class SuppliersService {
  constructor(
    @InjectModel(Suppliers.name)
    private readonly suppliersModel: Model<SuppliersDocument>,
    @InjectModel(Brand.name)
    private readonly brandModel: Model<BrandDocument>
  ) {}

  /**
   * Deduplicates the brand ids and checks that every one exists.
   * Returns undefined when no list was sent (the field stays untouched).
   */
  private async resolveBrands(ids?: string[]): Promise<string[] | undefined> {
    if (!ids) return undefined;
    const unique = [...new Set(ids)];
    if (unique.length > 0) {
      const found = await this.brandModel
        .countDocuments({ _id: { $in: unique } })
        .exec();
      if (found !== unique.length) {
        throw new BadRequestException('One or more brands do not exist');
      }
    }
    return unique;
  }

  async createSupplier(addSupplierDto: AddSupplierDto) {
    const brands = await this.resolveBrands(addSupplierDto.brands);
    const createSupplier = await this.suppliersModel.create(
      brands === undefined ? addSupplierDto : { ...addSupplierDto, brands }
    );
    return createSupplier.populate('brands');
  }

  async updateSupplier(id: string, updateSupplierDto: UpdateSupplierDto) {
    const brands = await this.resolveBrands(updateSupplierDto.brands);
    const updatedSupplier = await this.suppliersModel
      .findByIdAndUpdate(
        id,
        brands === undefined
          ? updateSupplierDto
          : { ...updateSupplierDto, brands },
        { new: true }
      )
      .populate('brands')
      .exec();
    return updatedSupplier;
  }

  async deleteSupplier(id: string): Promise<string> {
    const supplier = await this.suppliersModel.findByIdAndDelete(id).exec();
    return supplier.id;
  }

  async getAllSuppliers() {
    const suppliers = await this.suppliersModel
      .find()
      .populate('brands')
      .exec();
    return suppliers;
  }
}
