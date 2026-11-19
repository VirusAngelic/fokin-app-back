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
import { SellersService } from './sellers.service';
import { AddSellerDto } from '@/registros/sellers/dto/add-seller.dto';
import { UpdateSellerDto } from '@/registros/sellers/dto/update-seller.dto';

@Controller('sellers')
export class SellersController {
  constructor(private readonly sellersService: SellersService) {}

  @Post('/add')
  async addSeller(@Body() addSellerDto: AddSellerDto) {
    try {
      return await this.sellersService.createSeller(addSellerDto);
    } catch (error) {
      throw new HttpException(
        error.message || 'Error creating seller',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }
  @Get()
  async getAllSellers() {
    try {
      return await this.sellersService.getAllSellers();
    } catch (error) {
      throw new HttpException(
        error.message || 'Error getting sellers',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }
  @Patch(':id')
  async editSeller(
    @Param('id') id: string,
    @Body() updateSellerDto: UpdateSellerDto
  ) {
    try {
      return await this.sellersService.updateSeller(id, updateSellerDto);
    } catch (error) {
      throw new HttpException(
        error.message || 'Error updating seller',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }
  @Delete('/delete')
  async removeSeller(@Query('id') id: string) {
    try {
      return await this.sellersService.deleteSeller(id);
    } catch (error) {
      throw new HttpException(
        error.message || 'Error deleting seller',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }
}
