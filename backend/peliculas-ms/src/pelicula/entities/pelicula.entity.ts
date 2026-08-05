import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Funcion } from '../../funcion/entities/funcion.entity';

export enum EstadoPelicula {
  CARTELERA = 'CARTELERA',
  PROXIMAMENTE = 'PROXIMAMENTE',
  FINALIZADA = 'FINALIZADA',
}

@Entity()
export class Pelicula {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 150, nullable: false })
  nombre!: string;

  @Column({ type: 'text', nullable: false })
  descripcion!: string;

  @Column({ type: 'int', nullable: false })
  duracionMinutos!: number;

  @Column({ type: 'varchar', length: 10, nullable: false })
  clasificacion!: string;

  @Column({ type: 'enum', enum: EstadoPelicula, default: EstadoPelicula.CARTELERA })
  estado!: EstadoPelicula;

  @Column({ type: 'varchar', length: 500, nullable: true })
  posterUrl!: string | null;

  @OneToMany(() => Funcion, (funcion) => funcion.pelicula)
  funciones!: Funcion[];
}
