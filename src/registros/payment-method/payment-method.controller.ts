import {
  Body,
  Controller,
  Delete,
  Get,
  HttpException,
  HttpStatus,
  Post,
  Query,
} from '@nestjs/common';
import { PaymentMethodService } from './payment-method.service';
import { AddPaymentMethodDto } from '@/registros/payment-method/dto';

@Controller('payment-method')
export class PaymentMethodController {
  constructor(private readonly paymentMethodService: PaymentMethodService) {}

  @Post('/add')
  async addPayment(@Body() createPaymentMethod: AddPaymentMethodDto) {
    try {
      return await this.paymentMethodService.createPaymentMethod(
        createPaymentMethod,
      );
    } catch (error) {
      throw new HttpException(
        error.message || 'Error creating payment method',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Get()
  async getAllPayment() {
    try {
      return await this.paymentMethodService.getAllPaymentMethods();
    } catch (error) {
      throw new HttpException(
        error.message || 'Error getting payment methods',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Delete('/delete')
  async removePayment(@Query('id') id: string) {
    try {
      return await this.paymentMethodService.deletePaymentMethod(id);
    } catch (error) {
      throw new HttpException(
        error.message || 'Error deleting payment method',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
