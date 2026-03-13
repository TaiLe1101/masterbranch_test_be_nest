import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { EventsService } from './events.service';
import { Event } from '@/entities/event.entity';
import { EventType } from '@/enums/event-type.enum';
import { BadRequestException, ConflictException } from '@nestjs/common';

describe('EventsService', () => {
  let service: EventsService;
  type MockEventRecord = Partial<Event> & Record<string, unknown>;

  const mockRepository = {
    create: jest.fn<(dto: MockEventRecord) => MockEventRecord>((dto) => ({
      ...dto,
    })),
    save: jest.fn<(entity: MockEventRecord) => Promise<MockEventRecord>>(
      (entity) => Promise.resolve({ id: 1, ...entity }),
    ),
    find: jest.fn<(options?: unknown) => Promise<MockEventRecord[]>>(),
    findOne: jest.fn<(options?: unknown) => Promise<MockEventRecord | null>>(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EventsService,
        {
          provide: getRepositoryToken(Event),
          useValue: mockRepository,
        },
      ],
    }).compile();

    service = module.get<EventsService>(EventsService);
    jest.clearAllMocks();
  });

  // ==================== Validation Tests ====================
  describe('Validation', () => {
    it('should throw BadRequestException when endAt is before startAt', async () => {
      const dto = {
        title: 'Test Event',
        startAt: '2026-03-12T14:00:00Z',
        endAt: '2026-03-12T10:00:00Z',
        timezone: 'Asia/Ho_Chi_Minh',
        type: EventType.APPOINTMENT,
        ownerId: 1,
      };

      await expect(service.create(dto)).rejects.toThrow(BadRequestException);
      await expect(service.create(dto)).rejects.toThrow(
        'endAt must be after startAt',
      );
    });

    it('should throw BadRequestException when endAt equals startAt', async () => {
      const dto = {
        title: 'Test Event',
        startAt: '2026-03-12T10:00:00Z',
        endAt: '2026-03-12T10:00:00Z',
        timezone: 'Asia/Ho_Chi_Minh',
        type: EventType.APPOINTMENT,
        ownerId: 1,
      };

      await expect(service.create(dto)).rejects.toThrow(BadRequestException);
    });

    it('should create event successfully with valid data', async () => {
      const dto = {
        title: 'Valid Event',
        startAt: '2026-03-12T10:00:00Z',
        endAt: '2026-03-12T11:00:00Z',
        timezone: 'Asia/Ho_Chi_Minh',
        type: EventType.APPOINTMENT,
        ownerId: 1,
      };

      mockRepository.create.mockReturnValue({
        ...dto,
        startAt: new Date(dto.startAt),
        endAt: new Date(dto.endAt),
      });
      mockRepository.findOne.mockResolvedValue(null);
      mockRepository.save.mockResolvedValue({
        id: 1,
        ...dto,
        startAt: new Date(dto.startAt),
        endAt: new Date(dto.endAt),
      });

      const result = await service.create(dto);
      expect(result.id).toBe(1);
      expect(result.title).toBe('Valid Event');
      expect(mockRepository.save).toHaveBeenCalled();
    });
  });

  // ==================== Range Overlap Logic Tests ====================
  describe('findByRange', () => {
    it('should return events overlapping with the query range', async () => {
      const events = [
        {
          id: 1,
          title: 'Event 1',
          startAt: new Date('2026-03-12T09:00:00Z'),
          endAt: new Date('2026-03-12T10:00:00Z'),
          ownerId: 1,
        },
        {
          id: 2,
          title: 'Event 2',
          startAt: new Date('2026-03-12T11:00:00Z'),
          endAt: new Date('2026-03-12T12:00:00Z'),
          ownerId: 1,
        },
      ];
      mockRepository.find.mockResolvedValue(events);

      const result = await service.findByRange({
        ownerId: 1,
        from: '2026-03-12T08:00:00Z',
        to: '2026-03-12T13:00:00Z',
      });

      expect(result).toHaveLength(2);
      expect(result[0].id).toBe(1);
      expect(result[0].title).toBe('Event 1');
      expect(result[0].ownerId).toBe(1);
      expect(typeof result[0].startAt).toBe('string');
      expect(typeof result[0].endAt).toBe('string');
      expect(result[1].id).toBe(2);
      expect(mockRepository.find).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ ownerId: 1 }),
          order: { startAt: 'ASC' },
        }),
      );
    });

    it('should return empty array when no events in range', async () => {
      mockRepository.find.mockResolvedValue([]);

      const result = await service.findByRange({
        ownerId: 1,
        from: '2026-03-15T08:00:00Z',
        to: '2026-03-15T17:00:00Z',
      });

      expect(result).toEqual([]);
    });

    it('should find partially overlapping events (event starts before range)', async () => {
      const event = {
        id: 1,
        title: 'Partial Overlap',
        startAt: new Date('2026-03-12T07:00:00Z'),
        endAt: new Date('2026-03-12T09:30:00Z'),
        ownerId: 1,
      };
      mockRepository.find.mockResolvedValue([event]);

      const result = await service.findByRange({
        ownerId: 1,
        from: '2026-03-12T09:00:00Z',
        to: '2026-03-12T10:00:00Z',
      });

      expect(result).toHaveLength(1);
      expect(result[0].id).toBe(1);
      expect(result[0].title).toBe('Partial Overlap');
      expect(typeof result[0].startAt).toBe('string');
    });

    it('should find partially overlapping events (event ends after range)', async () => {
      const event = {
        id: 1,
        title: 'Partial Overlap End',
        startAt: new Date('2026-03-12T16:00:00Z'),
        endAt: new Date('2026-03-12T18:00:00Z'),
        ownerId: 1,
      };
      mockRepository.find.mockResolvedValue([event]);

      const result = await service.findByRange({
        ownerId: 1,
        from: '2026-03-12T09:00:00Z',
        to: '2026-03-12T17:00:00Z',
      });

      expect(result).toHaveLength(1);
      expect(result[0].id).toBe(1);
      expect(result[0].title).toBe('Partial Overlap End');
      expect(typeof result[0].startAt).toBe('string');
    });
  });

  // ==================== Overlap Prevention Tests (Complication) ====================
  describe('Overlap Prevention', () => {
    it('should throw ConflictException for overlapping APPOINTMENT', async () => {
      const dto = {
        title: 'New Appointment',
        startAt: '2026-03-12T10:00:00Z',
        endAt: '2026-03-12T11:00:00Z',
        timezone: 'Asia/Ho_Chi_Minh',
        type: EventType.APPOINTMENT,
        ownerId: 1,
      };

      mockRepository.create.mockReturnValue({
        ...dto,
        startAt: new Date(dto.startAt),
        endAt: new Date(dto.endAt),
      });
      mockRepository.findOne.mockResolvedValue({
        id: 1,
        title: 'Existing',
        startAt: new Date('2026-03-12T10:30:00Z'),
        endAt: new Date('2026-03-12T11:30:00Z'),
      });

      await expect(service.create(dto)).rejects.toThrow(ConflictException);
      await expect(service.create(dto)).rejects.toThrow(
        'Event overlaps with an existing appointment',
      );
    });

    it('should detect full enclosure overlap (existing event encloses new)', async () => {
      const dto = {
        title: 'Small Event',
        startAt: '2026-03-12T10:00:00Z',
        endAt: '2026-03-12T10:30:00Z',
        timezone: 'Asia/Ho_Chi_Minh',
        type: EventType.APPOINTMENT,
        ownerId: 1,
      };

      mockRepository.create.mockReturnValue({
        ...dto,
        startAt: new Date(dto.startAt),
        endAt: new Date(dto.endAt),
      });
      mockRepository.findOne.mockResolvedValue({
        id: 1,
        startAt: new Date('2026-03-12T09:00:00Z'),
        endAt: new Date('2026-03-12T11:00:00Z'),
      });

      await expect(service.create(dto)).rejects.toThrow(ConflictException);
    });

    it('should detect full enclosure overlap (new event encloses existing)', async () => {
      const dto = {
        title: 'Large Event',
        startAt: '2026-03-12T09:00:00Z',
        endAt: '2026-03-12T12:00:00Z',
        timezone: 'Asia/Ho_Chi_Minh',
        type: EventType.APPOINTMENT,
        ownerId: 1,
      };

      mockRepository.create.mockReturnValue({
        ...dto,
        startAt: new Date(dto.startAt),
        endAt: new Date(dto.endAt),
      });
      mockRepository.findOne.mockResolvedValue({
        id: 1,
        startAt: new Date('2026-03-12T10:00:00Z'),
        endAt: new Date('2026-03-12T11:00:00Z'),
      });

      await expect(service.create(dto)).rejects.toThrow(ConflictException);
    });

    it('should allow non-overlapping APPOINTMENT events', async () => {
      const dto = {
        title: 'Non-overlapping',
        startAt: '2026-03-12T14:00:00Z',
        endAt: '2026-03-12T15:00:00Z',
        timezone: 'Asia/Ho_Chi_Minh',
        type: EventType.APPOINTMENT,
        ownerId: 1,
      };

      mockRepository.create.mockReturnValue({
        ...dto,
        startAt: new Date(dto.startAt),
        endAt: new Date(dto.endAt),
      });
      mockRepository.findOne.mockResolvedValue(null);
      mockRepository.save.mockResolvedValue({
        id: 2,
        ...dto,
        startAt: new Date(dto.startAt),
        endAt: new Date(dto.endAt),
      });

      const result = await service.create(dto);
      expect(result.id).toBe(2);
      expect(mockRepository.findOne).toHaveBeenCalled();
    });

    it('should allow overlapping BLOCK events (no overlap check)', async () => {
      const dto = {
        title: 'Block Time',
        startAt: '2026-03-12T10:00:00Z',
        endAt: '2026-03-12T11:00:00Z',
        timezone: 'Asia/Ho_Chi_Minh',
        type: EventType.BLOCK,
        ownerId: 1,
      };

      mockRepository.create.mockReturnValue({
        ...dto,
        startAt: new Date(dto.startAt),
        endAt: new Date(dto.endAt),
      });
      mockRepository.save.mockResolvedValue({
        id: 3,
        ...dto,
        startAt: new Date(dto.startAt),
        endAt: new Date(dto.endAt),
      });

      const result = await service.create(dto);
      expect(result.id).toBe(3);
      expect(mockRepository.findOne).not.toHaveBeenCalled();
    });
  });

  // ==================== Availability Tests ====================
  describe('getAvailableSlots', () => {
    it('should return all working hours as slots when no events', async () => {
      mockRepository.find.mockResolvedValue([]);

      const result = await service.getAvailableSlots({
        ownerId: 1,
        from: '2026-03-12T00:00:00Z',
        to: '2026-03-12T23:59:59Z',
        timezone: 'UTC',
        slotDuration: 60,
        workingHours: { start: '09:00', end: '17:00' },
      });

      // 9:00-17:00 = 8 hours = 8 slots of 60 min
      expect(result).toHaveLength(8);
      expect(result[0].start).toContain('09:00');
      expect(result[7].end).toContain('17:00');
    });

    it('should exclude time occupied by events', async () => {
      mockRepository.find.mockResolvedValue([
        {
          startAt: new Date('2026-03-12T10:00:00Z'),
          endAt: new Date('2026-03-12T11:00:00Z'),
          ownerId: 1,
        },
      ]);

      const result = await service.getAvailableSlots({
        ownerId: 1,
        from: '2026-03-12T00:00:00Z',
        to: '2026-03-12T23:59:59Z',
        timezone: 'UTC',
        slotDuration: 60,
        workingHours: { start: '09:00', end: '17:00' },
      });

      // 9:00-10:00 (1 slot) + 11:00-17:00 (6 slots) = 7 slots
      expect(result).toHaveLength(7);
      // No slot should start at 10:00
      const starts = result.map((s) => s.start);
      expect(starts.some((s) => s.includes('T10:00'))).toBe(false);
    });

    it('should handle multiple events in a day', async () => {
      mockRepository.find.mockResolvedValue([
        {
          startAt: new Date('2026-03-12T09:00:00Z'),
          endAt: new Date('2026-03-12T10:00:00Z'),
          ownerId: 1,
        },
        {
          startAt: new Date('2026-03-12T12:00:00Z'),
          endAt: new Date('2026-03-12T13:00:00Z'),
          ownerId: 1,
        },
      ]);

      const result = await service.getAvailableSlots({
        ownerId: 1,
        from: '2026-03-12T00:00:00Z',
        to: '2026-03-12T23:59:59Z',
        timezone: 'UTC',
        slotDuration: 60,
        workingHours: { start: '09:00', end: '17:00' },
      });

      // 10:00-12:00 (2 slots) + 13:00-17:00 (4 slots) = 6 slots
      expect(result).toHaveLength(6);
    });

    it('should return slots with correct duration (30 min)', async () => {
      mockRepository.find.mockResolvedValue([]);

      const result = await service.getAvailableSlots({
        ownerId: 1,
        from: '2026-03-12T00:00:00Z',
        to: '2026-03-12T23:59:59Z',
        timezone: 'UTC',
        slotDuration: 30,
        workingHours: { start: '09:00', end: '11:00' },
      });

      // 9:00-11:00 = 2 hours = 4 slots of 30 min
      expect(result).toHaveLength(4);
      expect(result[0].start).toContain('09:00');
      expect(result[0].end).toContain('09:30');
      expect(result[1].start).toContain('09:30');
      expect(result[1].end).toContain('10:00');
    });

    it('should not return slots shorter than requested duration', async () => {
      mockRepository.find.mockResolvedValue([
        {
          startAt: new Date('2026-03-12T09:45:00Z'),
          endAt: new Date('2026-03-12T10:00:00Z'),
          ownerId: 1,
        },
      ]);

      const result = await service.getAvailableSlots({
        ownerId: 1,
        from: '2026-03-12T00:00:00Z',
        to: '2026-03-12T23:59:59Z',
        timezone: 'UTC',
        slotDuration: 60,
        workingHours: { start: '09:00', end: '11:00' },
      });

      // 09:00-09:45 = 45 min (not enough for 60 min slot)
      // 10:00-11:00 = 60 min (1 slot)
      expect(result).toHaveLength(1);
      expect(result[0].start).toContain('10:00');
    });

    it('should handle events spanning multiple days correctly', async () => {
      mockRepository.find.mockResolvedValue([]);

      const result = await service.getAvailableSlots({
        ownerId: 1,
        from: '2026-03-12T00:00:00Z',
        to: '2026-03-13T23:59:59Z',
        timezone: 'UTC',
        slotDuration: 60,
        workingHours: { start: '09:00', end: '17:00' },
      });

      // 2 days × 8 slots = 16 slots
      expect(result).toHaveLength(16);
    });

    it('should throw BadRequestException when availability range is invalid', async () => {
      await expect(
        service.getAvailableSlots({
          ownerId: 1,
          from: '2026-03-12T23:59:59Z',
          to: '2026-03-12T00:00:00Z',
          timezone: 'UTC',
          slotDuration: 60,
          workingHours: { start: '09:00', end: '17:00' },
        }),
      ).rejects.toThrow('to must be after from');
    });

    it('should throw BadRequestException when working hours are invalid', async () => {
      await expect(
        service.getAvailableSlots({
          ownerId: 1,
          from: '2026-03-12T00:00:00Z',
          to: '2026-03-12T23:59:59Z',
          timezone: 'UTC',
          slotDuration: 60,
          workingHours: { start: '17:00', end: '09:00' },
        }),
      ).rejects.toThrow('workingHours.end must be after workingHours.start');
    });
  });
});
