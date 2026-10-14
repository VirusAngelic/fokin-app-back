import { Body, Controller, Delete, Get, Post, Query } from '@nestjs/common';
import { BrandsService } from './brands.service';
import { AddBrandDto } from '@/registros/brands/dto';

@Controller('brands')
export class BrandsController {
  constructor(private readonly brandsService: BrandsService) {}

  @Post('/add')
  addBrand(@Body() addBrandDto: AddBrandDto) {
    return this.brandsService.createBrand(addBrandDto);
  }

  @Get()
  getAllBrands() {
    return this.brandsService.getAllBrands();
  }

  @Delete('/delete')
  removeBrand(@Query('id') id: string) {
    return this.brandsService.deleteBrand(id);
  }
}
