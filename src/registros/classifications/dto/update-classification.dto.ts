import { PartialType } from '@nestjs/mapped-types';
import { AddClassificationDto } from './add-classification.dto';

export class UpdateClassificationDto extends PartialType(
  AddClassificationDto
) {}
