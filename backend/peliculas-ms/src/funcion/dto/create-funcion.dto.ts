import { IsDateString, IsEnum, IsOptional, IsString, IsUUID } from 'class-validator';
import { EstadoFuncion } from '../entities/funcion.entity';

export class CreateFuncionDto {
  @IsUUID()
  peliculaId!: string;

  @IsUUID()
  salaId!: string;

  @IsDateString()
  fecha!: string;

  @IsString()
  horaInicio!: string;

  @IsString()
  horaFin!: string;

  @IsOptional()
  @IsEnum(EstadoFuncion)
  estado?: EstadoFuncion;
}
