import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import {
  Classification,
  ClassificationDocument,
} from '@/registros/classifications/schema/classification.schema';
import { Model } from 'mongoose';
import { AddClassificationDto } from '@/registros/classifications/dto';

@Injectable()
export class ClassificationsService {
  constructor(
    @InjectModel(Classification.name)
    private readonly classificationModel: Model<ClassificationDocument>,
  ) {}

  async createClassification(addClassificationDto: AddClassificationDto) {
    const createdClassification =
      await this.classificationModel.create(addClassificationDto);
    return createdClassification;
  }

  async getAllClassifications() {
    const classifications = await this.classificationModel.find();
    return classifications;
  }

  async deleteClassification(id: string) {
    const deletedClassification = await this.classificationModel
      .findByIdAndDelete(id)
      .exec();
    return deletedClassification;
  }
}
