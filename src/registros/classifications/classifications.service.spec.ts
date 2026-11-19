import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { ClassificationsService } from './classifications.service';
import { Classification } from '@/registros/classifications/schema/classification.schema';

describe('ClassificationsService', () => {
  let service: ClassificationsService;
  const classificationModel = {
    create: jest.fn(),
    find: jest.fn(),
    findByIdAndUpdate: jest.fn(),
    findByIdAndDelete: jest.fn()
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ClassificationsService,
        {
          provide: getModelToken(Classification.name),
          useValue: classificationModel
        }
      ]
    }).compile();

    service = module.get<ClassificationsService>(ClassificationsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('createClassification returns the created document directly, without __v (versionKey: false)', async () => {
    const created = { _id: '1', name: 'Electronics' };
    classificationModel.create.mockResolvedValue(created);

    const result = await service.createClassification({
      name: 'Electronics'
    } as any);

    expect(result).toBe(created);
    expect(result).not.toHaveProperty('__v');
  });

  it('getAllClassifications returns the raw array directly', async () => {
    const classifications = [{ _id: '1' }, { _id: '2' }];
    classificationModel.find.mockResolvedValue(classifications);

    const result = await service.getAllClassifications();

    expect(result).toBe(classifications);
  });

  it('deleteClassification returns the deleted document directly, without __v (versionKey: false)', async () => {
    const deleted = { _id: '1' };
    classificationModel.findByIdAndDelete.mockReturnValue({
      exec: jest.fn().mockResolvedValue(deleted)
    });

    const result = await service.deleteClassification('1');

    expect(result).toBe(deleted);
    expect(result).not.toHaveProperty('__v');
  });

  it('updateClassification applies the partial changes and returns the updated document', async () => {
    const updated = { _id: '1', name: 'Lighting' };
    classificationModel.findByIdAndUpdate.mockReturnValue({
      exec: jest.fn().mockResolvedValue(updated)
    });

    const result = await service.updateClassification('1', {
      name: 'Lighting'
    });

    expect(classificationModel.findByIdAndUpdate).toHaveBeenCalledWith(
      '1',
      { name: 'Lighting' },
      { new: true }
    );
    expect(result).toBe(updated);
    expect(result).not.toHaveProperty('__v');
  });

  it('updateClassification returns null when the id does not exist', async () => {
    classificationModel.findByIdAndUpdate.mockReturnValue({
      exec: jest.fn().mockResolvedValue(null)
    });

    const result = await service.updateClassification('missing', {
      name: 'x'
    });

    expect(result).toBeNull();
  });
});
