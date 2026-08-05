import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Fila } from './entities/fila.entity';

export interface FiltrosFila {
  seccionId?: string;
}

@Injectable()
export class FilaService {
  constructor(
    @InjectRepository(Fila)
    private filaRepository: Repository<Fila>,
  ) {}

  findAll(filtros: FiltrosFila = {}): Promise<Fila[]> {
    const where: Record<string, unknown> = {};
    if (filtros.seccionId) where.seccion = { id: filtros.seccionId };

    return this.filaRepository.find({
      where,
      relations: ['seccion'],
      order: { orden: 'ASC' },
    });
  }

  async findOne(id: string): Promise<Fila> {
    const fila = await this.filaRepository.findOne({
      where: { id },
      relations: ['seccion', 'asientos'],
    });
    if (!fila) throw new NotFoundException(`Fila with id ${id} not found`);
    return fila;
  }
}
