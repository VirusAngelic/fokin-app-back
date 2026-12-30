import {
  Body,
  Controller,
  Delete,
  Get,
  HttpException,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query
} from '@nestjs/common';
import { PaymentMethodService } from './payment-method.service';
import {
  AddPaymentMethodDto,
  UpdatePaymentMethodDto
} from '@/registros/payment-method/dto';

@Controller('payment-method')
export class PaymentMethodController {
  constructor(private readonly paymentMethodService: PaymentMethodService) {}

  @Post('/add')
  async addPayment(@Body() createPaymentMethod: AddPaymentMethodDto) {
    try {
      return await this.paymentMethodService.createPaymentMethod(
        createPaymentMethod
      );
    } catch (error) {
      throw new HttpException(
        error.message || 'Error creating payment method',
        HttpStatus.INTERNAL_SERVER_ERROR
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
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Patch(':id')
  async editPayment(
    @Param('id') id: string,
    @Body() updatePaymentMethod: UpdatePaymentMethodDto
  ) {
    try {
      return await this.paymentMethodService.updatePaymentMethod(
        id,
        updatePaymentMethod
      );
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new HttpException(
        error.message || 'Error updating payment method',
        HttpStatus.INTERNAL_SERVER_ERROR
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
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }
}
