import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Sala } from './entities/sala.entity';
import { CreateSalaDto } from './dto/create-sala.dto';
import { UpdateSalaDto } from './dto/update-sala.dto';

@Injectable()
export class SalaService {
  constructor(
    @InjectRepository(Sala)
    private salaRepository: Repository<Sala>,
  ) {}

  create(createSalaDto: CreateSalaDto): Promise<Sala> {
    const sala = this.salaRepository.create({
      nombre: createSalaDto.nombre,
      descripcion: createSalaDto.descripcion ?? null,
    });
    return this.salaRepository.save(sala);
  }

  findAll(): Promise<Sala[]> {
    return this.salaRepository.find({ order: { nombre: 'ASC' } });
  }

  async findOne(id: string): Promise<Sala> {
    const sala = await this.salaRepository.findOne({ where: { id } });
    if (!sala) throw new NotFoundException(`Sala with id ${id} not found`);
    return sala;
  }

  async update(id: string, updateSalaDto: UpdateSalaDto): Promise<Sala> {
    const sala = await this.findOne(id);
    Object.assign(sala, updateSalaDto);
    return this.salaRepository.save(sala);
  }
}
