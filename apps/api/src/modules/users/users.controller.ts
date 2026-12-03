import { Controller, Get, Put, Param, Body, Query, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { RolesGuard } from '../../common/roles.guard';
import { Roles } from '../../common/roles.decorator';
import { UsersService } from './users.service';
import { OffsetPaginationDto } from '../../common/pagination.dto';
import { IsString, IsOptional } from 'class-validator';

class UpdateProfileDto {
  @IsOptional() @IsString() full_name?: string;
  @IsOptional() @IsString() role?: string;
  @IsOptional() @IsString() avatar_url?: string;
}

@Controller('users')
@UseGuards(AuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('profile')
  getProfile(@Req() req: any) {
    return this.usersService.getProfile(req.user.id);
  }

  @Put('profile')
  updateProfile(@Body() dto: UpdateProfileDto, @Req() req: any) {
    return this.usersService.updateProfile(req.user.id, req.user.id, req.user.role, dto);
  }

  @Get()
  @UseGuards(RolesGuard)
  @Roles('admin')
  listUsers(@Query() pagination: OffsetPaginationDto, @Req() req: any) {
    return this.usersService.listUsers(req.user.role, pagination);
  }
}
