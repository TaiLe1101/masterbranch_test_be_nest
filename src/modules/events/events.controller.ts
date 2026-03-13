import { Body, Controller, Get, HttpStatus, Post, Query } from '@nestjs/common';
import {
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { EventsService } from './events.service';
import { ReqCreateEventDto } from './dto/req-create-event.dto';
import { ReqQueryEventsDto } from './dto/req-query-events.dto';
import { ResponseApi } from '@/types/response-api.type';

@ApiTags('Events')
@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Post()
  @ApiOperation({
    summary: 'Create a new event',
    description:
      'Creates a calendar event. APPOINTMENT events are checked for overlap with existing appointments of the same owner. Returns HTTP 409 if overlapping.',
  })
  @ApiCreatedResponse({ description: 'Event created successfully' })
  @ApiConflictResponse({
    description: 'Event overlaps with an existing appointment',
  })
  async create(@Body() createEventDto: ReqCreateEventDto) {
    const event = await this.eventsService.create(createEventDto);
    return new ResponseApi(
      HttpStatus.CREATED,
      'Event created successfully',
      event,
    );
  }

  @Get()
  @ApiOperation({
    summary: 'List events in a time range',
    description:
      'Returns all events for a given owner that overlap with the specified time range [from, to].',
  })
  @ApiOkResponse({ description: 'Events retrieved successfully' })
  async findByRange(@Query() query: ReqQueryEventsDto) {
    const events = await this.eventsService.findByRange(query);
    return new ResponseApi(
      HttpStatus.OK,
      'Events retrieved successfully',
      events,
    );
  }
}
