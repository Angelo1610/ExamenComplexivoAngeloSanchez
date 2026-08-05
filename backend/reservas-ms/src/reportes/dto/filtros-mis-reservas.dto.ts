import { IsDateString, IsEnum, IsOptional, IsUUID } from 'class-validator';
import { EstadoReserva } from '../../reserva/entities/reserva.entity';

export class FiltrosMisReservasDto {
  @IsOptional()
  @IsDateString()
  fechaInicio?: string;

  @IsOptional()
  @IsDateString()
  fechaFin?: string;

  @IsOptional()
  @IsEnum(EstadoReserva)
  estado?: EstadoReserva;

  // Requisito del examen: "expone los reportes individuales por cliente con
  // soporte de filtros por función".
  @IsOptional()
  @IsUUID()
  funcionId?: string;
}
