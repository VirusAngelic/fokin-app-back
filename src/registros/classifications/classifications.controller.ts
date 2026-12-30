import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query
} from '@nestjs/common';
import { ClassificationsService } from './classifications.service';
import {
  AddClassificationDto,
  UpdateClassificationDto
} from '@/registros/classifications/dto';

@Controller('classifications')
export class ClassificationsController {
  constructor(
    private readonly classificationsService: ClassificationsService
  ) {}

  @Post('/add')
  addClassification(@Body() createclassificationDto: AddClassificationDto) {
    return this.classificationsService.createClassification(
      createclassificationDto
    );
  }

  @Get()
  getAllClassification() {
    return this.classificationsService.getAllClassifications();
  }

  @Patch(':id')
  editClassification(
    @Param('id') id: string,
    @Body() updateClassificationDto: UpdateClassificationDto
  ) {
    return this.classificationsService.updateClassification(
      id,
      updateClassificationDto
    );
  }

  @Delete('/delete')
  removeClassification(@Query('id') id: string) {
    return this.classificationsService.deleteClassification(id);
  }
}
