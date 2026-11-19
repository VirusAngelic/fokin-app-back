import { IsString } from 'class-validator';

export class AddSellerDto {
  @IsString()
  nombre: string;

  @IsString()
  apellido_paterno: string;

  @IsString()
  apellido_materno: string;

  @IsString()
  telefono: string;

  @IsString()
  curp: string;
}
