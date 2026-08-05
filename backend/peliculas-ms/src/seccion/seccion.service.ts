import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Seccion, TipoSeccion } from './entities/seccion.entity';
import { Sala } from '../sala/entities/sala.entity';
import { Fila } from '../fila/entities/fila.entity';
import { Asiento } from '../asiento/entities/asiento.entity';
import { CreateSeccionDto } from './dto/create-seccion.dto';
import { UpdateSeccionDto } from './dto/update-seccion.dto';

// Precios fijos por tipo de sección. Controlados por el servidor: nunca se
// aceptan desde el cliente ni pueden modificarse después de la creación.
export const PRECIO_POR_TIPO: Record<TipoSeccion, number> = {
  [TipoSeccion.VIP]: 15.0,
  [TipoSeccion.DBOX]: 10.0,
  [TipoSeccion.GENERAL]: 5.0,
};

export interface FiltrosSeccion {
  salaId?: string;
}

@Injectable()
export class SeccionService {
  constructor(
    @InjectRepository(Seccion)
    private seccionRepository: Repository<Seccion>,
    @InjectRepository(Sala)
    private salaRepository: Repository<Sala>,
    private dataSource: DataSource,
  ) {}

  async create(createSeccionDto: CreateSeccionDto): Promise<Seccion> {
    const { salaId, nombre, descripcion, tipo, filas, asientosPorFila } = createSeccionDto;

    const sala = await this.salaRepository.findOneBy({ id: salaId });
    if (!sala) throw new NotFoundException('Sala not found');

    const precio = PRECIO_POR_TIPO[tipo];
    const capacidad = filas * asientosPorFila;

    return this.dataSource.transaction(async (manager) => {
      const seccion = await manager.save(
        Seccion,
        manager.create(Seccion, {
          nombre,
          descripcion: descripcion ?? null,
          tipo,
          precio,
          capacidad,
          sala,
        }),
      );

      for (let i = 0; i < filas; i++) {
        const letra = String.fromCharCode(65 + i); // A, B, C, ...
        const fila = await manager.save(
          Fila,
          manager.create(Fila, {
            letra,
            orden: i + 1,
            seccion,
          }),
        );

        const asientos = Array.from({ length: asientosPorFila }, (_, j) =>
          manager.create(Asiento, {
            numero: j + 1,
            fila,
          }),
        );
        await manager.save(Asiento, asientos);
      }

      const creada = await manager.findOne(Seccion, {
        where: { id: seccion.id },
        relations: ['sala', 'filas', 'filas.asientos'],
      });
      return creada as Seccion;
    });
  }

  findAll(filtros: FiltrosSeccion = {}): Promise<Seccion[]> {
    const where: Record<string, unknown> = {};
    if (filtros.salaId) where.sala = { id: filtros.salaId };

    return this.seccionRepository.find({
      where,
      relations: ['sala'],
      order: { nombre: 'ASC' },
    });
  }

  async findOne(id: string): Promise<Seccion> {
    const seccion = await this.seccionRepository.findOne({
      where: { id },
      relations: ['sala', 'filas', 'filas.asientos'],
    });
    if (!seccion) throw new NotFoundException(`Seccion with id ${id} not found`);
    return seccion;
  }

  async update(id: string, updateSeccionDto: UpdateSeccionDto): Promise<Seccion> {
    const seccion = await this.findOne(id);
    Object.assign(seccion, updateSeccionDto);
    return this.seccionRepository.save(seccion);
  }

  async remove(id: string): Promise<void> {
    const seccion = await this.findOne(id);
    await this.seccionRepository.remove(seccion);
  }
}
