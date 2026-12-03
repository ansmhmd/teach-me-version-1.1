import { Controller, Get, Post, Body, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { ReferralsService } from './referrals.service';
import { IsString } from 'class-validator';

class ClaimDto {
  @IsString() code: string;
}

@Controller('referrals')
export class ReferralsController {
  constructor(private readonly referralsService: ReferralsService) {}

  @Get('me')
  @UseGuards(AuthGuard)
  myReferrals(@Req() req: any) {
    return this.referralsService.myReferrals(req.user.id);
  }

  @Post('claim')
  @UseGuards(AuthGuard)
  claim(@Body() dto: ClaimDto, @Req() req: any) {
    return this.referralsService.claim(dto.code, req.user.id);
  }
}