import { IsIn, IsISO8601, IsOptional, IsString, Matches, ValidateIf } from 'class-validator';
import { PageQuery } from '../common/query.dto.js';
import { BookingStatus } from '../generated/prisma/enums.js';

const TIMESTAMP = /T.*(?:Z|[+-]\d{2}:\d{2})$/;

export class CreateBookingDto {
  @IsString() @Matches(/\S/)
  roomId!: string;

  @IsString() @Matches(/\S/)
  title!: string;

  @IsISO8601({ strict: true }) @Matches(TIMESTAMP)
  startTime!: string;

  @IsISO8601({ strict: true }) @Matches(TIMESTAMP)
  endTime!: string;
}

export class UpdateBookingDto {
  @ValidateIf((_, value) => value !== undefined) @IsString() @Matches(/\S/)
  title?: string;

  @ValidateIf((_, value) => value !== undefined) @IsISO8601({ strict: true }) @Matches(TIMESTAMP)
  startTime?: string;

  @ValidateIf((_, value) => value !== undefined) @IsISO8601({ strict: true }) @Matches(TIMESTAMP)
  endTime?: string;
}

export class ListBookingsQuery extends PageQuery {
  @IsOptional() @IsIn(Object.values(BookingStatus))
  status?: BookingStatus;
}

export class ListPersonalBookingsQuery extends ListBookingsQuery {
  @IsOptional() @IsIn(['upcoming', 'past'])
  period?: 'upcoming' | 'past';
}

export class ListAdminBookingsQuery extends ListBookingsQuery {
  @IsOptional() @IsString()
  roomId?: string;

  @IsOptional() @IsISO8601({ strict: true }) @Matches(/^\d{4}-\d{2}-\d{2}$/)
  date?: string;

  @IsOptional() @IsIn(['true', 'false'])
  overdue?: string;
}
