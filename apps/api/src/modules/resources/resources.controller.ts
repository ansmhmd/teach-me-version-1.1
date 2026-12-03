import { Controller, Get, Post, Patch, Delete, Param, Body, Query, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { RolesGuard } from '../../common/roles.guard';
import { Roles } from '../../common/roles.decorator';
import { ResourcesService } from './resources.service';
import { OffsetPaginationDto } from '../../common/pagination.dto';
import { IsString, IsOptional, IsEnum, IsBoolean, IsInt, Min } from 'class-validator';
import { Type } from 'class-transformer';

export enum ResourceType {
  BOOK = 'book',
  PDF = 'pdf',
  AUDIO = 'audio',
  VIDEO = 'video',
  DOCUMENT = 'document',
  OTHER = 'other',
}

class CreateResourceDto {
  @IsString() title: string;
  @IsOptional() @IsString() description?: string;
  @IsEnum(ResourceType) type: ResourceType;
  @IsOptional() @IsString() category?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) age_min?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) age_max?: number;
  @IsString() storage_path: string;
  @IsOptional() @IsString() file_url?: string;
  @IsOptional() @IsString() thumbnail_url?: string;
}

class UpdateResourceDto {
  @IsOptional() @IsString() title?: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsEnum(ResourceType) type?: ResourceType;
  @IsOptional() @IsString() category?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) age_min?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) age_max?: number;
  @IsOptional() @IsString() storage_path?: string;
  @IsOptional() @IsString() file_url?: string;
  @IsOptional() @IsString() thumbnail_url?: string;
  @IsOptional() @IsBoolean() is_active?: boolean;
}

class FindResourcesDto extends OffsetPaginationDto {
  @IsOptional() @IsString() type?: string;
  @IsOptional() @IsString() category?: string;
  @IsOptional() @IsString() search?: string;
  @IsOptional() @IsString() includeInactive?: string;
}

class SetSessionResourceDto {
  @IsOptional() @IsString() resource_id?: string;
}

@Controller('resources')
@UseGuards(AuthGuard)
export class ResourcesController {
  constructor(private readonly resourcesService: ResourcesService) {}

  @Get()
  findAll(@Query() query: FindResourcesDto, @Req() req: any) {
    return this.resourcesService.findAll(query, req.user.role);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.resourcesService.findOne(id);
  }

  @Post('upload-url')
  @UseGuards(RolesGuard)
  @Roles('admin')
  getUploadUrl(@Body('content_type') contentType: string, @Body('file_name') fileName: string) {
    return this.resourcesService.getUploadUrl(contentType, fileName);
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles('admin')
  create(@Body() dto: CreateResourceDto, @Req() req: any) {
    return this.resourcesService.create(dto, req.user.id);
  }

  @Patch(':id')
  @UseGuards(RolesGuard)
  @Roles('admin')
  update(@Param('id') id: string, @Body() dto: UpdateResourceDto) {
    return this.resourcesService.update(id, dto);
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles('admin')
  remove(@Param('id') id: string) {
    return this.resourcesService.softDelete(id);
  }
}

@Controller('bookings')
@UseGuards(AuthGuard)
export class BookingResourceController {
  constructor(private readonly resourcesService: ResourcesService) {}

  @Patch(':id/resource')
  setSessionResource(@Param('id') bookingId: string, @Body() dto: SetSessionResourceDto, @Req() req: any) {
    return this.resourcesService.setBookingResource(bookingId, dto.resource_id || null, req.user.id, req.user.role);
  }
}
