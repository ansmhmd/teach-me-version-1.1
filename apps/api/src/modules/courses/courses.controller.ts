import { Controller, Get, Post, Put, Delete, Param, Body, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { RolesGuard } from '../../common/roles.guard';
import { Roles } from '../../common/roles.decorator';
import { CoursesService } from './courses.service';
import { OffsetPaginationDto } from '../../common/pagination.dto';
import { IsString, IsNumber, IsOptional } from 'class-validator';

class CreateCourseDto {
  @IsString() title: string; @IsString() title_ar: string;
  @IsString() description: string; @IsString() description_ar: string;
  @IsString() tutor_id: string; @IsString() date: string; @IsString() time: string;
  @IsString() duration: string; @IsNumber() price: number; @IsString() zoom_url: string;
  @IsString() category: string; @IsOptional() @IsNumber() seats_left?: number;
}

@Controller('courses')
export class CoursesController {
  constructor(private readonly coursesService: CoursesService) {}

  @Get()
  list(@Query() pagination: OffsetPaginationDto, @Query('category') category?: string) {
    return this.coursesService.list(pagination, category ? { category } : undefined);
  }

  @Get(':id')
  getById(@Param('id') id: string) {
    return this.coursesService.getById(id);
  }

  @Post()
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('admin')
  create(@Body() dto: CreateCourseDto) {
    return this.coursesService.create(dto);
  }

  @Put(':id')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('admin')
  update(@Param('id') id: string, @Body() dto: Partial<CreateCourseDto>) {
    return this.coursesService.update(id, dto);
  }

  @Delete(':id')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('admin')
  delete(@Param('id') id: string) {
    return this.coursesService.delete(id);
  }
}
