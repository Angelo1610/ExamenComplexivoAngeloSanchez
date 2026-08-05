import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Sala } from '../sala/entities/sala.entity';
import { Seccion, TipoSeccion } from '../seccion/entities/seccion.entity';
import { PRECIO_POR_TIPO } from '../seccion/seccion.service';
import { Fila } from '../fila/entities/fila.entity';
import { Asiento, EstadoAsiento } from '../asiento/entities/asiento.entity';
import { Pelicula, EstadoPelicula } from '../pelicula/entities/pelicula.entity';
import { Funcion, EstadoFuncion } from '../funcion/entities/funcion.entity';

const SALAS_DEMO = [
  { nombre: 'Sala 1', descripcion: 'Sala estándar con pantalla panorámica' },
  { nombre: 'Sala 2', descripcion: 'Sala premium con asientos DBOX' },
];

const TIPOS_SECCION: TipoSeccion[] = [TipoSeccion.VIP, TipoSeccion.DBOX, TipoSeccion.GENERAL];
const FILAS_POR_SECCION = 2;
const ASIENTOS_POR_FILA = 6;

const PELICULAS_DEMO = [
  {
    nombre: 'El Último Horizonte',
    descripcion:
      'Una tripulación espacial debe decidir entre volver a casa o explorar lo desconocido.',
    duracionMinutos: 148,
    clasificacion: 'PG-13',
    estado: EstadoPelicula.CARTELERA,
  },
  {
    nombre: 'Risas en Cadena',
    descripcion: 'Una comedia sobre una familia disfuncional que hereda un negocio inesperado.',
    duracionMinutos: 102,
    clasificacion: 'PG',
    estado: EstadoPelicula.CARTELERA,
  },
  {
    nombre: 'Sombras del Pasado',
    descripcion: 'Un detective investiga un caso que remueve secretos familiares del pasado.',
    duracionMinutos: 115,
    clasificacion: 'R',
    estado: EstadoPelicula.PROXIMAMENTE,
  },
];

@Injectable()
export class SeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    @InjectRepository(Sala) private salaRepository: Repository<Sala>,
    @InjectRepository(Seccion) private seccionRepository: Repository<Seccion>,
    @InjectRepository(Fila) private filaRepository: Repository<Fila>,
    @InjectRepository(Asiento) private asientoRepository: Repository<Asiento>,
    @InjectRepository(Pelicula) private peliculaRepository: Repository<Pelicula>,
    @InjectRepository(Funcion) private funcionRepository: Repository<Funcion>,
  ) {}

  async onApplicationBootstrap() {
    const count = await this.salaRepository.count();
    if (count > 0) {
      this.logger.log('Ya existen salas, se omite la siembra de datos demo.');
      return;
    }

    this.logger.log('Sembrando salas/secciones/filas/asientos y películas/funciones demo...');

    const salas: Sala[] = [];
    for (const datosSala of SALAS_DEMO) {
      const sala = await this.salaRepository.save(
        this.salaRepository.create({
          nombre: datosSala.nombre,
          descripcion: datosSala.descripcion,
        }),
      );
      salas.push(sala);

      for (const tipo of TIPOS_SECCION) {
        const seccion = await this.seccionRepository.save(
          this.seccionRepository.create({
            nombre: `${tipo} ${sala.nombre}`,
            descripcion: `Localidad ${tipo} de ${sala.nombre}`,
            tipo,
            precio: PRECIO_POR_TIPO[tipo],
            capacidad: FILAS_POR_SECCION * ASIENTOS_POR_FILA,
            sala,
          }),
        );

        for (let i = 0; i < FILAS_POR_SECCION; i++) {
          const letra = String.fromCharCode(65 + i); // A, B, ...
          const fila = await this.filaRepository.save(
            this.filaRepository.create({
              letra,
              orden: i + 1,
              seccion,
            }),
          );

          const asientos = Array.from({ length: ASIENTOS_POR_FILA }, (_, j) =>
            this.asientoRepository.create({
              numero: j + 1,
              estado: EstadoAsiento.DISPONIBLE,
              fila,
            }),
          );
          await this.asientoRepository.save(asientos);
        }
      }
    }

    // Reserva algunos asientos demo como RESERVADO/OCUPADO para mostrar los 3 estados.
    const primeraSeccion = await this.seccionRepository.findOne({
      where: { sala: { id: salas[0].id } },
      relations: ['filas', 'filas.asientos'],
      order: { nombre: 'ASC' },
    });
    if (primeraSeccion) {
      const primeraFila = [...primeraSeccion.filas].sort((a, b) => a.orden - b.orden)[0];
      const asientosOrdenados = primeraFila
        ? [...primeraFila.asientos].sort((a, b) => a.numero - b.numero)
        : [];
      if (asientosOrdenados[0]) {
        asientosOrdenados[0].estado = EstadoAsiento.OCUPADO;
        await this.asientoRepository.save(asientosOrdenados[0]);
      }
      if (asientosOrdenados[1]) {
        asientosOrdenados[1].estado = EstadoAsiento.RESERVADO;
        await this.asientoRepository.save(asientosOrdenados[1]);
      }
    }

    const peliculas: Pelicula[] = [];
    for (const datosPelicula of PELICULAS_DEMO) {
      const pelicula = await this.peliculaRepository.save(
        this.peliculaRepository.create(datosPelicula),
      );
      peliculas.push(pelicula);
    }

    const FUNCIONES_DEMO = [
      {
        pelicula: peliculas[0],
        sala: salas[0],
        fecha: '2026-08-05',
        horaInicio: '18:00:00',
        horaFin: '20:28:00',
      },
      {
        pelicula: peliculas[0],
        sala: salas[1],
        fecha: '2026-08-06',
        horaInicio: '21:00:00',
        horaFin: '23:28:00',
      },
      {
        pelicula: peliculas[1],
        sala: salas[0],
        fecha: '2026-08-09',
        horaInicio: '15:00:00',
        horaFin: '16:42:00',
      },
      {
        pelicula: peliculas[2],
        sala: salas[1],
        fecha: '2026-08-15',
        horaInicio: '19:30:00',
        horaFin: '21:25:00',
      },
    ];

    for (const datosFuncion of FUNCIONES_DEMO) {
      await this.funcionRepository.save(
        this.funcionRepository.create({
          pelicula: datosFuncion.pelicula,
          sala: datosFuncion.sala,
          fecha: datosFuncion.fecha,
          horaInicio: datosFuncion.horaInicio,
          horaFin: datosFuncion.horaFin,
          estado: EstadoFuncion.PROGRAMADA,
        }),
      );
    }

    this.logger.log('Datos demo de peliculas-ms creados exitosamente.');
  }
}
