import { plainToInstance } from 'class-transformer';
import { PrimaryGeneratedColumn } from 'typeorm';

export class BaseEntity {
  @PrimaryGeneratedColumn({ name: 'id' })
  id!: number;

  static from<T>(this: new (...args: any[]) => T, plain: any): T {
    return plainToInstance(this, plain);
  }
}
