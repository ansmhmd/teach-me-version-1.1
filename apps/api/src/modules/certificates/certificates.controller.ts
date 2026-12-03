import { Controller, Get, Param, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { CertificatesService } from './certificates.service';

@Controller('certificates')
@UseGuards(AuthGuard)
export class CertificatesController {
  constructor(private readonly certificatesService: CertificatesService) {}

  @Get()
  list(@Req() req: any) {
    return this.certificatesService.list(req.user.id);
  }

  @Get(':id')
  get(@Param('id') id: string, @Req() req: any) {
    return this.certificatesService.get(id, req.user.id);
  }
}