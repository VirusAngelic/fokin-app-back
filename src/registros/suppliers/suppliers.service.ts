import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import {
  Suppliers,
  SuppliersDocument,
} from '@/registros/suppliers/schema/suppliers.schema';
import { Model } from 'mongoose';
import { AddSupplierDto } from '@/registros/suppliers/dto/add-supplier.dto';

@Injectable()
export class SuppliersService {
  constructor(
    @InjectModel(Suppliers.name)
    private readonly suppliersModel: Model<SuppliersDocument>,
  ) {}

  async createSupplier(addSupplierDto: AddSupplierDto) {
    console.log(addSupplierDto);
    const createSupplier = await this.suppliersModel.create(addSupplierDto);
    return createSupplier;
  }

  async deleteSupplier(id: string): Promise<string> {
    const supplier = await this.suppliersModel.findByIdAndDelete(id).exec();
    return supplier.id;
  }

  async getAllSuppliers() {
    const suppliers = await this.suppliersModel.find();
    return suppliers;
  }
}
