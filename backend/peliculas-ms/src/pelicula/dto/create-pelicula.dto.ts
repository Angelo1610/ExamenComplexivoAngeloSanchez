import { IsEnum, IsInt, IsOptional, IsString, Length, Min } from 'class-validator';
import { EstadoPelicula } from '../entities/pelicula.entity';

export class CreatePeliculaDto {
  @IsString()
  @Length(1, 150)
  nombre!: string;

  @IsString()
  descripcion!: string;

  @IsInt()
  @Min(1)
  duracionMinutos!: number;

  @IsString()
  @Length(1, 10)
  clasificacion!: string;

  @IsOptional()
  @IsEnum(EstadoPelicula)
  estado?: EstadoPelicula;

  @IsOptional()
  @IsString()
  @Length(0, 500)
  posterUrl?: string;
}
