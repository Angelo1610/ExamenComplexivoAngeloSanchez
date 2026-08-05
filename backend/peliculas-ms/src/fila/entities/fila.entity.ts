import { Column, Entity, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Seccion } from '../../seccion/entities/seccion.entity';
import { Asiento } from '../../asiento/entities/asiento.entity';

@Entity()
export class Fila {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 2, nullable: false })
  letra!: string;

  @Column({ type: 'int', nullable: false })
  orden!: number;

  @ManyToOne(() => Seccion, (seccion) => seccion.filas, { onDelete: 'CASCADE' })
  seccion!: Seccion;

  @OneToMany(() => Asiento, (asiento) => asiento.fila, { cascade: true })
  asientos!: Asiento[];
}
