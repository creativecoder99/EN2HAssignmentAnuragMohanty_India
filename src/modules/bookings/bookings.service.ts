import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import { Booking, BookingStatus } from './entities/booking.entity';
import { CreateBookingDto } from './dto/create-booking.dto';
import { ServicesService } from '../services/services.service';
import { GetBookingsFilterDto } from './dto/get-bookings-filter.dto';
import { PageDto } from '../../common/pagination/page.dto';
import { PageMetaDto } from '../../common/pagination/page-meta.dto';

@Injectable()
export class BookingsService {
  constructor(
    @InjectRepository(Booking)
    private readonly bookingRepository: Repository<Booking>,
    private readonly servicesService: ServicesService,
  ) {}

  async create(dto: CreateBookingDto): Promise<Booking> {
    // 1. A booking must belong to an existing service
    const service = await this.servicesService.findOne(dto.serviceId);
    if (!service.isActive) {
      throw new BadRequestException('Cannot book a service that is inactive');
    }

    // 2. Booking dates cannot be in the past
    // YYYY-MM-DD string comparison using the current date
    const today = new Date();
    // Offset local timezone to get date string
    const todayStr = new Date(today.getTime() - today.getTimezoneOffset() * 60000)
      .toISOString()
      .split('T')[0];

    if (dto.bookingDate < todayStr) {
      throw new BadRequestException('Booking date cannot be in the past');
    }

    // 3. Prevent duplicate bookings for the same service, date, and time
    // We check for any duplicate that is NOT cancelled
    const duplicate = await this.bookingRepository.findOne({
      where: {
        serviceId: dto.serviceId,
        bookingDate: dto.bookingDate,
        bookingTime: dto.bookingTime,
        status: Not(BookingStatus.CANCELLED),
      },
    });

    if (duplicate) {
      throw new ConflictException(
        'This service is already booked at the specified date and time',
      );
    }

    const booking = this.bookingRepository.create({
      ...dto,
      status: BookingStatus.PENDING,
    });

    return this.bookingRepository.save(booking);
  }

  async findAll(filter: GetBookingsFilterDto): Promise<PageDto<Booking>> {
    const queryBuilder = this.bookingRepository.createQueryBuilder('booking');

    // Join the service details
    queryBuilder.leftJoinAndSelect('booking.service', 'service');

    // Filtering by status
    if (filter.status) {
      queryBuilder.andWhere('booking.status = :status', { status: filter.status });
    }

    // Searching customerName, customerEmail, customerPhone
    if (filter.search) {
      queryBuilder.andWhere(
        '(booking.customerName ILIKE :search OR booking.customerEmail ILIKE :search OR booking.customerPhone ILIKE :search)',
        { search: `%${filter.search}%` },
      );
    }

    // Sorting and Pagination
    queryBuilder
      .orderBy('booking.bookingDate', filter.order)
      .addOrderBy('booking.bookingTime', filter.order)
      .skip(filter.skip)
      .take(filter.limit);

    const itemCount = await queryBuilder.getCount();
    const { entities } = await queryBuilder.getRawAndEntities();

    const pageMetaDto = new PageMetaDto({ pageOptionsDto: filter, itemCount });
    return new PageDto(entities, pageMetaDto);
  }

  async findOne(id: string): Promise<Booking> {
    const booking = await this.bookingRepository.findOne({
      where: { id },
      relations: { service: true },
    });
    if (!booking) {
      throw new NotFoundException(`Booking with ID ${id} not found`);
    }
    return booking;
  }

  async updateStatus(id: string, status: BookingStatus): Promise<Booking> {
    const booking = await this.findOne(id);

    // Cancelled bookings cannot be marked as completed
    if (booking.status === BookingStatus.CANCELLED && status === BookingStatus.COMPLETED) {
      throw new BadRequestException('A cancelled booking cannot be marked as completed');
    }

    booking.status = status;
    return this.bookingRepository.save(booking);
  }

  async cancel(id: string): Promise<Booking> {
    const booking = await this.findOne(id);
    booking.status = BookingStatus.CANCELLED;
    return this.bookingRepository.save(booking);
  }
}
