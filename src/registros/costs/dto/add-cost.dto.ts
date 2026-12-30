import { Type } from 'class-transformer';
import {
  IsDateString,
  IsMongoId,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  ValidateNested
} from 'class-validator';

export class ExpensesDto {
  @IsOptional()
  @IsNumber()
  @Min(0)
  fixed_cost?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  variable_cost?: number;
}

export class AddCostDto {
  // When given, the new cost becomes this product's current cost.
  @IsOptional()
  @IsMongoId()
  product?: string;

  @IsMongoId()
  supplier: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  value: number;

  @IsOptional()
  @IsString()
  CFDI?: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsDateString()
  purchase_date?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => ExpensesDto)
  expenses?: ExpensesDto;
}
