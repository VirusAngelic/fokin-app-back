import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  Customer,
  CustomerDocument
} from '@/registros/customer/schema/customers.schema';
import { AddCustomerDto, UpdateCustomerDto } from '@/registros/customer/dto';

@Injectable()
export class CustomerService {
  constructor(
    @InjectModel(Customer.name)
    private readonly customerModel: Model<CustomerDocument>
  ) {}

  async createCustomer(addCustomerDto: AddCustomerDto) {
    return await this.customerModel.create(addCustomerDto);
  }

  async getAllCustomers() {
    return await this.customerModel.find();
  }

  async getCustomerById(id: string) {
    const customer = await this.customerModel.findById(id).exec();
    if (customer === null) {
      throw new NotFoundException(`Customer with id ${id} not found`);
    }
    return customer;
  }

  async updateCustomer(id: string, updateCustomerDto: UpdateCustomerDto) {
    const updatedCustomer = await this.customerModel
      .findByIdAndUpdate(id, updateCustomerDto, { new: true })
      .exec();
    if (updatedCustomer === null) {
      throw new NotFoundException(`Customer with id ${id} not found`);
    }
    return updatedCustomer;
  }

  async deleteCustomer(id: string) {
    const deletedCustomer = await this.customerModel
      .findByIdAndDelete(id)
      .exec();
    if (deletedCustomer === null) {
      throw new NotFoundException(`Customer with id ${id} not found`);
    }
    return deletedCustomer;
  }
}
