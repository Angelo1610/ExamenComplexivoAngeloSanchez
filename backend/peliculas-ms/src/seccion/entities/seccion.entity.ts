import { Column, Entity, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Sala } from '../../sala/entities/sala.entity';
import { Fila } from '../../fila/entities/fila.entity';

export enum TipoSeccion {
  VIP = 'VIP',
  DBOX = 'DBOX',
  GENERAL = 'GENERAL',
}

@Entity()
export class Seccion {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 100, nullable: false })
  nombre!: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  descripcion!: string | null;

  @Column({ type: 'enum', enum: TipoSeccion, nullable: false })
  tipo!: TipoSeccion;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: false })
  precio!: number;

  @Column({ type: 'int', default: 0 })
  capacidad!: number;

  @ManyToOne(() => Sala, (sala) => sala.secciones, { onDelete: 'CASCADE' })
  sala!: Sala;

  @OneToMany(() => Fila, (fila) => fila.seccion, { cascade: true })
  filas!: Fila[];
}
