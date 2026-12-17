import { Type } from 'class-transformer';
import { IsArray, IsBoolean, IsISO8601, IsInt, IsOptional, IsString, Matches, Min, ValidateIf } from 'class-validator';
import { PageQuery } from '../common/query.dto.js';

export class CreateRoomDto {
  @IsString() @Matches(/\S/)
  name!: string;

  @IsString() @Matches(/\S/)
  location!: string;

  @IsInt() @Min(1, { message: 'Capacity must be greater than 0' })
  capacity!: number;

  @IsArray() @IsString({ each: true })
  facilities!: string[];
}

export class UpdateRoomDto {
  @ValidateIf((_, value) => value !== undefined) @IsString() @Matches(/\S/)
  name?: string;

  @ValidateIf((_, value) => value !== undefined) @IsString() @Matches(/\S/)
  location?: string;

  @ValidateIf((_, value) => value !== undefined) @IsInt() @Min(1, { message: 'Capacity must be greater than 0' })
  capacity?: number;

  @ValidateIf((_, value) => value !== undefined) @IsArray() @IsString({ each: true })
  facilities?: string[];

  @ValidateIf((_, value) => value !== undefined) @IsBoolean()
  isActive?: boolean;
}

export class ListRoomsQuery extends PageQuery {
  @IsOptional() @IsString()
  search?: string;

  @IsOptional() @Type(() => Number) @IsInt() @Min(1)
  minCapacity?: number;

  @IsOptional() @IsString()
  location?: string;

  @IsOptional() @IsString()
  facility?: string;

  @IsOptional() @IsISO8601({ strict: true }) @Matches(/T.*(?:Z|[+-]\d{2}:\d{2})$/)
  startTime?: string;

  @IsOptional() @IsISO8601({ strict: true }) @Matches(/T.*(?:Z|[+-]\d{2}:\d{2})$/)
  endTime?: string;
}

export class AvailabilityQuery {
  @IsISO8601({ strict: true }) @Matches(/T.*(?:Z|[+-]\d{2}:\d{2})$/)
  startTime!: string;

  @IsISO8601({ strict: true }) @Matches(/T.*(?:Z|[+-]\d{2}:\d{2})$/)
  endTime!: string;
}
