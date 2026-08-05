import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Pelicula } from '../../pelicula/entities/pelicula.entity';
import { Sala } from '../../sala/entities/sala.entity';

export enum EstadoFuncion {
  PROGRAMADA = 'PROGRAMADA',
  CANCELADA = 'CANCELADA',
  FINALIZADA = 'FINALIZADA',
}

@Entity()
export class Funcion {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => Pelicula, (pelicula) => pelicula.funciones, { onDelete: 'CASCADE' })
  pelicula!: Pelicula;

  @ManyToOne(() => Sala, (sala) => sala.funciones)
  @JoinColumn()
  sala!: Sala;

  @Column({ type: 'date', nullable: false })
  fecha!: string;

  @Column({ type: 'time', nullable: false })
  horaInicio!: string;

  @Column({ type: 'time', nullable: false })
  horaFin!: string;

  @Column({ type: 'enum', enum: EstadoFuncion, default: EstadoFuncion.PROGRAMADA })
  estado!: EstadoFuncion;
}
