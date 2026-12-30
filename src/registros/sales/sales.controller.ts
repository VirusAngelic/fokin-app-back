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
import { SalesService } from './sales.service';
import { AddSaleDto, UpdateSaleDto } from '@/registros/sales/dto';

@Controller('sales')
export class SalesController {
  constructor(private readonly salesService: SalesService) {}

  @Post('/add')
  async addSale(@Body() addSaleDto: AddSaleDto) {
    try {
      return await this.salesService.createSale(addSaleDto);
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new HttpException(
        error.message || 'Error creating sale',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Get()
  async getAllSales() {
    try {
      return await this.salesService.getAllSales();
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new HttpException(
        error.message || 'Error getting sales',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Get(':id')
  async getSale(@Param('id') id: string) {
    try {
      return await this.salesService.getSaleById(id);
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new HttpException(
        error.message || 'Error getting sale',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Patch(':id')
  async editSale(
    @Param('id') id: string,
    @Body() updateSaleDto: UpdateSaleDto
  ) {
    try {
      return await this.salesService.updateSale(id, updateSaleDto);
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new HttpException(
        error.message || 'Error updating sale',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Delete('/delete')
  async removeSale(@Query('id') id: string) {
    try {
      return await this.salesService.deleteSale(id);
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new HttpException(
        error.message || 'Error deleting sale',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }
}
