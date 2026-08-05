import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Reserva } from '../reserva/entities/reserva.entity';
import { DetalleReserva } from '../reserva/entities/detalle-reserva.entity';
import { Boleto } from '../boleto/entities/boleto.entity';
import { SeedService } from './seed.service';
import { PeliculasClientModule } from '../peliculas-client/peliculas-client.module';
import { UsuariosClientModule } from '../usuarios-client/usuarios-client.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Reserva, DetalleReserva, Boleto]),
    PeliculasClientModule,
    UsuariosClientModule,
  ],
  providers: [SeedService],
})
export class SeedModule {}
