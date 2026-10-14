import {
  IsMongoId,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
} from 'class-validator';

export class ProductDto {
  @IsString()
  name: string;

  @IsNotEmpty()
  @IsMongoId()
  brand: string;

  @IsNotEmpty()
  @IsMongoId()
  classification: string;

  @IsNotEmpty()
  @IsMongoId()
  supplier: string;

  @IsOptional()
  @IsObject()
  properties: Record<string, any>;
}
