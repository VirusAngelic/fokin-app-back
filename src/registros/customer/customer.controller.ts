import {
  Body,
  Controller,
  Delete,
  Get,
  HttpException,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query
} from '@nestjs/common';
import { CustomerService } from './customer.service';
import { AddCustomerDto, UpdateCustomerDto } from '@/registros/customer/dto';

@Controller('customers')
export class CustomerController {
  constructor(private readonly customerService: CustomerService) {}

  @Post('/add')
  async addCustomer(@Body() addCustomerDto: AddCustomerDto) {
    try {
      return await this.customerService.createCustomer(addCustomerDto);
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new HttpException(
        error.message || 'Error creating customer',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Get()
  async getAllCustomers() {
    try {
      return await this.customerService.getAllCustomers();
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new HttpException(
        error.message || 'Error getting customers',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Get(':id')
  async getCustomer(@Param('id') id: string) {
    try {
      return await this.customerService.getCustomerById(id);
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new HttpException(
        error.message || 'Error getting customer',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Patch(':id')
  async editCustomer(
    @Param('id') id: string,
    @Body() updateCustomerDto: UpdateCustomerDto
  ) {
    try {
      return await this.customerService.updateCustomer(id, updateCustomerDto);
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new HttpException(
        error.message || 'Error updating customer',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Delete('/delete')
  async removeCustomer(@Query('id') id: string) {
    try {
      return await this.customerService.deleteCustomer(id);
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new HttpException(
        error.message || 'Error deleting customer',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }
}
