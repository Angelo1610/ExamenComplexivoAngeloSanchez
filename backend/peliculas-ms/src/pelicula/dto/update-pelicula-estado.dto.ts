import { IsEnum } from 'class-validator';
import { EstadoPelicula } from '../entities/pelicula.entity';

export class UpdatePeliculaEstadoDto {
  @IsEnum(EstadoPelicula)
  estado!: EstadoPelicula;
}
