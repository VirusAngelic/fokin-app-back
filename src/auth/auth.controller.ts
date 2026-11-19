import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  UseGuards
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { SignUpDto, SignInDto, SignInPinDto } from './dto/sign.dto';
import { CurrentUser, Public } from '@nestjs/authentication';
import { Throttle } from '@nestjs/throttler';
import { RolesGuard } from '@/guards/roles/roles.guard';
import { Roles } from '@/guards/roles/roles.decorator';
import { User, UserRole } from '@/users/users.schema';

@Controller('auth')
@UseGuards(RolesGuard)
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('/sign-up')
  @Roles([UserRole.Admin])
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

  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('/sign-in-pin')
  @Public()
  @HttpCode(200)
  signInWithPin(@Body() user: SignInPinDto) {
    return this.authService.loginWithPin(user);
  }

  @Post('/sign-out')
  @HttpCode(204)
  async logout() {
    return this.authService.logout();
  }

  @Get('/me')
  me(@CurrentUser() user: User & { _id: unknown }) {
    return this.authService.whoami(user);
  }
}
