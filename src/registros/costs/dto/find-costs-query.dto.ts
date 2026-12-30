import { Transform } from 'class-transformer';
import { IsBoolean, IsMongoId, IsOptional } from 'class-validator';

export class FindCostsQueryDto {
  @IsOptional()
  @IsMongoId()
  product?: string;

  @IsOptional()
  @IsMongoId()
  supplier?: string;

  // `?active=true` returns only the current price of each product/supplier.
  @IsOptional()
  @Transform(({ value }) =>
    value === 'true' ? true : value === 'false' ? false : value
  )
  @IsBoolean()
  active?: boolean;
}
