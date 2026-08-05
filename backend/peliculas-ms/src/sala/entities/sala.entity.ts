import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Seccion } from '../../seccion/entities/seccion.entity';
import { Funcion } from '../../funcion/entities/funcion.entity';

export enum EstadoSala {
  ACTIVA = 'ACTIVA',
  INACTIVA = 'INACTIVA',
}

@Entity()
export class Sala {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 100, nullable: false })
  nombre!: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  descripcion!: string | null;

  @Column({ type: 'enum', enum: EstadoSala, default: EstadoSala.ACTIVA })
  estado!: EstadoSala;

  @OneToMany(() => Seccion, (seccion) => seccion.sala)
  secciones!: Seccion[];

  @OneToMany(() => Funcion, (funcion) => funcion.sala)
  funciones!: Funcion[];
}
