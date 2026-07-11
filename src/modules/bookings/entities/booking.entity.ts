import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { Service } from '../../services/entities/service.entity';

export enum BookingStatus {
  PENDING = 'PENDING',
  CONFIRMED = 'CONFIRMED',
  CANCELLED = 'CANCELLED',
  COMPLETED = 'COMPLETED',
}

@Entity('bookings')
@Index('idx_service_date_time_active', ['serviceId', 'bookingDate', 'bookingTime'], {
  unique: true,
  where: `"status" != 'CANCELLED'`,
})
export class Booking {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  customerName!: string;

  @Column()
  customerEmail!: string;

  @Column()
  customerPhone!: string;

  @Column()
  serviceId!: string;

  @ManyToOne(() => Service, (service) => service.bookings, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'serviceId' })
  service!: Service;

  @Column('date')
  bookingDate!: string; // Using string formatted YYYY-MM-DD for consistency

  @Column()
  bookingTime!: string; // Format: "HH:MM" (e.g., "14:30")

  @Column({
    type: 'enum',
    enum: BookingStatus,
    default: BookingStatus.PENDING,
  })
  status!: BookingStatus;

  @Column('text', { nullable: true })
  notes?: string;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
