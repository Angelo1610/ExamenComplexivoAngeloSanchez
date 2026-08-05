import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Pelicula, EstadoPelicula } from './entities/pelicula.entity';
import { CreatePeliculaDto } from './dto/create-pelicula.dto';
import { UpdatePeliculaDto } from './dto/update-pelicula.dto';
import { UpdatePeliculaEstadoDto } from './dto/update-pelicula-estado.dto';

export interface FiltrosPelicula {
  estado?: EstadoPelicula;
}

@Injectable()
export class PeliculaService {
  constructor(
    @InjectRepository(Pelicula)
    private peliculaRepository: Repository<Pelicula>,
  ) {}

  create(createPeliculaDto: CreatePeliculaDto): Promise<Pelicula> {
    const pelicula = this.peliculaRepository.create({
      ...createPeliculaDto,
      posterUrl: createPeliculaDto.posterUrl ?? null,
    });
    return this.peliculaRepository.save(pelicula);
  }

  findAll(filtros: FiltrosPelicula = {}): Promise<Pelicula[]> {
    const where: Record<string, unknown> = {};
    if (filtros.estado) where.estado = filtros.estado;

    return this.peliculaRepository.find({ where, order: { nombre: 'ASC' } });
  }

  async findOne(id: string): Promise<Pelicula> {
    const pelicula = await this.peliculaRepository.findOne({ where: { id } });
    if (!pelicula) throw new NotFoundException(`Pelicula with id ${id} not found`);
    return pelicula;
  }

  async update(id: string, updatePeliculaDto: UpdatePeliculaDto): Promise<Pelicula> {
    const pelicula = await this.findOne(id);
    Object.assign(pelicula, updatePeliculaDto);
    return this.peliculaRepository.save(pelicula);
  }

  async updateEstado(id: string, dto: UpdatePeliculaEstadoDto): Promise<Pelicula> {
    const pelicula = await this.findOne(id);
    pelicula.estado = dto.estado;
    return this.peliculaRepository.save(pelicula);
  }
}
