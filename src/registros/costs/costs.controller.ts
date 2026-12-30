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
import { CostsService } from './costs.service';
import {
  AddCostDto,
  FindCostsQueryDto,
  UpdateCostDto
} from '@/registros/costs/dto';

@Controller('costs')
export class CostsController {
  constructor(private readonly costsService: CostsService) {}

  @Post('/add')
  async addCost(@Body() addCostDto: AddCostDto) {
    try {
      return await this.costsService.createCost(addCostDto);
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new HttpException(
        error.message || 'Error creating cost',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Get()
  async getAllCosts(@Query() filters: FindCostsQueryDto) {
    try {
      return await this.costsService.getAllCosts(filters);
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new HttpException(
        error.message || 'Error getting costs',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Get(':id')
  async getCost(@Param('id') id: string) {
    try {
      return await this.costsService.getCostById(id);
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new HttpException(
        error.message || 'Error getting cost',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Patch(':id')
  async editCost(
    @Param('id') id: string,
    @Body() updateCostDto: UpdateCostDto
  ) {
    try {
      return await this.costsService.updateCost(id, updateCostDto);
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new HttpException(
        error.message || 'Error updating cost',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Delete(':id')
  async deleteCost(@Param('id') id: string) {
    try {
      return await this.costsService.deleteCost(id);
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new HttpException(
        error.message || 'Error deleting cost',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }
}
