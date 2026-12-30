import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { NotFoundException } from '@nestjs/common';
import { CustomerService } from './customer.service';
import { Customer } from '@/registros/customer/schema/customers.schema';

describe('CustomerService', () => {
  let service: CustomerService;
  const exec = (value: unknown) => ({
    exec: jest.fn().mockResolvedValue(value)
  });
  const customerModel = {
    create: jest.fn(),
    find: jest.fn(),
    findById: jest.fn(),
    findByIdAndUpdate: jest.fn(),
    findByIdAndDelete: jest.fn()
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CustomerService,
        { provide: getModelToken(Customer.name), useValue: customerModel }
      ]
    }).compile();
    service = module.get(CustomerService);
  });

  it('createCustomer returns the created document directly', async () => {
    const created = { _id: '1', name: 'Ana' };
    customerModel.create.mockResolvedValue(created);

    expect(await service.createCustomer({ name: 'Ana' })).toBe(created);
    expect(customerModel.create).toHaveBeenCalledWith({ name: 'Ana' });
  });

  it('getAllCustomers returns the raw array', async () => {
    const customers = [{ _id: '1' }];
    customerModel.find.mockResolvedValue(customers);

    expect(await service.getAllCustomers()).toBe(customers);
  });

  it('getCustomerById returns the customer, or throws NotFoundException', async () => {
    const customer = { _id: '1' };
    customerModel.findById.mockReturnValue(exec(customer));
    expect(await service.getCustomerById('1')).toBe(customer);

    customerModel.findById.mockReturnValue(exec(null));
    await expect(service.getCustomerById('x')).rejects.toThrow(
      NotFoundException
    );
  });

  it('updateCustomer updates with new: true, or throws NotFoundException', async () => {
    const updated = { _id: '1', name: 'Ana 2' };
    customerModel.findByIdAndUpdate.mockReturnValue(exec(updated));
    expect(await service.updateCustomer('1', { name: 'Ana 2' })).toBe(updated);
    expect(customerModel.findByIdAndUpdate).toHaveBeenCalledWith(
      '1',
      { name: 'Ana 2' },
      { new: true }
    );

    customerModel.findByIdAndUpdate.mockReturnValue(exec(null));
    await expect(service.updateCustomer('x', {})).rejects.toThrow(
      NotFoundException
    );
  });

  it('deleteCustomer returns the deleted document, or throws NotFoundException', async () => {
    const deleted = { _id: '1' };
    customerModel.findByIdAndDelete.mockReturnValue(exec(deleted));
    expect(await service.deleteCustomer('1')).toBe(deleted);

    customerModel.findByIdAndDelete.mockReturnValue(exec(null));
    await expect(service.deleteCustomer('x')).rejects.toThrow(
      NotFoundException
    );
  });
});
