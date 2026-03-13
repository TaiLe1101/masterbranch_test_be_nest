import { EventType } from '@/enums/event-type.enum';
import { Expose } from 'class-transformer';

export class EventResponseType {
  @Expose()
  title!: string;

  @Expose()
  startAt!: Date;

  @Expose()
  endAt!: Date;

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
