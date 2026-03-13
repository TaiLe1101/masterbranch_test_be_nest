import { EventType } from '@/enums/event-type.enum';
import { Expose } from 'class-transformer';

export class EventResponseType {
  @Expose()
  id!: number;

  @Expose()
  title!: string;

  /** ISO-8601 với offset theo timezone của event, ví dụ: 2026-03-12T17:00:00.000+07:00 */
  @Expose()
  startAt!: string;

  /** ISO-8601 với offset theo timezone của event */
  @Expose()
  endAt!: string;

  @Expose()
  timezone!: string;

  @Expose()
  type!: EventType;

  @Expose()
  ownerId!: number;

  @Expose()
  notes?: string | null;

  @Expose()
  location?: string | null;

  @Expose()
  attendees?: string[];
}
