import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Reserva } from '../reserva/entities/reserva.entity';
import { ReportesService } from './reportes.service';
import { ReportesController } from './reportes.controller';
import { PeliculasClientModule } from '../peliculas-client/peliculas-client.module';

@Module({
  imports: [TypeOrmModule.forFeature([Reserva]), PeliculasClientModule],
  controllers: [ReportesController],
  providers: [ReportesService],
})
export class ReportesModule {}
