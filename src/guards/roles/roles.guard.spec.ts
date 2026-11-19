import { Reflector } from '@nestjs/core';
import { Roles } from './roles.decorator';
import { RolesGuard } from './roles.guard';
import { UserRole } from '@/users/users.schema';
import { ExecutionContext } from '@nestjs/common/interfaces/';

class Fixture {
  @Roles([UserRole.Admin])
  adminOnly() {}

  open() {}
}

const contextFor = (handler: () => void, user?: { role: UserRole }) =>
  ({
    getHandler: () => handler,
    getClass: () => Fixture,
    switchToHttp: () => ({ getRequest: () => ({ user }) })
  }) as unknown as ExecutionContext;

describe('RolesGuard', () => {
  const guard = new RolesGuard(new Reflector());

  it('allows a route without @Roles', () => {
    const ctx = contextFor(Fixture.prototype.open);
    const result = guard.canActivate(ctx);
    expect(result).toBe(true);
  });

  it('allows an admin on an admin-only route', () => {
    const ctx = contextFor(Fixture.prototype.adminOnly, {
      role: UserRole.Admin
    });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('denies a normal user on an admin-only route', () => {
    const ctx = contextFor(Fixture.prototype.adminOnly, {
      role: UserRole.User
    });
    expect(guard.canActivate(ctx)).toBe(false);
  });

  it('denies a request with no user on an admin-only route', () => {
    const ctx = contextFor(Fixture.prototype.adminOnly);
    expect(guard.canActivate(ctx)).toBe(false);
  });
});
