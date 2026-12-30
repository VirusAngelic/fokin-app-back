import { IsNotEmpty, IsString, IsBoolean } from 'class-validator';
export class UserDto {
  @IsString()
  readonly sellerId: string;

  @IsString()
  @IsNotEmpty()
  readonly userName: string;

  @IsString()
  readonly fullName: string;

  @IsString()
  @IsNotEmpty()
  readonly sellerEmail: string;

  @IsBoolean()
  readonly isActive: boolean;
}
