import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Reserva } from '../../reserva/entities/reserva.entity';
import { DetalleReserva } from '../../reserva/entities/detalle-reserva.entity';

export enum EstadoBoleto {
  ACTIVO = 'ACTIVO',
  USADO = 'USADO',
  CANCELADO = 'CANCELADO',
}

@Entity()
export class Boleto {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => Reserva, (reserva) => reserva.boletos, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'reservaId' })
  reserva!: Reserva;

  @Column({ type: 'varchar', length: 36 })
  reservaId!: string;

  // Un boleto por asiento reservado: relación 1-1 con el detalle.
  @OneToOne(() => DetalleReserva, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'detalleReservaId' })
  detalleReserva!: DetalleReserva;

  @Column({ type: 'varchar', length: 36 })
  detalleReservaId!: string;

  @Column({ type: 'varchar', length: 20, unique: true })
  codigoBoleto!: string;

  // Data URI base64 de un PNG (data:image/png;base64,...) generado con la
  // librería `qrcode`. mediumtext porque un PNG en base64 puede superar los
  // 65KB de un TEXT normal.
  @Column({ type: 'mediumtext' })
  qrDataUri!: string;

  @Column({ type: 'enum', enum: EstadoBoleto, default: EstadoBoleto.ACTIVO })
  estado!: EstadoBoleto;

  @CreateDateColumn({ type: 'datetime' })
  fechaEmision!: Date;
}
