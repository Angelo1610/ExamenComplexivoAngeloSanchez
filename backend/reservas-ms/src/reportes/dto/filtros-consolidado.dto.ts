import { IsDateString, IsEnum, IsOptional, IsUUID } from 'class-validator';
import { EstadoReserva } from '../../reserva/entities/reserva.entity';

export class FiltrosConsolidadoDto {
  @IsOptional()
  @IsDateString()
  fechaInicio?: string;

  @IsOptional()
  @IsDateString()
  fechaFin?: string;

  @IsOptional()
  @IsEnum(EstadoReserva)
  estado?: EstadoReserva;

  @IsOptional()
  @IsUUID()
  peliculaId?: string;

  @IsOptional()
  @IsUUID()
  funcionId?: string;

  @IsOptional()
  @IsUUID()
  seccionId?: string;
}
