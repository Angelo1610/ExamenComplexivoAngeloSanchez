import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Boleto } from './entities/boleto.entity';
import { BoletoService } from './boleto.service';
import { BoletoController } from './boleto.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Boleto])],
  controllers: [BoletoController],
  providers: [BoletoService],
  exports: [BoletoService],
})
export class BoletoModule {}
