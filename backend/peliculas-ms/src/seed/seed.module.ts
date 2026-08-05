import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Sala } from '../sala/entities/sala.entity';
import { Seccion } from '../seccion/entities/seccion.entity';
import { Fila } from '../fila/entities/fila.entity';
import { Asiento } from '../asiento/entities/asiento.entity';
import { Pelicula } from '../pelicula/entities/pelicula.entity';
import { Funcion } from '../funcion/entities/funcion.entity';
import { SeedService } from './seed.service';

@Module({
  imports: [TypeOrmModule.forFeature([Sala, Seccion, Fila, Asiento, Pelicula, Funcion])],
  providers: [SeedService],
})
export class SeedModule {}
