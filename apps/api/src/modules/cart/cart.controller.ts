import { Controller, Get, Post, Patch, Delete, Param, Body, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { CartService } from './cart.service';
import { IsString, IsInt, IsOptional, IsEnum, Min, Matches, MaxLength } from 'class-validator';

enum PaymentMethod { CCP = 'ccp', BARIDIMOB = 'baridimob', CHARGILY = 'chargily' }

class AddCartItemDto {
  @IsString() course_id: string;
  @IsOptional() @IsInt() @Min(1) quantity?: number;
  @IsOptional() @IsString() @Matches(/^\d{4}-\d{2}-\d{2}$/) booking_date?: string;
  @IsOptional() @IsString() start_time?: string;
}

class UpdateCartItemDto {
  @IsOptional() @IsInt() @Min(1) quantity?: number;
  @IsOptional() @IsString() @Matches(/^\d{4}-\d{2}-\d{2}$/) booking_date?: string;
  @IsOptional() @IsString() start_time?: string;
}

class CheckoutDto {
  @IsEnum(PaymentMethod) payment_method: PaymentMethod;
  @IsOptional() @IsString() transaction_id?: string;
  @IsOptional() @IsString() receipt_url?: string;
  @IsOptional() @IsString() @MaxLength(200) idempotency_key?: string;
}

@Controller('cart')
@UseGuards(AuthGuard)
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @Get()
  getCart(@Req() req: any) {
    return this.cartService.getCart(req.user.id);
  }

  @Post('items')
  addItem(@Body() dto: AddCartItemDto, @Req() req: any) {
    return this.cartService.addItem(req.user.id, dto);
  }

  @Patch('items/:itemId')
  updateItem(@Param('itemId') itemId: string, @Body() dto: UpdateCartItemDto, @Req() req: any) {
    return this.cartService.updateItem(req.user.id, itemId, dto);
  }

  @Delete('items/:itemId')
  removeItem(@Param('itemId') itemId: string, @Req() req: any) {
    return this.cartService.removeItem(req.user.id, itemId);
  }

  @Post('checkout')
  checkout(@Body() dto: CheckoutDto, @Req() req: any) {
    return this.cartService.checkout(req.user.id, dto);
  }
}