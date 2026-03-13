import { EventType } from '@/enums/event-type.enum';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsDate,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';

export class ReqCreateEventDto {
  @ApiProperty({ example: 'Team Meeting', description: 'Event title' })
  @IsNotEmpty({ message: 'Title is required' })
  @IsString({ message: 'Title must be a string' })
  title!: string;

  @ApiProperty({
    example: '2026-03-12T10:00:00Z',
    description: 'Event start time (ISO-8601)',
  })
  @IsNotEmpty({ message: 'Start time is required' })
  @Type(() => Date)
  @IsDate({ message: 'Start time must be a valid date' })
  startAt!: Date;

  @ApiProperty({
    example: '2026-03-12T11:00:00Z',
    description: 'Event end time (ISO-8601)',
  })
  @IsNotEmpty({ message: 'End time is required' })
  @Type(() => Date)
  @IsDate({ message: 'End time must be a valid date' })
  endAt!: Date;

  @ApiProperty({
    example: 'Asia/Ho_Chi_Minh',
    description: 'IANA timezone string',
  })
  @IsNotEmpty({ message: 'Timezone is required' })
  @IsString({ message: 'Timezone must be a string' })
  timezone!: string;

  @ApiProperty({
    enum: EventType,
    example: EventType.APPOINTMENT,
    description: 'Event type: APPOINTMENT or BLOCK',
  })
  @IsNotEmpty({ message: 'Event type is required' })
  @IsEnum(EventType, {
    message: 'Event type must be either APPOINTMENT or BLOCK',
  })
  type!: EventType;

  @ApiProperty({ example: 1, description: 'ID of the calendar owner' })
  @IsNotEmpty({ message: 'Owner ID is required' })
  @IsNumber({}, { message: 'Owner ID must be a number' })
  ownerId!: number;

  @ApiPropertyOptional({
    example: 'Discuss Q2 goals',
    description: 'Additional notes',
  })
  @IsOptional()
  notes?: string | null;

  @ApiPropertyOptional({
    example: 'Room 101',
    description: 'Event location',
  })
  @IsOptional()
  location?: string | null;

  @ApiPropertyOptional({
    example: ['user1@example.com', 'user2@example.com'],
    description: 'List of attendee emails or IDs',
    type: [String],
  })
  @IsOptional()
  @IsArray({ message: 'Attendees must be an array' })
  @IsString({ each: true, message: 'Each attendee must be a string' })
  attendees?: string[];
}
