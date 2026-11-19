import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpException,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query
} from '@nestjs/common';
import { SuppliersService } from './suppliers.service';
import { AddSupplierDto } from '@/registros/suppliers/dto/add-supplier.dto';
import { UpdateSupplierDto } from '@/registros/suppliers/dto/update-supplier.dto';

@Controller('suppliers')
export class SuppliersController {
  constructor(private readonly suppliersService: SuppliersService) {}

  @Post('/add')
  @HttpCode(201)
  addSuppliers(@Body() createSupplierDto: AddSupplierDto) {
    try {
      return this.suppliersService.createSupplier(createSupplierDto);
    } catch (error) {
      throw new HttpException(
        error.message || 'Error creating supplier',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Patch(':id')
  editSupplier(
    @Param('id') id: string,
    @Body() updateSupplierDto: UpdateSupplierDto
  ) {
    return this.suppliersService.updateSupplier(id, updateSupplierDto);
  }

  @Delete('/delete')
  deleteSuppliers(@Query('id') id: string): Promise<string> {
    return this.suppliersService.deleteSupplier(id);
  }

  @Get()
  @HttpCode(200)
  getAllSuppliers() {
    return this.suppliersService.getAllSuppliers();
  }
}
