import { Test, TestingModule } from '@nestjs/testing';
import { HttpException, HttpStatus } from '@nestjs/common';
import { PaymentMethodController } from './payment-method.controller';
import { PaymentMethodService } from './payment-method.service';

describe('PaymentMethodController', () => {
  let controller: PaymentMethodController;
  const paymentMethodService = {
    createPaymentMethod: jest.fn(),
    getAllPaymentMethods: jest.fn(),
    deletePaymentMethod: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PaymentMethodController],
      providers: [
        { provide: PaymentMethodService, useValue: paymentMethodService },
      ],
    }).compile();

    controller = module.get<PaymentMethodController>(PaymentMethodController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('addPayment returns the service result directly, without a status/message/data wrapper', async () => {
    const created = { _id: '1', name: 'Cash' };
    paymentMethodService.createPaymentMethod.mockResolvedValue(created);

    const result = await controller.addPayment({ name: 'Cash' } as any);

    expect(result).toBe(created);
  });

  it('addPayment throws a real HttpException when the service fails, instead of a 200/201 with status:500 in the body', async () => {
    paymentMethodService.createPaymentMethod.mockRejectedValue(
      new Error('boom'),
    );

    await expect(controller.addPayment({} as any)).rejects.toThrow(
      HttpException,
    );
    try {
      await controller.addPayment({} as any);
    } catch (error) {
      expect(error.getStatus()).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
    }
  });

  it('getAllPayment returns the raw array directly', async () => {
    const paymentMethods = [{ _id: '1' }];
    paymentMethodService.getAllPaymentMethods.mockResolvedValue(paymentMethods);

    const result = await controller.getAllPayment();

    expect(result).toBe(paymentMethods);
  });

  it('removePayment returns the deleted document directly', async () => {
    const deleted = { _id: '1' };
    paymentMethodService.deletePaymentMethod.mockResolvedValue(deleted);

    const result = await controller.removePayment('1');

    expect(result).toBe(deleted);
  });

  it('removePayment throws a real HttpException when the id does not exist', async () => {
    paymentMethodService.deletePaymentMethod.mockRejectedValue(
      new Error('Payment method with id missing-id not found'),
    );

    await expect(controller.removePayment('missing-id')).rejects.toThrow(
      HttpException,
    );
  });
});
