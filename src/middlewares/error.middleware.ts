import {
  HttpException,
  HttpStatus,
  Injectable,
  NestMiddleware,
} from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';
import { ResponseApi } from '@/types/response-api.type';

@Injectable()
export class ErrorMiddleware implements NestMiddleware {
  constructor() {}

  use(req: Request, res: Response, next: NextFunction) {
    try {
      next();
    } catch (err: any) {
      this.handleError(err, req, res);
    }
  }

  private handleError(err: any, req: Request, res: Response) {
    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';

    if (err instanceof HttpException) {
      status = err.getStatus();
      message = err.message;
    }

    return res.status(status).json(new ResponseApi(status, message));
  }
}
