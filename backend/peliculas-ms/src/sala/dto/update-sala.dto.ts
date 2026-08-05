import { PartialType } from '@nestjs/mapped-types';
import { IsEnum, IsOptional } from 'class-validator';
import { CreateSalaDto } from './create-sala.dto';
import { EstadoSala } from '../entities/sala.entity';

export class UpdateSalaDto extends PartialType(CreateSalaDto) {
  @IsOptional()
  @IsEnum(EstadoSala)
  estado?: EstadoSala;
}
