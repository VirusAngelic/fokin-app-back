import { PartialType } from '@nestjs/mapped-types';
import { IsBoolean, IsOptional } from 'class-validator';
import { AddPaymentMethodDto } from './add-payment-method.dto';

export class UpdatePaymentMethodDto extends PartialType(AddPaymentMethodDto) {
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}
