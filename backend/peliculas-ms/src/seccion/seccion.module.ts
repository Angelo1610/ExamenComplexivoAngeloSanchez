import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SeccionService } from './seccion.service';
import { SeccionController } from './seccion.controller';
import { Seccion } from './entities/seccion.entity';
import { Sala } from '../sala/entities/sala.entity';
import { Fila } from '../fila/entities/fila.entity';
import { Asiento } from '../asiento/entities/asiento.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Seccion, Sala, Fila, Asiento])],
  controllers: [SeccionController],
  providers: [SeccionService],
  exports: [TypeOrmModule],
})
export class SeccionModule {}
