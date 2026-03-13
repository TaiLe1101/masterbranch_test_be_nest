import { BaseEntity } from '@/entities/base.entity';
import { EventType } from '@/enums/event-type.enum';
import { Column, Entity } from 'typeorm';

@Entity('events')
export class Event extends BaseEntity {
  @Column({
    name: 'title',
    type: 'varchar',
    length: 255,
    nullable: false,
    comment: 'Event title',
  })
  title!: string;

  @Column({
    name: 'start_at',
    type: 'datetime',
    nullable: false,
    comment: 'ISO-8601 datetime strings',
  })
  startAt!: Date;

  @Column({
    name: 'end_at',
    type: 'datetime',
    nullable: false,
    comment: 'ISO-8601 datetime strings',
  })
  endAt!: Date;

  @Column({
    name: 'timezone',
    type: 'varchar',
    length: 255,
    nullable: false,
    comment: 'IANA timezone string (e.g., Australia/Darwin)',
  })
  timezone!: string;

  @Column({
    name: 'type',
    type: 'enum',
    enum: EventType,
    default: EventType.APPOINTMENT,
    nullable: false,
    comment: 'Type of event: APPOINTMENT or BLOCK',
  })
  type!: EventType;

  @Column({
    name: 'owner_id',
    type: 'int',
    nullable: false,
    comment: 'ID of the user who owns this event',
  })
  ownerId!: number;

  @Column({
    name: 'notes',
    type: 'text',
    nullable: true,
    comment: 'Additional notes or description for the event',
  })
  notes?: string | null;

  @Column({
    name: 'location',
    type: 'varchar',
    length: 255,
    nullable: true,
    comment: 'Location of the event',
  })
  location?: string | null;

  @Column({
    name: 'attendees',
    type: 'simple-array',
    nullable: true,
    comment: 'List of attendees (email addresses or user IDs)',
  })
  attendees?: string[];
}
