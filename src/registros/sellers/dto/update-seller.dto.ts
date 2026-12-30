import { PartialType } from '@nestjs/mapped-types';
import { AddSellerDto } from './add-seller.dto';

export class UpdateSellerDto extends PartialType(AddSellerDto) {}
