import { Test, TestingModule } from '@nestjs/testing';
import { ClassificationsController } from './classifications.controller';
import { ClassificationsService } from './classifications.service';

describe('ClassificationsController', () => {
  let controller: ClassificationsController;
  const classificationsService = {
    createClassification: jest.fn(),
    getAllClassifications: jest.fn(),
    updateClassification: jest.fn(),
    deleteClassification: jest.fn()
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ClassificationsController],
      providers: [
        { provide: ClassificationsService, useValue: classificationsService }
      ]
    }).compile();

    controller = module.get<ClassificationsController>(
      ClassificationsController
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('addClassification returns the service result directly', async () => {
    const created = { _id: '1', name: 'Electronics' };
    classificationsService.createClassification.mockResolvedValue(created);

    const result = await controller.addClassification({
      name: 'Electronics'
    } as any);

    expect(result).toBe(created);
  });

  it('getAllClassification returns the service result directly', async () => {
    const classifications = [{ _id: '1' }];
    classificationsService.getAllClassifications.mockResolvedValue(
      classifications
    );

    const result = await controller.getAllClassification();

    expect(result).toBe(classifications);
  });

  it('removeClassification returns the service result directly', async () => {
    const deleted = { _id: '1' };
    classificationsService.deleteClassification.mockResolvedValue(deleted);

    const result = await controller.removeClassification('1');

    expect(result).toBe(deleted);
  });

  it('editClassification forwards id and dto and returns the service result directly', async () => {
    const updated = { _id: '1', name: 'Lighting' };
    classificationsService.updateClassification.mockResolvedValue(updated);

    const result = await controller.editClassification('1', {
      name: 'Lighting'
    });

    expect(classificationsService.updateClassification).toHaveBeenCalledWith(
      '1',
      { name: 'Lighting' }
    );
    expect(result).toBe(updated);
  });
});
