import { Event } from '@/entities/event.entity';
import { EventType } from '@/enums/event-type.enum';
import { ReqCreateEventDto } from '@/modules/events/dto/req-create-event.dto';
import { ReqQueryEventsDto } from '@/modules/events/dto/req-query-events.dto';
import { ReqAvailabilityQueryDto } from '@/modules/events/dto/req-availability-query.dto';
import { EventResponseType } from '@/types/event-response-type.type';
import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThan, MoreThan, Repository } from 'typeorm';
import { DateTime, IANAZone } from 'luxon';

@Injectable()
export class EventsService {
  constructor(
    @InjectRepository(Event)
    private eventRepository: Repository<Event>,
  ) {}

  async create(createEventDto: ReqCreateEventDto): Promise<EventResponseType> {
    this.ensureValidTimezone(createEventDto.timezone);

    const startAt = this.parseIsoDateTime(
      createEventDto.startAt,
      'Start time must be a valid ISO-8601 date string',
    );
    const endAt = this.parseIsoDateTime(
      createEventDto.endAt,
      'End time must be a valid ISO-8601 date string',
    );

    if (endAt <= startAt) {
      throw new BadRequestException('endAt must be after startAt');
    }

    const event = this.eventRepository.create({
      ...createEventDto,
      startAt,
      endAt,
    });

    if (event.type === EventType.APPOINTMENT) {
      const overlapping = await this.eventRepository.findOne({
        where: {
          ownerId: event.ownerId,
          type: EventType.APPOINTMENT,
          startAt: LessThan(event.endAt),
          endAt: MoreThan(event.startAt),
        },
      });

      if (overlapping) {
        throw new ConflictException(
          'Event overlaps with an existing appointment',
        );
      }
    }

    const saved = await this.eventRepository.save(event);
    return this.toResponse(saved);
  }

  async findByRange(query: ReqQueryEventsDto): Promise<EventResponseType[]> {
    const from = this.parseIsoDateTime(
      query.from,
      'From must be a valid ISO-8601 date string',
    );
    const to = this.parseIsoDateTime(
      query.to,
      'To must be a valid ISO-8601 date string',
    );

    if (to <= from) {
      throw new BadRequestException('to must be after from');
    }

    const events = await this.eventRepository.find({
      where: {
        ownerId: query.ownerId,
        startAt: LessThan(to),
        endAt: MoreThan(from),
      },
      order: { startAt: 'ASC' },
    });

    return events.map((e) => this.toResponse(e));
  }

  async getAvailableSlots(
    query: ReqAvailabilityQueryDto,
  ): Promise<{ start: string; end: string }[]> {
    const { ownerId, timezone, slotDuration, workingHours } = query;
    this.ensureValidTimezone(timezone);

    const from = this.parseIsoDateTime(
      query.from,
      'From must be a valid ISO-8601 date string',
    );
    const to = this.parseIsoDateTime(
      query.to,
      'To must be a valid ISO-8601 date string',
    );

    if (to <= from) {
      throw new BadRequestException('to must be after from');
    }

    if (!this.isWorkingHoursRangeValid(workingHours.start, workingHours.end)) {
      throw new BadRequestException(
        'workingHours.end must be after workingHours.start',
      );
    }

    const events = await this.eventRepository.find({
      where: {
        ownerId,
        startAt: LessThan(to),
        endAt: MoreThan(from),
      },
      order: { startAt: 'ASC' },
    });

    const slots: { start: string; end: string }[] = [];
    const queryFrom = DateTime.fromJSDate(from, { zone: timezone });
    const queryTo = DateTime.fromJSDate(to, { zone: timezone });

    let day = queryFrom.startOf('day');
    const lastDay = queryTo.startOf('day');

    while (day <= lastDay) {
      const [sh, sm] = workingHours.start.split(':').map(Number);
      const [eh, em] = workingHours.end.split(':').map(Number);

      let workStart = day.set({
        hour: sh,
        minute: sm,
        second: 0,
        millisecond: 0,
      });
      let workEnd = day.set({
        hour: eh,
        minute: em,
        second: 0,
        millisecond: 0,
      });

      if (workStart < queryFrom) workStart = queryFrom;
      if (workEnd > queryTo) workEnd = queryTo;

      if (workStart >= workEnd) {
        day = day.plus({ days: 1 });
        continue;
      }

      const dayEvents = events
        .map((e) => ({
          start: DateTime.fromJSDate(e.startAt, { zone: timezone }),
          end: DateTime.fromJSDate(e.endAt, { zone: timezone }),
        }))
        .filter((e) => e.start < workEnd && e.end > workStart)
        .sort((a, b) => a.start.toMillis() - b.start.toMillis());

      let cursor = workStart;
      for (const event of dayEvents) {
        const eventStart = event.start < workStart ? workStart : event.start;
        const eventEnd = event.end > workEnd ? workEnd : event.end;

        if (cursor < eventStart) {
          this.addSlots(slots, cursor, eventStart, slotDuration);
        }
        if (eventEnd > cursor) {
          cursor = eventEnd;
        }
      }

      if (cursor < workEnd) {
        this.addSlots(slots, cursor, workEnd, slotDuration);
      }

      day = day.plus({ days: 1 });
    }

    return slots;
  }

  private toResponse(event: Event): EventResponseType {
    const zone = event.timezone || 'UTC';
    return {
      id: event.id,
      title: event.title,
      startAt: DateTime.fromJSDate(event.startAt, { zone }).toISO()!,
      endAt: DateTime.fromJSDate(event.endAt, { zone }).toISO()!,
      timezone: event.timezone,
      type: event.type,
      ownerId: event.ownerId,
      notes: event.notes,
      location: event.location,
      attendees: event.attendees,
    };
  }

  private ensureValidTimezone(timezone: string): void {
    if (!IANAZone.isValidZone(timezone)) {
      throw new BadRequestException('Timezone must be a valid IANA timezone');
    }
  }

  private parseIsoDateTime(value: string, errorMessage: string): Date {
    const parsed = DateTime.fromISO(value, { setZone: true });
    if (!parsed.isValid) {
      throw new BadRequestException(errorMessage);
    }

    return parsed.toUTC().toJSDate();
  }

  private isWorkingHoursRangeValid(start: string, end: string): boolean {
    const [startHour, startMinute] = start.split(':').map(Number);
    const [endHour, endMinute] = end.split(':').map(Number);

    return endHour * 60 + endMinute > startHour * 60 + startMinute;
  }

  private addSlots(
    slots: { start: string; end: string }[],
    from: DateTime,
    to: DateTime,
    durationMinutes: number,
  ): void {
    let cursor = from;
    while (cursor.plus({ minutes: durationMinutes }) <= to) {
      const slotEnd = cursor.plus({ minutes: durationMinutes });
      slots.push({
        start: cursor.toISO()!,
        end: slotEnd.toISO()!,
      });
      cursor = slotEnd;
    }
  }
}
