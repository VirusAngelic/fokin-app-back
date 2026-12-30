import { Test, TestingModule } from '@nestjs/testing';
import { HttpException, HttpStatus, NotFoundException } from '@nestjs/common';
import { CustomerController } from './customer.controller';
import { CustomerService } from './customer.service';

describe('CustomerController', () => {
  let controller: CustomerController;
  const service = {
    createCustomer: jest.fn(),
    getAllCustomers: jest.fn(),
    getCustomerById: jest.fn(),
    updateCustomer: jest.fn(),
    deleteCustomer: jest.fn()
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CustomerController],
      providers: [{ provide: CustomerService, useValue: service }]
    }).compile();
    controller = module.get(CustomerController);
  });

  it('addCustomer returns the service result directly', async () => {
    const created = { _id: '1', name: 'Ana' };
    service.createCustomer.mockResolvedValue(created);

    expect(await controller.addCustomer({ name: 'Ana' })).toBe(created);
  });

  it('addCustomer maps unexpected errors to a 500 HttpException', async () => {
    service.createCustomer.mockRejectedValue(new Error('boom'));

    await expect(controller.addCustomer({ name: 'Ana' })).rejects.toMatchObject(
      {
        status: HttpStatus.INTERNAL_SERVER_ERROR
      }
    );
  });

  it('getAllCustomers returns the raw array', async () => {
    const customers = [{ _id: '1' }];
    service.getAllCustomers.mockResolvedValue(customers);

    expect(await controller.getAllCustomers()).toBe(customers);
  });

  it('getCustomer keeps the 404 of the service instead of turning it into a 500', async () => {
    service.getCustomerById.mockRejectedValue(new NotFoundException('nope'));

    await expect(controller.getCustomer('x')).rejects.toMatchObject({
      status: HttpStatus.NOT_FOUND
    });
  });

  it('editCustomer passes id and body to the service', async () => {
    const updated = { _id: '1', name: 'Ana 2' };
    service.updateCustomer.mockResolvedValue(updated);

    expect(await controller.editCustomer('1', { name: 'Ana 2' })).toBe(updated);
    expect(service.updateCustomer).toHaveBeenCalledWith('1', { name: 'Ana 2' });
  });

  it('removeCustomer returns the deleted document and keeps the 404', async () => {
    service.deleteCustomer.mockResolvedValueOnce({ _id: '1' });
    expect(await controller.removeCustomer('1')).toEqual({ _id: '1' });

    service.deleteCustomer.mockRejectedValue(new NotFoundException('nope'));
    await expect(controller.removeCustomer('x')).rejects.toBeInstanceOf(
      HttpException
    );
    await expect(controller.removeCustomer('x')).rejects.toMatchObject({
      status: HttpStatus.NOT_FOUND
    });
  });
});
