import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { describe, expect, it } from '@jest/globals';
import { ReqCreateEventDto } from './req-create-event.dto';
import { ReqAvailabilityQueryDto } from './req-availability-query.dto';

describe('Events DTO validation', () => {
  it('should reject missing required create fields', async () => {
    const dto = plainToInstance(ReqCreateEventDto, {
      startAt: '2026-03-12T10:00:00Z',
      endAt: '2026-03-12T11:00:00Z',
      timezone: 'Asia/Ho_Chi_Minh',
      type: 'APPOINTMENT',
    });

    const errors = await validate(dto);
    const messages = errors.flatMap((error) =>
      Object.values(error.constraints ?? {}),
    );

    expect(messages).toContain('Title is required');
    expect(messages).toContain('Owner ID is required');
  });

  it('should reject invalid ISO-8601 create fields', async () => {
    const dto = plainToInstance(ReqCreateEventDto, {
      title: 'Invalid time event',
      startAt: '2026/03/12 10:00:00',
      endAt: 'not-a-date',
      timezone: 'Asia/Ho_Chi_Minh',
      type: 'APPOINTMENT',
      ownerId: 1,
    });

    const errors = await validate(dto);
    const messages = errors.flatMap((error) =>
      Object.values(error.constraints ?? {}),
    );

    expect(messages).toContain(
      'Start time must be a valid ISO-8601 date string',
    );
    expect(messages).toContain('End time must be a valid ISO-8601 date string');
  });

  it('should reject invalid IANA timezone', async () => {
    const dto = plainToInstance(ReqCreateEventDto, {
      title: 'Bad timezone',
      startAt: '2026-03-12T10:00:00Z',
      endAt: '2026-03-12T11:00:00Z',
      timezone: 'VN',
      type: 'APPOINTMENT',
      ownerId: 1,
    });

    const errors = await validate(dto);
    const messages = errors.flatMap((error) =>
      Object.values(error.constraints ?? {}),
    );

    expect(messages).toContain('Timezone must be a valid IANA timezone');
  });

  it('should reject invalid availability fields', async () => {
    const dto = plainToInstance(ReqAvailabilityQueryDto, {
      ownerId: 1,
      from: 'invalid',
      to: '2026-03-12T23:59:59Z',
      timezone: 'Invalid/Zone',
      slotDuration: 0,
      workingHours: { start: '9:00', end: '17:00' },
    });

    const errors = await validate(dto);
    const messages = errors.flatMap((error) => {
      const ownMessages = Object.values(error.constraints ?? {});
      const childMessages = (error.children ?? []).flatMap((child) =>
        Object.values(child.constraints ?? {}),
      );

      return [...ownMessages, ...childMessages];
    });

    expect(messages).toContain('From must be a valid ISO-8601 date string');
    expect(messages).toContain('Timezone must be a valid IANA timezone');
    expect(messages).toContain('Slot duration must be at least 1 minute');
    expect(messages).toContain('start must be in HH:mm format');
  });
});
