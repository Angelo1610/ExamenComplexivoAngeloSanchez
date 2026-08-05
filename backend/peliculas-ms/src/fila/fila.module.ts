import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FilaService } from './fila.service';
import { FilaController } from './fila.controller';
import { Fila } from './entities/fila.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Fila])],
  controllers: [FilaController],
  providers: [FilaService],
  exports: [TypeOrmModule],
})
export class FilaModule {}
