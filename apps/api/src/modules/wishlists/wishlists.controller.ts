import { Controller, Get, Post, Delete, Param, Body, Req, UseGuards } from '@nestjs/common';
import { IsString } from 'class-validator';
import { AuthGuard } from '../auth/auth.guard';
import { WishlistsService } from './wishlists.service';

class AddWishlistDto {
  @IsString() course_id: string;
}

@Controller('wishlists')
@UseGuards(AuthGuard)
export class WishlistsController {
  constructor(private readonly wishlistsService: WishlistsService) {}

  @Get()
  list(@Req() req: any) {
    return this.wishlistsService.list(req.user.id);
  }

  @Post()
  add(@Body() dto: AddWishlistDto, @Req() req: any) {
    return this.wishlistsService.add(req.user.id, dto.course_id);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @Req() req: any) {
    return this.wishlistsService.remove(id, req.user.id);
  }
}
