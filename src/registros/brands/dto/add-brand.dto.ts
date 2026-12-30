import { IsString } from 'class-validator';

export class AddBrandDto {
  @IsString()
  description: string;

  @IsString()
  name: string;
}
