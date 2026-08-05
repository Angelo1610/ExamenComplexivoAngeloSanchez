import { IsEnum } from 'class-validator';
import { EstadoAsiento } from '../entities/asiento.entity';

export class UpdateAsientoEstadoDto {
  @IsEnum(EstadoAsiento)
  estado!: EstadoAsiento;
}
