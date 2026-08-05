import { ArrayMaxSize, ArrayMinSize, ArrayUnique, IsArray, IsString, IsUUID } from 'class-validator';

export class CreateReservaDto {
  @IsUUID()
  funcionId!: string;

  @IsArray()
  @ArrayMinSize(1, { message: 'Debe seleccionar al menos 1 asiento' })
  @ArrayMaxSize(6, { message: 'No se pueden reservar más de 6 asientos por compra' })
  @ArrayUnique({ message: 'No se puede repetir el mismo asiento' })
  @IsString({ each: true })
  asientoIds!: string[];
}
