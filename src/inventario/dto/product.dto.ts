import {
  ArrayUnique,
  IsArray,
  IsMongoId,
  IsNotEmpty,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  Min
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

  // Costs are registered apart (POST /costs/add with `product`), which sets
  // this field; it can still be given to point to an existing cost.
  @IsOptional()
  @IsMongoId()
  currentCost?: string;

  // Sale price of the product.
  @IsOptional()
  @IsNumber()
  @Min(0)
  currentPrice?: number;

  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsMongoId({ each: true })
  suppliers?: string[];

  @IsOptional()
  @IsObject()
  properties: Record<string, any>;
}
