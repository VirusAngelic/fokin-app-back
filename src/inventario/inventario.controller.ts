import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  HttpException,
  HttpStatus,
  Query
} from '@nestjs/common';
import { InventarioService as InventoryService } from './inventario.service';
import { ProductDto } from './dto/product.dto';
import { AddProductImageDto } from './dto/add-product-image.dto';
import { UpdateProductDto } from './dto/update-product.dto';

@Controller('inventory')
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Post('/add')
  async registerProduct(@Body() registerProduct: ProductDto) {
    try {
      return await this.inventoryService.registerProduct(registerProduct);
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new HttpException(
        error.message || 'Error creating product',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Get()
  findAll() {
    return this.inventoryService.findAll();
  }

  @Get(':id')
  findOne(@Query('id') id: string) {
    const product = this.inventoryService.findOne(id);
    if (!product) {
      throw new HttpException('Product not found', HttpStatus.NOT_FOUND);
    }
    return product;
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateInventoryDto: UpdateProductDto
  ) {
    return this.inventoryService.update(id, updateInventoryDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.inventoryService.remove(id);
  }

  @Get(':id/images')
  listImages(@Param('id') id: string) {
    return this.inventoryService.listImages(id);
  }

  @Post(':id/images')
  addImage(@Param('id') id: string, @Body() dto: AddProductImageDto) {
    return this.inventoryService.addImage(id, dto);
  }

  @Delete(':id/images/:imageId')
  removeImage(@Param('id') id: string, @Param('imageId') imageId: string) {
    return this.inventoryService.removeImage(id, imageId);
  }

  @Post(':id/generateQrCode')
  generateQrCode(@Param('id') id: string) {
    return this.inventoryService.generateQrCode(id);
  }
}
