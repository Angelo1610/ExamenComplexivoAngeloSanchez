import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { DetalleReserva } from './detalle-reserva.entity';
import { Boleto } from '../../boleto/entities/boleto.entity';

export enum EstadoReserva {
  PENDIENTE = 'PENDIENTE',
  CONFIRMADA = 'CONFIRMADA',
  CANCELADA = 'CANCELADA',
  EXPIRADA = 'EXPIRADA',
}

@Entity()
export class Reserva {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  // Referencia cruzada a usuarios-ms (el `sub` del JWT). Sin FK real: los
  // microservicios no comparten base de datos.
  @Column({ type: 'varchar', length: 36 })
  clienteId!: string;

  // Referencia cruzada a peliculas-ms. Sin FK real.
  @Column({ type: 'varchar', length: 36 })
  funcionId!: string;

  // También cruzada a peliculas-ms (denormalizada desde la función al crear
  // la reserva) — permite filtrar el listado de reservas por película sin
  // depender de un join en vivo ni de comparar por nombre.
  @Column({ type: 'varchar', length: 36 })
  peliculaId!: string;

  @Column({ type: 'varchar', length: 20, unique: true })
  codigoReserva!: string;

  // Campos denormalizados: se capturan al momento de crear la reserva
  // (snapshot) para que los reportes nunca necesiten un join en vivo contra
  // peliculas-ms.
  @Column({ type: 'varchar', length: 150 })
  peliculaNombre!: string;

  @Column({ type: 'varchar', length: 100 })
  salaNombre!: string;

  @Column({ type: 'date' })
  funcionFecha!: string;

  @Column({ type: 'time' })
  funcionHoraInicio!: string;

  @Column({ type: 'enum', enum: EstadoReserva, default: EstadoReserva.PENDIENTE })
  estado!: EstadoReserva;

  @Column({ type: 'int' })
  cantidadBoletos!: number;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  montoTotal!: string;

  @CreateDateColumn({ type: 'datetime' })
  fechaCreacion!: Date;

  @Column({ type: 'datetime', nullable: true })
  expiraEn!: Date | null;

  @OneToMany(() => DetalleReserva, (detalle) => detalle.reserva, { cascade: true })
  detalles!: DetalleReserva[];

  @OneToMany(() => Boleto, (boleto) => boleto.reserva)
  boletos!: Boleto[];
}
