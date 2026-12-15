import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

export class PageQuery {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1)
  page = 1;

  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(50)
  limit = 10;
}

export function paginate<T>(rows: T[], { page, limit }: PageQuery) {
  return { data: rows.slice((page - 1) * limit, page * limit), total: rows.length, page, limit };
}
