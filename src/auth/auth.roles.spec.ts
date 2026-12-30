import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ValidationPipe
} from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import {
  FastifyAdapter,
  NestFastifyApplication
} from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { UserRole } from '@/users/users.schema';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

/**
 * Stands in for the session authentication, which runs globally in the real
 * app before any controller guard: it attaches the user to the request from
 * the `x-test-role` header, or leaves it unset when the header is missing.
 */
@Injectable()
class FakeSessionGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest();
    const role = request.headers['x-test-role'];
    if (role) {
      request.user = { role };
    }
    return true;
  }
}

const newUser = {
  sellerEmail: 'ana@example.com',
  fullName: 'Ana Perez',
  password: 'secret-pass',
  userName: 'ana.perez',
  PIN: '1234'
};

describe('AuthController role protection', () => {
  let app: NestFastifyApplication;
  const authService = {
    register: jest.fn(),
    login: jest.fn(),
    loginWithPin: jest.fn(),
    logout: jest.fn()
  };

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        { provide: AuthService, useValue: authService },
        { provide: APP_GUARD, useClass: FakeSessionGuard }
      ]
    }).compile();

    app = module.createNestApplication<NestFastifyApplication>(
      new FastifyAdapter()
    );
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true
      })
    );
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
  });

  afterAll(() => app.close());

  beforeEach(() => {
    jest.clearAllMocks();
    authService.register.mockResolvedValue('new-user-id');
    authService.login.mockResolvedValue({ id: '1' });
  });

  const signUp = (headers: Record<string, string>, payload: object = newUser) =>
    app.inject({ method: 'POST', url: '/auth/sign-up', headers, payload });

  it('lets an admin register a user', async () => {
    const res = await signUp({ 'x-test-role': UserRole.Admin });

    expect(res.statusCode).toBe(201);
    expect(authService.register).toHaveBeenCalledTimes(1);
  });

  it('forbids a regular user from registering a user', async () => {
    const res = await signUp({ 'x-test-role': UserRole.User });

    expect(res.statusCode).toBe(403);
    expect(authService.register).not.toHaveBeenCalled();
  });

  it('forbids a request without a user from registering a user', async () => {
    const res = await signUp({});

    expect(res.statusCode).toBe(403);
    expect(authService.register).not.toHaveBeenCalled();
  });

  it('rejects a role sent in the body, even from an admin', async () => {
    const res = await signUp(
      { 'x-test-role': UserRole.Admin },
      { ...newUser, role: UserRole.Admin }
    );

    expect(res.statusCode).toBe(400);
    expect(authService.register).not.toHaveBeenCalled();
  });

  it('does not restrict sign-in, which has no role requirement', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/auth/sign-in',
      payload: { userName: 'ana.perez', password: 'secret-pass' }
    });

    expect(res.statusCode).toBe(200);
    expect(authService.login).toHaveBeenCalledTimes(1);
  });
});
