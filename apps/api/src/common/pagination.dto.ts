import { IsOptional, IsInt, Min, Max, IsString, IsEnum } from 'class-validator';
import { Type } from 'class-transformer';

export enum PaginationMode {
  OFFSET = 'offset',
  CURSOR = 'cursor',
}

export class OffsetPaginationDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 20;
}

export class CursorPaginationDto {
  @IsOptional()
  @IsString()
  cursor?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 20;
}

export class PaginatedResult<T> {
  data: T[];
  meta: {
    total?: number;
    page?: number;
    limit: number;
    totalPages?: number;
    hasNextPage: boolean;
    hasPreviousPage?: boolean;
    nextCursor?: string;
  };
}

export function buildOffsetMeta(total: number, page: number, limit: number) {
  return {
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
    hasNextPage: page * limit < total,
    hasPreviousPage: page > 1,
  };
}

export async function paginateOffset<T>(
  query: { from: (table: string) => any },
  table: string,
  dto: OffsetPaginationDto,
  filters?: Record<string, any>,
  orderBy = { column: 'created_at', ascending: false },
): Promise<PaginatedResult<T>> {
  const { page, limit } = dto;
  const offset = (page - 1) * limit;

  let countQuery = query.from(table).select('*', { count: 'exact', head: true });
  let dataQuery = query.from(table).select('*')
    .order(orderBy.column, { ascending: orderBy.ascending })
    .range(offset, offset + limit - 1);

  if (filters) {
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        countQuery = countQuery.eq(key, value);
        dataQuery = dataQuery.eq(key, value);
      }
    });
  }

  const [{ count }, { data, error }] = await Promise.all([countQuery, dataQuery]);
  if (error) throw error;

  return {
    data: (data || []) as T[],
    meta: buildOffsetMeta(count || 0, page, limit),
  };
}
