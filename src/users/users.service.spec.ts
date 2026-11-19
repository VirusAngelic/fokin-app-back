import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { UsersService } from './users.service';
import { User, UserRole } from './users.schema';

describe('UsersService', () => {
  let service: UsersService;
  const model = { updateOne: jest.fn() };

  beforeEach(async () => {
    model.updateOne.mockReset();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: getModelToken(User.name), useValue: model }
      ]
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('promoteToAdmin', () => {
    it('sets the admin role and returns true when the user exists', async () => {
      model.updateOne.mockResolvedValue({ matchedCount: 1 });

      await expect(service.promoteToAdmin('ana')).resolves.toBe(true);
      expect(model.updateOne).toHaveBeenCalledWith(
        { userName: 'ana' },
        { $set: { role: UserRole.Admin } }
      );
    });

    it('returns false when the user does not exist', async () => {
      model.updateOne.mockResolvedValue({ matchedCount: 0 });

      await expect(service.promoteToAdmin('ghost')).resolves.toBe(false);
    });
  });
});
