import {
  CallHandler,
  ExecutionContext,
  NestInterceptor
} from '@nestjs/common/interfaces';
import { finalize, Observable } from 'rxjs';
import { HttpException, HttpStatus, Injectable } from '@nestjs/common';

@Injectable()
export class HealthInterceptor implements NestInterceptor {
  private readonly activeClients = new Map<string, number>();
  private readonly maxConnections = 5;

  intercept(
    context: ExecutionContext,
    next: CallHandler<any>
  ): Observable<any> | Promise<Observable<any>> {
    const ip = context.switchToHttp().getRequest().ip;
    const current = this.activeClients.get(ip) ?? 0;
    if (current >= this.maxConnections)
      throw new HttpException(
        'Too many requests',
        HttpStatus.TOO_MANY_REQUESTS
      );
    this.activeClients.set(ip, current + 1);
    return next.handle().pipe(
      finalize(() => {
        const left = (this.activeClients.get(ip) ?? 1) - 1;
        if (left <= 0) {
          this.activeClients.delete(ip);
        } else {
          this.activeClients.set(ip, left);
        }
      })
    );
  }
}
