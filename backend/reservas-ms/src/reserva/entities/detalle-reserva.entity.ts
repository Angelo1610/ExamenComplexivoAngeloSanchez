import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Reserva } from './reserva.entity';

export enum TipoSeccionDetalle {
  VIP = 'VIP',
  DBOX = 'DBOX',
  GENERAL = 'GENERAL',
}

@Entity()
export class DetalleReserva {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => Reserva, (reserva) => reserva.detalles, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'reservaId' })
  reserva!: Reserva;

  @Column({ type: 'varchar', length: 36 })
  reservaId!: string;

  // Referencia cruzada a peliculas-ms. Sin FK real.
  @Column({ type: 'varchar', length: 36 })
  asientoId!: string;

  @Column({ type: 'varchar', length: 2 })
  filaLetra!: string;

  @Column({ type: 'int' })
  numeroAsiento!: number;

  @Column({ type: 'varchar', length: 100 })
  seccionNombre!: string;

  @Column({ type: 'enum', enum: TipoSeccionDetalle })
  seccionTipo!: TipoSeccionDetalle;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  precioUnitario!: string;
}
