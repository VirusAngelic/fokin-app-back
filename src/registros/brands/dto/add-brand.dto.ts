import { IsString, IsUrl } from 'class-validator';

export class AddBrandDto {
  @IsString()
  description: string;

  @IsString()
  name: string;

  @IsUrl()
  website: string;
}
