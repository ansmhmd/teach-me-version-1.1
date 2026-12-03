import { Controller, Get, Post, Put, Param, Body, Query, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { RolesGuard } from '../../common/roles.guard';
import { Roles } from '../../common/roles.decorator';
import { TutorsService } from './tutors.service';
import { OffsetPaginationDto } from '../../common/pagination.dto';
import { IsString, IsOptional, IsNumber, IsArray } from 'class-validator';

class CreateTutorDto {
  @IsString() name: string;
  @IsString() name_ar: string;
  @IsString() bio: string;
  @IsString() bio_ar: string;
  @IsArray() subjects: string[];
  @IsNumber() hourly_rate: number;
  @IsArray() languages: string[];
  @IsString() category: string;
}

@Controller('tutors')
export class TutorsController {
  constructor(private readonly tutorsService: TutorsService) {}

  @Get()
  list(@Query() pagination: OffsetPaginationDto, @Query('category') category?: string) {
    return this.tutorsService.list(pagination, category ? { category } : undefined);
  }

  @Get(':id')
  getById(@Param('id') id: string) {
    return this.tutorsService.getById(id);
  }

  @Get('me/stats')
  @UseGuards(AuthGuard)
  myStats(@Req() req: any) {
    return this.tutorsService.getMyStats(req.user.id);
  }

  @Get(':id/reviews')
  getReviews(@Param('id') id: string, @Query() pagination: OffsetPaginationDto) {
    return this.tutorsService.getReviews(id, pagination);
  }

  @Post()
  @UseGuards(AuthGuard)
  create(@Body() dto: CreateTutorDto, @Req() req: any) {
    return this.tutorsService.create(req.user.id, dto);
  }

  @Put(':id')
  @UseGuards(AuthGuard)
  update(@Param('id') id: string, @Body() dto: Partial<CreateTutorDto>, @Req() req: any) {
    return this.tutorsService.update(id, req.user.id, req.user.role, dto);
  }
}
