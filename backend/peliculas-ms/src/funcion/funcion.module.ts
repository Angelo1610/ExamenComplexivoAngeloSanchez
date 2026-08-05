import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FuncionService } from './funcion.service';
import { FuncionController } from './funcion.controller';
import { Funcion } from './entities/funcion.entity';
import { Pelicula } from '../pelicula/entities/pelicula.entity';
import { Sala } from '../sala/entities/sala.entity';
import { Seccion } from '../seccion/entities/seccion.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Funcion, Pelicula, Sala, Seccion])],
  controllers: [FuncionController],
  providers: [FuncionService],
})
export class FuncionModule {}
