import { Type } from 'class-transformer';
import {
  IsArray,
  IsMongoId,
  IsOptional,
  IsString,
  ValidateNested
} from 'class-validator';

class PhoneNumbers {
  @IsString()
  number: string;

  @IsString()
  label: string;
}

export class AddSupplierDto {
  @IsString()
  name: string;

  @IsString()
  address: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PhoneNumbers)
  phoneNumbers: PhoneNumbers[];

  @IsOptional()
  @IsArray()
  @IsMongoId({ each: true })
  brands?: string[];
}
