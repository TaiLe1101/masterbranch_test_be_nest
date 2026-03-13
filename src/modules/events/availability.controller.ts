import { Body, Controller, HttpStatus, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { EventsService } from './events.service';
import { ReqAvailabilityQueryDto } from './dto/req-availability-query.dto';
import { ResponseApi } from '@/types/response-api.type';

@ApiTags('Availability')
@Controller('availability')
export class AvailabilityController {
  constructor(private readonly eventsService: EventsService) {}

  @Post('query')
  @ApiOperation({
    summary: 'Query available time slots',
    description:
      'Returns available time slots for a given owner within working hours, excluding times occupied by existing events. Slots are split by the specified duration in minutes.',
  })
  @ApiOkResponse({ description: 'Available slots retrieved successfully' })
  async query(@Body() queryDto: ReqAvailabilityQueryDto) {
    const slots = await this.eventsService.getAvailableSlots(queryDto);
    return new ResponseApi(HttpStatus.OK, 'Available slots retrieved', {
      ownerId: queryDto.ownerId,
      timezone: queryDto.timezone,
      slots,
    });
  }
}
