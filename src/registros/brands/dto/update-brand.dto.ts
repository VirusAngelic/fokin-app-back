import { PartialType } from '@nestjs/mapped-types';
import { AddBrandDto } from './add-brand.dto';

export class UpdateBrandDto extends PartialType(AddBrandDto) {}
