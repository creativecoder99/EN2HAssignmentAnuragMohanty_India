import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { PageOptionsDto } from '../../../common/pagination/page-options.dto';
import { BookingStatus } from '../entities/booking.entity';

export class GetBookingsFilterDto extends PageOptionsDto {
  @ApiPropertyOptional({ enum: BookingStatus })
  @IsEnum(BookingStatus)
  @IsOptional()
  readonly status?: BookingStatus;
}
