import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { PasswordHasher, SignInService } from '@nestjs/authentication';
import { UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { User } from '@/users/users.schema';

const HASH = '$scrypt$ln=17,r=8,p=1$salt$key';

describe('AuthService', () => {
  let service: AuthService;
  const select = jest.fn();
  const model = {
    findOne: jest.fn(() => ({ select })),
    updateOne: jest.fn(),
    create: jest.fn()
  };
  const hasher = { hash: jest.fn(), verify: jest.fn() };
  const signInService = { signIn: jest.fn(), signOut: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();
    hasher.hash.mockResolvedValue(HASH);
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: getModelToken(User.name), useValue: model },
        { provide: PasswordHasher, useValue: hasher },
        { provide: SignInService, useValue: signInService }
      ]
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  describe('loginWithPin', () => {
    const dto = { userName: 'ana', PIN: '1234' };
    const stored = (PIN: string) => ({
      _id: 'id-1',
      userName: 'ana',
      fullName: 'Ana Perez',
      PIN
    });

    it('opens a session and returns the user when the hashed PIN matches', async () => {
      select.mockResolvedValue(stored(HASH));
      hasher.verify.mockResolvedValue(true);

      await expect(service.loginWithPin(dto)).resolves.toEqual({
        id: 'id-1',
        userName: 'ana',
        fullName: 'Ana Perez'
      });
      expect(select).toHaveBeenCalledWith('+PIN');
      expect(hasher.verify).toHaveBeenCalledWith('1234', HASH);
      expect(signInService.signIn).toHaveBeenCalledWith('id-1');
    });

    it('rejects a wrong PIN without opening a session', async () => {
      select.mockResolvedValue(stored(HASH));
      hasher.verify.mockResolvedValue(false);

      await expect(service.loginWithPin(dto)).rejects.toBeInstanceOf(
        UnauthorizedException
      );
      expect(signInService.signIn).not.toHaveBeenCalled();
    });

    it('rejects an unknown user, still running a (dummy) verification', async () => {
      select.mockResolvedValue(null);
      hasher.verify.mockResolvedValue(false);

      await expect(service.loginWithPin(dto)).rejects.toBeInstanceOf(
        UnauthorizedException
      );
      expect(hasher.verify).toHaveBeenCalledWith('1234', undefined);
      expect(signInService.signIn).not.toHaveBeenCalled();
    });

    it('accepts a legacy plaintext PIN and upgrades it to a hash', async () => {
      select.mockResolvedValue(stored('1234'));

      await expect(service.loginWithPin(dto)).resolves.toMatchObject({
        id: 'id-1'
      });
      expect(hasher.verify).not.toHaveBeenCalled();
      expect(model.updateOne).toHaveBeenCalledWith(
        { _id: 'id-1' },
        { $set: { PIN: HASH } }
      );
    });

    it('rejects a wrong legacy plaintext PIN and leaves it untouched', async () => {
      select.mockResolvedValue(stored('9999'));

      await expect(service.loginWithPin(dto)).rejects.toBeInstanceOf(
        UnauthorizedException
      );
      expect(model.updateOne).not.toHaveBeenCalled();
    });
  });

  describe('register', () => {
    it('stores the PIN hashed, never in plain text', async () => {
      const findOne = jest.fn().mockResolvedValue(null);
      model.findOne = findOne as never;
      model.create.mockResolvedValue({ _id: { toString: () => 'id-2' } });

      await service.register({
        userName: 'ana',
        password: 'secret-pass',
        PIN: '1234',
        sellerEmail: 'ana@example.com',
        fullName: 'Ana Perez'
      });

      expect(hasher.hash).toHaveBeenCalledWith('1234');
      expect(model.create).toHaveBeenCalledWith(
        expect.objectContaining({ PIN: HASH })
      );
    });
  });

  describe('login', () => {
    it('selects the password explicitly (it is excluded by default)', async () => {
      model.findOne = jest.fn(() => ({ select })) as never;
      select.mockResolvedValue({
        _id: 'id-1',
        userName: 'ana',
        fullName: 'Ana Perez',
        password: HASH
      });
      hasher.verify.mockResolvedValue(true);

      await service.login({ userName: 'ana', password: 'secret-pass' });

      expect(select).toHaveBeenCalledWith('+password');
      expect(hasher.verify).toHaveBeenCalledWith('secret-pass', HASH);
    });
  });
});
