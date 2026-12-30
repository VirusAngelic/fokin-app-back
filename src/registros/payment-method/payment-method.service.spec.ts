import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { PaymentMethodService } from './payment-method.service';
import { PaymentMethod } from '@/registros/payment-method/schema/payment-method.schema';

describe('PaymentMethodService', () => {
  let service: PaymentMethodService;
  const paymentMethodModel = {
    create: jest.fn(),
    find: jest.fn(),
    findByIdAndUpdate: jest.fn(),
    findByIdAndDelete: jest.fn()
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PaymentMethodService,
        {
          provide: getModelToken(PaymentMethod.name),
          useValue: paymentMethodModel
        }
      ]
    }).compile();

    service = module.get<PaymentMethodService>(PaymentMethodService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('createPaymentMethod returns the created document directly, without a status/message/data wrapper', async () => {
    const created = { _id: '1', name: 'Cash' };
    paymentMethodModel.create.mockResolvedValue(created);

    const result = await service.createPaymentMethod({ name: 'Cash' } as any);

    expect(result).toBe(created);
    expect(result).not.toHaveProperty('status');
    expect(result).not.toHaveProperty('message');
    expect(result).not.toHaveProperty('data');
  });

  it('getAllPaymentMethods returns the raw array directly', async () => {
    const paymentMethods = [{ _id: '1' }, { _id: '2' }];
    paymentMethodModel.find.mockResolvedValue(paymentMethods);

    const result = await service.getAllPaymentMethods();

    expect(result).toBe(paymentMethods);
  });

  it('updatePaymentMethod updates by id with new: true and can toggle active', async () => {
    const updated = { _id: '1', active: false };
    paymentMethodModel.findByIdAndUpdate.mockReturnValue({
      exec: jest.fn().mockResolvedValue(updated)
    });

    const result = await service.updatePaymentMethod('1', { active: false });

    expect(paymentMethodModel.findByIdAndUpdate).toHaveBeenCalledWith(
      '1',
      { active: false },
      { new: true }
    );
    expect(result).toBe(updated);
  });

  it('updatePaymentMethod throws NotFoundException when the id does not exist', async () => {
    paymentMethodModel.findByIdAndUpdate.mockReturnValue({
      exec: jest.fn().mockResolvedValue(null)
    });

    await expect(
      service.updatePaymentMethod('missing-id', { name: 'x' })
    ).rejects.toThrow(NotFoundException);
  });

  it('deletePaymentMethod returns the deleted document when found', async () => {
    const deleted = { _id: '1' };
    paymentMethodModel.findByIdAndDelete.mockReturnValue({
      exec: jest.fn().mockResolvedValue(deleted)
    });

    const result = await service.deletePaymentMethod('1');

    expect(result).toBe(deleted);
  });

  it('deletePaymentMethod throws when the id does not exist, instead of returning an empty/{status:500} body', async () => {
    paymentMethodModel.findByIdAndDelete.mockReturnValue({
      exec: jest.fn().mockResolvedValue(null)
    });

    await expect(service.deletePaymentMethod('missing-id')).rejects.toThrow();
  });
});
