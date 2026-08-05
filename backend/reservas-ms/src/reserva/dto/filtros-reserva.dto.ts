import { IsDateString, IsEnum, IsOptional, IsUUID } from 'class-validator';
import { EstadoReserva } from '../entities/reserva.entity';

export class FiltrosReservaDto {
  @IsOptional()
  @IsEnum(EstadoReserva)
  estado?: EstadoReserva;

  @IsOptional()
  @IsDateString()
  fechaInicio?: string;

  @IsOptional()
  @IsDateString()
  fechaFin?: string;

  // Solo tiene efecto si quien consulta es admin; para no-admins se ignora y
  // se fuerza siempre al propio usuario (ver ReservaService.findAll).
  @IsOptional()
  @IsUUID()
  clienteId?: string;

  // Requisito del examen: el admin debe poder consultar las reservas "por
  // función y película".
  @IsOptional()
  @IsUUID()
  funcionId?: string;

  @IsOptional()
  @IsUUID()
  peliculaId?: string;
}
