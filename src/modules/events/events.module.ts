import { Module } from '@nestjs/common';
import { EventsService } from './events.service';
import { EventsController } from './events.controller';
import { AvailabilityController } from './availability.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Event } from '@/entities/event.entity';

@Module({
  controllers: [EventsController, AvailabilityController],
  providers: [EventsService],
  exports: [EventsService],
  imports: [TypeOrmModule.forFeature([Event])],
})
export class EventsModule {}
