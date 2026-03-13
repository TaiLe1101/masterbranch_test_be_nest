import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ResponseApi<T> {
  @ApiProperty({ example: 200, description: 'HTTP status code' })
  statusCode: number;

  @ApiProperty({ example: 'Success', description: 'Response message' })
  message: string;

  @ApiPropertyOptional({ description: 'Response data (if any)' })
  data?: T;

  constructor(status: number, message: string, data?: T) {
    this.statusCode = status;
    this.message = message;
    this.data = data;
  }
}
