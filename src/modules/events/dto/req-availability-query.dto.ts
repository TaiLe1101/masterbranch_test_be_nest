import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIanaTimezone } from '@/validators/is-iana-timezone.validator';
import {
  IsDateString,
  IsNotEmpty,
  IsNumber,
  IsString,
  Matches,
  Min,
  ValidateNested,
} from 'class-validator';

export class WorkingHoursDto {
  @ApiProperty({ example: '09:00', description: 'Working hours start (HH:mm)' })
  @IsNotEmpty({ message: 'Working hours start is required' })
  @IsString()
  @Matches(/^\d{2}:\d{2}$/, { message: 'start must be in HH:mm format' })
  start!: string;

  @ApiProperty({ example: '17:00', description: 'Working hours end (HH:mm)' })
  @IsNotEmpty({ message: 'Working hours end is required' })
  @IsString()
  @Matches(/^\d{2}:\d{2}$/, { message: 'end must be in HH:mm format' })
  end!: string;
}

export class ReqAvailabilityQueryDto {
  @ApiProperty({ example: 1, description: 'ID of the calendar owner' })
  @IsNotEmpty({ message: 'Owner ID is required' })
  @IsNumber({}, { message: 'Owner ID must be a number' })
  ownerId!: number;

  @ApiProperty({
    example: '2026-03-12T00:00:00Z',
    description: 'Start of availability query range (ISO-8601)',
  })
  @IsNotEmpty({ message: 'From date is required' })
  @IsDateString({}, { message: 'From must be a valid ISO-8601 date string' })
  from!: string;

  @ApiProperty({
    example: '2026-03-12T23:59:59Z',
    description: 'End of availability query range (ISO-8601)',
  })
  @IsNotEmpty({ message: 'To date is required' })
  @IsDateString({}, { message: 'To must be a valid ISO-8601 date string' })
  to!: string;

  @ApiProperty({
    example: 'Asia/Ho_Chi_Minh',
    description: 'IANA timezone string',
  })
  @IsNotEmpty({ message: 'Timezone is required' })
  @IsString({ message: 'Timezone must be a string' })
  @IsIanaTimezone({ message: 'Timezone must be a valid IANA timezone' })
  timezone!: string;

  @ApiProperty({
    example: 30,
    description: 'Slot duration in minutes',
    minimum: 1,
  })
  @IsNotEmpty({ message: 'Slot duration is required' })
  @IsNumber({}, { message: 'Slot duration must be a number' })
  @Min(1, { message: 'Slot duration must be at least 1 minute' })
  slotDuration!: number;

  @ApiProperty({
    description: 'Working hours boundaries',
    type: WorkingHoursDto,
  })
  @IsNotEmpty({ message: 'Working hours are required' })
  @ValidateNested()
  @Type(() => WorkingHoursDto)
  workingHours!: WorkingHoursDto;
}
