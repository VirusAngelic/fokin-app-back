import { PartialType } from '@nestjs/mapped-types';
import { AddCustomerDto } from './add-customer.dto';

export class UpdateCustomerDto extends PartialType(AddCustomerDto) {}
