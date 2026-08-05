import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Funcion } from './entities/funcion.entity';
import { Pelicula } from '../pelicula/entities/pelicula.entity';
import { Sala } from '../sala/entities/sala.entity';
import { Seccion } from '../seccion/entities/seccion.entity';
import { CreateFuncionDto } from './dto/create-funcion.dto';
import { UpdateFuncionDto } from './dto/update-funcion.dto';

export interface FiltrosFuncion {
  peliculaId?: string;
  fecha?: string;
  salaId?: string;
}

@Injectable()
export class FuncionService {
  constructor(
    @InjectRepository(Funcion)
    private funcionRepository: Repository<Funcion>,
    @InjectRepository(Pelicula)
    private peliculaRepository: Repository<Pelicula>,
    @InjectRepository(Sala)
    private salaRepository: Repository<Sala>,
    @InjectRepository(Seccion)
    private seccionRepository: Repository<Seccion>,
  ) {}

  async create(createFuncionDto: CreateFuncionDto): Promise<Funcion> {
    const { peliculaId, salaId, ...datos } = createFuncionDto;

    const pelicula = await this.peliculaRepository.findOneBy({ id: peliculaId });
    if (!pelicula) throw new NotFoundException('Pelicula not found');

    const sala = await this.salaRepository.findOneBy({ id: salaId });
    if (!sala) throw new NotFoundException('Sala not found');

    const funcion = this.funcionRepository.create({ ...datos, pelicula, sala });
    return this.funcionRepository.save(funcion);
  }

  findAll(filtros: FiltrosFuncion = {}): Promise<Funcion[]> {
    const where: Record<string, unknown> = {};
    if (filtros.peliculaId) where.pelicula = { id: filtros.peliculaId };
    if (filtros.fecha) where.fecha = filtros.fecha;
    if (filtros.salaId) where.sala = { id: filtros.salaId };

    return this.funcionRepository.find({
      where,
      relations: ['pelicula', 'sala'],
      order: { fecha: 'ASC', horaInicio: 'ASC' },
    });
  }

  async findOne(id: string): Promise<Funcion> {
    const funcion = await this.funcionRepository.findOne({
      where: { id },
      relations: ['pelicula', 'sala'],
    });
    if (!funcion) throw new NotFoundException(`Funcion with id ${id} not found`);
    return funcion;
  }

  async update(id: string, updateFuncionDto: UpdateFuncionDto): Promise<Funcion> {
    const { peliculaId, salaId, ...datos } = updateFuncionDto;
    const funcion = await this.findOne(id);

    if (peliculaId) {
      const pelicula = await this.peliculaRepository.findOneBy({ id: peliculaId });
      if (!pelicula) throw new NotFoundException('Pelicula not found');
      funcion.pelicula = pelicula;
    }
    if (salaId) {
      const sala = await this.salaRepository.findOneBy({ id: salaId });
      if (!sala) throw new NotFoundException('Sala not found');
      funcion.sala = sala;
    }

    Object.assign(funcion, datos);
    return this.funcionRepository.save(funcion);
  }

  /**
   * Endpoint crítico: devuelve el árbol completo de asientos de la sala de
   * una función (sala -> secciones -> filas -> asientos), usado por la UI de
   * selección de asientos y por reservas-ms para validar/confirmar reservas.
   * Se resuelve con un par de queries (función y secciones con sus filas y
   * asientos vía join), no N+1.
   */
  async findMapaAsientos(id: string) {
    const funcion = await this.findOne(id);

    const secciones = await this.seccionRepository.find({
      where: { sala: { id: funcion.sala.id } },
      relations: ['filas', 'filas.asientos'],
      order: { nombre: 'ASC' },
    });

    // Orden estable de filas (por `orden`) y asientos (por `numero`), ya que
    // TypeORM no garantiza el orden de relaciones OneToMany cargadas por find().
    const seccionesOrdenadas = secciones.map((seccion) => ({
      id: seccion.id,
      nombre: seccion.nombre,
      tipo: seccion.tipo,
      precio: seccion.precio,
      filas: [...seccion.filas]
        .sort((a, b) => a.orden - b.orden)
        .map((fila) => ({
          id: fila.id,
          letra: fila.letra,
          asientos: [...fila.asientos]
            .sort((a, b) => a.numero - b.numero)
            .map((asiento) => ({
              id: asiento.id,
              numero: asiento.numero,
              estado: asiento.estado,
            })),
        })),
    }));

    return {
      funcion: {
        id: funcion.id,
        fecha: funcion.fecha,
        horaInicio: funcion.horaInicio,
        horaFin: funcion.horaFin,
        estado: funcion.estado,
        pelicula: {
          id: funcion.pelicula.id,
          nombre: funcion.pelicula.nombre,
          duracionMinutos: funcion.pelicula.duracionMinutos,
          clasificacion: funcion.pelicula.clasificacion,
          posterUrl: funcion.pelicula.posterUrl,
          // Necesario para que reservas-ms (y el frontend) bloqueen la reserva
          // cuando la película todavía no está en cartelera (PROXIMAMENTE) o
          // ya dejó de proyectarse (FINALIZADA).
          estado: funcion.pelicula.estado,
        },
      },
      sala: {
        id: funcion.sala.id,
        nombre: funcion.sala.nombre,
        secciones: seccionesOrdenadas,
      },
    };
  }
}
