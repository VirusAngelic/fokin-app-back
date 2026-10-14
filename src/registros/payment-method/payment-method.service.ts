import { Injectable } from '@nestjs/common';
import { AddPaymentMethodDto } from '@/registros/payment-method/dto';
import { InjectModel } from '@nestjs/mongoose';
import {
  PaymentMethod,
  PaymentMethodDocument,
} from '@/registros/payment-method/schema/payment-method.schema';
import { Model } from 'mongoose';

@Injectable()
export class PaymentMethodService {
  constructor(
    @InjectModel(PaymentMethod.name)
    private readonly paymentMethodModel: Model<PaymentMethodDocument>,
  ) {}

  async createPaymentMethod(addPaymentMethod: AddPaymentMethodDto) {
    const createdPaymentMethod =
      await this.paymentMethodModel.create(addPaymentMethod);
    return createdPaymentMethod;
  }

  async getAllPaymentMethods() {
    const paymentMethods = await this.paymentMethodModel.find();
    return paymentMethods;
  }

  async deletePaymentMethod(id: string) {
    const deletedPaymentMethod = await this.paymentMethodModel
      .findByIdAndDelete(id)
      .exec();
    if (deletedPaymentMethod === null) {
      throw new Error(`Payment method with id ${id} not found`);
    }
    return deletedPaymentMethod;
  }
}
