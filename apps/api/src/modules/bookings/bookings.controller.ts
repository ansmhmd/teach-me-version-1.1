import { Controller, Get, Post, Put, Param, Body, Query, Req, UseGuards, BadRequestException } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { RolesGuard } from '../../common/roles.guard';
import { Roles } from '../../common/roles.decorator';
import { BookingsService } from './bookings.service';
import { OffsetPaginationDto } from '../../common/pagination.dto';
import { IsString, IsNumber, IsOptional, Min, Max } from 'class-validator';

class CreateBookingDto {
  @IsString() tutor_id: string;
  @IsOptional() @IsString() course_id?: string;
  @IsString() date: string; @IsString() start_time: string;
  @IsNumber() duration_minutes: number; @IsNumber() total_price: number;
  @IsOptional() @IsString() notes?: string;
}

class CreateReviewDto {
  @IsNumber() @Min(1) @Max(5) rating: number;
  @IsOptional() @IsString() comment?: string;
}

@Controller('bookings')
@UseGuards(AuthGuard)
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Get()
  list(@Query() pagination: OffsetPaginationDto, @Req() req: any) {
    return this.bookingsService.list(pagination, req.user.id, req.user.role);
  }

  @Get('stats')
  stats(@Req() req: any) {
    return this.bookingsService.getStats(req.user.id, req.user.role);
  }

  @Post()
  create(@Body() dto: CreateBookingDto, @Req() req: any) {
    return this.bookingsService.create(req.user.id, dto);
  }

  @Put(':id/status')
  @UseGuards(RolesGuard)
  @Roles('admin')
  updateStatus(@Param('id') id: string, @Body('status') status: string, @Req() req: any) {
    return this.bookingsService.updateStatus(id, status, req.user.role);
  }

  @Post(':id/review')
  addReview(@Param('id') id: string, @Body() dto: CreateReviewDto, @Req() req: any) {
    return this.bookingsService.addReview(req.user.id, id, dto);
  }
}
