import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Boleto } from './entities/boleto.entity';

@Injectable()
export class BoletoService {
  constructor(
    @InjectRepository(Boleto) private readonly boletoRepository: Repository<Boleto>,
  ) {}

  async findOne(id: string, userId: string, isAdmin: boolean): Promise<Boleto> {
    const boleto = await this.boletoRepository.findOne({
      where: { id },
      relations: ['reserva', 'detalleReserva'],
    });
    if (!boleto) throw new NotFoundException(`Boleto ${id} no encontrado`);
    if (!isAdmin && boleto.reserva.clienteId !== userId) {
      throw new ForbiddenException('No puede consultar un boleto que no le pertenece');
    }
    return boleto;
  }
}
