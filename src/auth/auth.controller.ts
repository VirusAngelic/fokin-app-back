import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { AuthService } from './auth.service';
import { SignUpDto, SignInDto } from './dto/sign.dto';
import { CurrentUser, Public } from '@nestjs/authentication';
import { User } from '@/users/users.schema';
import { Throttle } from '@nestjs/throttler';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('/sign-up')
  @Public()
  signUp(@Body() user: SignUpDto) {
    return this.authService.register(user);
  }

  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('/sign-in')
  @Public()
  @HttpCode(200)
  signIn(@Body() user: SignInDto) {
    return this.authService.login(user);
  }

  @Post('/sign-out')
  @HttpCode(204)
  async logout() {
    return this.authService.logout();
  }

  @Get('me')
  me(@CurrentUser() user: User) {
    return user;
  }
}
