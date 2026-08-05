import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Reserva } from './entities/reserva.entity';
import { DetalleReserva } from './entities/detalle-reserva.entity';
import { Boleto } from '../boleto/entities/boleto.entity';
import { ReservaService } from './reserva.service';
import { ReservaController } from './reserva.controller';
import { PeliculasClientModule } from '../peliculas-client/peliculas-client.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Reserva, DetalleReserva, Boleto]),
    PeliculasClientModule,
  ],
  controllers: [ReservaController],
  providers: [ReservaService],
  exports: [ReservaService],
})
export class ReservaModule {}
