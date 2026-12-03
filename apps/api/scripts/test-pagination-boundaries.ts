/**
 * Pagination DTO Boundary Test
 * Run from apps/api: npx tsx scripts/test-pagination-boundaries.ts
 *
 * Verifies Protocol 4 (DTO Validation) - all boundary cases.
 */

import 'reflect-metadata';
import { plainToInstance, Type, Expose } from 'class-transformer';
import { validate, IsOptional, IsInt, Min, Max, IsString } from 'class-validator';

class OffsetPaginationDto {
  @Expose()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @Expose()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 20;
}

class CursorPaginationDto {
  @Expose()
  @IsOptional()
  @IsString()
  cursor?: string;

  @Expose()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 20;
}

interface TestCase {
  name: string;
  dto: any;
  input: Record<string, any>;
  expectValid: boolean;
  expectedField?: string;
  expectedValue?: any;
}

const offsetCases: TestCase[] = [
  { name: 'Empty input -> defaults page=1, limit=20', dto: OffsetPaginationDto, input: {}, expectValid: true, expectedField: 'limit', expectedValue: 20 },
  { name: 'limit=999999 -> REJECTED (exceeds @Max(100))', dto: OffsetPaginationDto, input: { limit: 999999 }, expectValid: false },
  { name: 'limit=101 -> REJECTED (exceeds @Max(100))', dto: OffsetPaginationDto, input: { limit: 101 }, expectValid: false },
  { name: 'limit=100 -> ACCEPTED (at boundary)', dto: OffsetPaginationDto, input: { limit: 100 }, expectValid: true, expectedField: 'limit', expectedValue: 100 },
  { name: 'limit=1 -> ACCEPTED (at boundary)', dto: OffsetPaginationDto, input: { limit: 1 }, expectValid: true, expectedField: 'limit', expectedValue: 1 },
  { name: 'limit=0 -> REJECTED (fails @Min(1))', dto: OffsetPaginationDto, input: { limit: 0 }, expectValid: false },
  { name: 'limit=-1 -> REJECTED (fails @Min(1))', dto: OffsetPaginationDto, input: { limit: -1 }, expectValid: false },
  { name: 'page=0 -> REJECTED (fails @Min(1))', dto: OffsetPaginationDto, input: { page: 0 }, expectValid: false },
  { name: 'page=-5 -> REJECTED (fails @Min(1))', dto: OffsetPaginationDto, input: { page: -5 }, expectValid: false },
  { name: 'page="abc" -> REJECTED (fails @IsInt)', dto: OffsetPaginationDto, input: { page: 'abc' }, expectValid: false },
  { name: 'limit=3.14 -> REJECTED (fails @IsInt)', dto: OffsetPaginationDto, input: { limit: 3.14 }, expectValid: false },
  { name: 'page=5, limit=50 -> ACCEPTED', dto: OffsetPaginationDto, input: { page: 5, limit: 50 }, expectValid: true, expectedField: 'page', expectedValue: 5 },
  { name: 'page=999, limit=10 -> ACCEPTED', dto: OffsetPaginationDto, input: { page: 999, limit: 10 }, expectValid: true, expectedField: 'page', expectedValue: 999 },
];

const cursorCases: TestCase[] = [
  { name: 'Cursor: empty -> defaults limit=20', dto: CursorPaginationDto, input: {}, expectValid: true, expectedField: 'limit', expectedValue: 20 },
  { name: 'Cursor: limit=999999 -> REJECTED', dto: CursorPaginationDto, input: { limit: 999999 }, expectValid: false },
  { name: 'Cursor: limit=100 -> ACCEPTED', dto: CursorPaginationDto, input: { limit: 100 }, expectValid: true, expectedField: 'limit', expectedValue: 100 },
  { name: 'Cursor: limit=-1 -> REJECTED', dto: CursorPaginationDto, input: { limit: -1 }, expectValid: false },
  { name: 'Cursor: cursor="abc123", limit=10 -> ACCEPTED', dto: CursorPaginationDto, input: { cursor: 'abc123', limit: 10 }, expectValid: true, expectedField: 'limit', expectedValue: 10 },
];

async function runTests() {
  let passed = 0;
  let failed = 0;
  const allCases = [...offsetCases, ...cursorCases];

  for (const tc of allCases) {
    const instance = plainToInstance(tc.dto, tc.input, { excludeExtraneousValues: true });
    const errors = await validate(instance);
    const isValid = errors.length === 0;

    const success = isValid === tc.expectValid;
    if (success) {
      passed++;
      const marker = tc.expectValid ? 'PASS' : 'BLOCKED';
      const extra = tc.expectedField ? ` -> ${tc.expectedField}=${(instance as any)[tc.expectedField]}` : '';
      console.log(`  [${marker}] ${tc.name}${extra}`);
    } else {
      failed++;
      console.log(`  [FAIL] ${tc.name}`);
      console.log(`     Expected: ${tc.expectValid ? 'valid' : 'invalid'}, Got: ${isValid ? 'valid' : 'invalid'}`);
      if (errors.length > 0) {
        for (const err of errors) {
          console.log(`     Validation: ${JSON.stringify(err.constraints)}`);
        }
      }
    }
  }

  console.log(`\n  Results: ${passed} passed, ${failed} failed, ${allCases.length} total`);
  return failed;
}

console.log('=== Pagination DTO Boundary Tests ===\n');
runTests().then(failed => { process.exit(failed > 0 ? 1 : 0); }).catch(err => { console.error(err); process.exit(1); });
