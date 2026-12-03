import { Controller, Get, Post, Put, Param, Body, Query, Req, UseGuards, Res } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { RolesGuard } from '../../common/roles.guard';
import { Roles } from '../../common/roles.decorator';
import { PaymentsService } from './payments.service';
import { OffsetPaginationDto } from '../../common/pagination.dto';
import { IsString, IsNumber, IsEnum, IsOptional, Min } from 'class-validator';
import { Response } from 'express';

enum PaymentMethod { CCP = 'ccp', BARIDIMOB = 'baridimob', CHARGILY = 'chargily' }

class CreatePaymentDto {
  @IsString() booking_id: string;
  @IsNumber() @Min(1) amount: number;
  @IsEnum(PaymentMethod) method: PaymentMethod;
  @IsOptional() @IsString() transaction_id?: string;
  @IsOptional() @IsString() receipt_url?: string;
}

@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Get()
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('admin')
  list(@Query() pagination: OffsetPaginationDto, @Req() req: any) {
    return this.paymentsService.list(pagination, req.user.role);
  }

  @Get('mine')
  @UseGuards(AuthGuard)
  mine(@Query() pagination: OffsetPaginationDto, @Req() req: any) {
    return this.paymentsService.mine(req.user.id, pagination);
  }

  @Get(':id/receipt')
  @UseGuards(AuthGuard)
  receipt(@Param('id') id: string, @Req() req: any, @Res() res: Response) {
    return this.paymentsService.receipt(id, req.user.id, req.user.role, res);
  }

  @Post()
  @UseGuards(AuthGuard)
  create(@Body() dto: CreatePaymentDto, @Req() req: any) {
    return this.paymentsService.create(req.user.id, dto);
  }

  @Put(':id/verify')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('admin')
  verify(@Param('id') id: string, @Body('status') status: 'approved' | 'rejected', @Req() req: any) {
    return this.paymentsService.verify(id, status, req.user.role);
  }
}
