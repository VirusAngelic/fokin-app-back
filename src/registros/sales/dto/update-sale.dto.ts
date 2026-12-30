import { IsDateString, IsOptional, IsString } from 'class-validator';

// Items, customer, payment method and prices are immutable once the sale exists.
export class UpdateSaleDto {
  @IsOptional()
  @IsDateString()
  deliveryDate?: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsString()
  status?: string;
}
