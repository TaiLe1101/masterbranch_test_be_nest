import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDateString, IsNotEmpty, IsNumber } from 'class-validator';

export class ReqQueryEventsDto {
  @ApiProperty({ example: 1, description: 'ID of the calendar owner' })
  @IsNotEmpty({ message: 'Owner ID is required' })
  @Type(() => Number)
  @IsNumber({}, { message: 'Owner ID must be a number' })
  ownerId!: number;

  @ApiProperty({
    example: '2026-03-12T00:00:00Z',
    description: 'Start of query range (ISO-8601)',
  })
  @IsNotEmpty({ message: 'From date is required' })
  @IsDateString({}, { message: 'From must be a valid ISO-8601 date string' })
  from!: string;

  @ApiProperty({
    example: '2026-03-12T23:59:59Z',
    description: 'End of query range (ISO-8601)',
  })
  @IsNotEmpty({ message: 'To date is required' })
  @IsDateString({}, { message: 'To must be a valid ISO-8601 date string' })
  to!: string;
}
