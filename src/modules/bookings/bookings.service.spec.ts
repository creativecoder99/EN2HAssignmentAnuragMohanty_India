import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { BookingsService } from './bookings.service';
import { Booking, BookingStatus } from './entities/booking.entity';
import { ServicesService } from '../services/services.service';
import { Repository } from 'typeorm';
import { BadRequestException, ConflictException } from '@nestjs/common';

describe('BookingsService', () => {
  let service: BookingsService;
  let bookingRepository: jest.Mocked<Repository<Booking>>;
  let servicesService: jest.Mocked<ServicesService>;

  const mockBookingRepository = {
    create: jest.fn(),
    save: jest.fn(),
    findOne: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  const mockServicesService = {
    findOne: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BookingsService,
        {
          provide: getRepositoryToken(Booking),
          useValue: mockBookingRepository,
        },
        {
          provide: ServicesService,
          useValue: mockServicesService,
        },
      ],
    }).compile();

    service = module.get<BookingsService>(BookingsService);
    bookingRepository = module.get(getRepositoryToken(Booking));
    servicesService = module.get(ServicesService) as any;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should successfully create a booking', async () => {
      const mockService = {
        id: 'service-id',
        title: 'Haircut',
        isActive: true,
      } as any;
      const dto = {
        customerName: 'Alice',
        customerEmail: 'alice@example.com',
        customerPhone: '123456',
        serviceId: 'service-id',
        bookingDate: '2030-01-01', // definitely future date
        bookingTime: '12:00',
      };

      servicesService.findOne.mockResolvedValue(mockService);
      bookingRepository.findOne.mockResolvedValue(null); // no duplicate
      bookingRepository.create.mockReturnValue({
        ...dto,
        id: 'booking-id',
        status: BookingStatus.PENDING,
      } as any);
      bookingRepository.save.mockResolvedValue({
        ...dto,
        id: 'booking-id',
        status: BookingStatus.PENDING,
      } as any);

      const result = await service.create(dto);

      expect(result).toBeDefined();
      expect(result.id).toBe('booking-id');
      expect(servicesService.findOne).toHaveBeenCalledWith('service-id');
    });

    it('should throw BadRequestException if the service is inactive', async () => {
      const mockService = {
        id: 'service-id',
        title: 'Haircut',
        isActive: false,
      } as any;
      const dto = {
        customerName: 'Alice',
        customerEmail: 'alice@example.com',
        customerPhone: '123456',
        serviceId: 'service-id',
        bookingDate: '2030-01-01',
        bookingTime: '12:00',
      };

      servicesService.findOne.mockResolvedValue(mockService);

      await expect(service.create(dto)).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException if date is in the past', async () => {
      const mockService = {
        id: 'service-id',
        title: 'Haircut',
        isActive: true,
      } as any;
      const dto = {
        customerName: 'Alice',
        customerEmail: 'alice@example.com',
        customerPhone: '123456',
        serviceId: 'service-id',
        bookingDate: '2020-01-01', // past date
        bookingTime: '12:00',
      };

      servicesService.findOne.mockResolvedValue(mockService);

      await expect(service.create(dto)).rejects.toThrow(BadRequestException);
    });

    it('should throw ConflictException if duplicate booking exists', async () => {
      const mockService = {
        id: 'service-id',
        title: 'Haircut',
        isActive: true,
      } as any;
      const dto = {
        customerName: 'Alice',
        customerEmail: 'alice@example.com',
        customerPhone: '123456',
        serviceId: 'service-id',
        bookingDate: '2030-01-01',
        bookingTime: '12:00',
      };

      servicesService.findOne.mockResolvedValue(mockService);
      bookingRepository.findOne.mockResolvedValue({
        id: 'existing-booking',
      } as any); // duplicate found

      await expect(service.create(dto)).rejects.toThrow(ConflictException);
    });
  });

  describe('updateStatus', () => {
    it('should throw BadRequestException when marking a cancelled booking as completed', async () => {
      const existingBooking = {
        id: 'booking-id',
        status: BookingStatus.CANCELLED,
      } as any;
      bookingRepository.findOne.mockResolvedValue(existingBooking);

      await expect(
        service.updateStatus('booking-id', BookingStatus.COMPLETED),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
