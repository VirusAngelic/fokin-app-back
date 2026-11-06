import { User } from '@/users/users.schema';
import { PasswordHasher, SignInService } from '@nestjs/authentication';
import {
  ConflictException,
  Injectable,
  UnauthorizedException
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { SignInDto, SignUpDto } from './dto/sign.dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<User>,
    private readonly passwordHasher: PasswordHasher,
    private readonly signInService: SignInService
  ) {}

  async register(user: SignUpDto) {
    const { userName, password, PIN, sellerEmail, fullName } = user;

    const userInstance = new User();
    userInstance.userName = userName;
    userInstance.password = await this.passwordHasher.hash(password);
    userInstance.PIN = PIN;
    userInstance.sellerEmail = sellerEmail;
    userInstance.fullName = fullName;
    userInstance.isActive = true;

    const resultByUserName = await this.userModel.findOne({ userName });
    const resultByEmail = await this.userModel.findOne({
      sellerEmail: sellerEmail
    });
    if (resultByUserName || resultByEmail) {
      throw new ConflictException('User already exists');
    }
    const result = await this.userModel.create(userInstance);

    return result ? this.signInService.signIn(result._id.toString()) : null;
  }

  async login(user: SignInDto) {
    const { userName, password } = user;
    const userFetched = await this.userModel
      .findOne({ userName })
      .select('+password');
    const isPasswordValid = await this.passwordHasher.verify(
      password,
      userFetched?.password
    );
    if (!userFetched || !isPasswordValid) {
      throw new UnauthorizedException('Forbidden session');
    }

    await this.signInService.signIn(userFetched._id.toString());
    return {
      id: userFetched._id,
      userName: userFetched.userName,
      fullName: userFetched.fullName
    };
  }

  logout() {
    return this.signInService.signOut();
  }
}
