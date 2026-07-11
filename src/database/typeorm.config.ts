import { DataSource } from 'typeorm';
import * as dotenv from 'dotenv';
import { User } from '../modules/users/entities/user.entity';
import { Service } from '../modules/services/entities/service.entity';
import { Booking } from '../modules/bookings/entities/booking.entity';

dotenv.config();

export default new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432', 10),
  username: process.env.DB_USERNAME || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  database: process.env.DB_DATABASE || 'booking_platform',
  entities: [User, Service, Booking],
  migrations: [__dirname + '/migrations/*.ts'],
  synchronize: false, // Must be false when using migrations for production-ready setups
});
