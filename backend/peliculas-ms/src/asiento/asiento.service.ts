import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Asiento } from './entities/asiento.entity';
import { UpdateAsientoEstadoDto } from './dto/update-asiento-estado.dto';

export interface FiltrosAsiento {
  filaId?: string;
}

@Injectable()
export class AsientoService {
  constructor(
    @InjectRepository(Asiento)
    private asientoRepository: Repository<Asiento>,
  ) {}

  findAll(filtros: FiltrosAsiento = {}): Promise<Asiento[]> {
    const where: Record<string, unknown> = {};
    if (filtros.filaId) where.fila = { id: filtros.filaId };

    return this.asientoRepository.find({
      where,
      relations: ['fila'],
      order: { numero: 'ASC' },
    });
  }

  async findOne(id: string): Promise<Asiento> {
    const asiento = await this.asientoRepository.findOne({ where: { id }, relations: ['fila'] });
    if (!asiento) throw new NotFoundException(`Asiento with id ${id} not found`);
    return asiento;
  }

  async updateEstado(id: string, dto: UpdateAsientoEstadoDto): Promise<Asiento> {
    const asiento = await this.findOne(id);
    asiento.estado = dto.estado;
    return this.asientoRepository.save(asiento);
  }
}
