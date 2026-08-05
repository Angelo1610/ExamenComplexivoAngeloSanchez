import { IsEnum, IsInt, IsOptional, IsString, IsUUID, Length, Max, Min } from 'class-validator';
import { TipoSeccion } from '../entities/seccion.entity';

export class CreateSeccionDto {
  @IsUUID()
  salaId!: string;

  @IsString()
  @Length(1, 100)
  nombre!: string;

  @IsOptional()
  @IsString()
  @Length(0, 255)
  descripcion?: string;

  @IsEnum(TipoSeccion)
  tipo!: TipoSeccion;

  @IsInt()
  @Min(1)
  @Max(26)
  filas!: number;

  @IsInt()
  @Min(1)
  @Max(50)
  asientosPorFila!: number;

  // NOTA: `precio` NUNCA se acepta desde el cliente. El servicio lo asigna
  // internamente según `tipo` (VIP=15.00, DBOX=10.00, GENERAL=5.00).
}
