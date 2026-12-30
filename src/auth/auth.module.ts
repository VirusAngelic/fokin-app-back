import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { SessionAuthProvider } from './session-auth.provider';
import { MongooseModule } from '@nestjs/mongoose';
import { User, UserSchema } from '@/users/users.schema';

@Module({
  controllers: [AuthController],
  providers: [AuthService, SessionAuthProvider],
  imports: [
    MongooseModule.forFeature([{ name: User.name, schema: UserSchema }])
  ]
})
export class AuthModule {}
