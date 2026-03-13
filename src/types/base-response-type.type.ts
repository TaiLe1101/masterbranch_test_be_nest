import { plainToInstance } from 'class-transformer';

export class BaseResponseType {
  id!: number;

  static from<T>(this: new (...args: any[]) => T, plain: any): T {
    return plainToInstance(this, plain, {
      excludeExtraneousValues: true,
    });
  }
}
