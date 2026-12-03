import { Module } from '@nestjs/common';
import { ResourcesController, BookingResourceController } from './resources.controller';
import { ResourcesService } from './resources.service';

@Module({
  controllers: [ResourcesController, BookingResourceController],
  providers: [ResourcesService],
})
export class ResourcesModule {}
