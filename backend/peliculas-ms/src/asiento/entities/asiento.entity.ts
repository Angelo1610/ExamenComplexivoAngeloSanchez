import { Column, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Fila } from '../../fila/entities/fila.entity';

export enum EstadoAsiento {
  DISPONIBLE = 'DISPONIBLE',
  RESERVADO = 'RESERVADO',
  OCUPADO = 'OCUPADO',
}

@Entity()
export class Asiento {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'int', nullable: false })
  numero!: number;

  @Column({ type: 'enum', enum: EstadoAsiento, default: EstadoAsiento.DISPONIBLE })
  estado!: EstadoAsiento;

  @ManyToOne(() => Fila, (fila) => fila.asientos, { onDelete: 'CASCADE' })
  fila!: Fila;
}
