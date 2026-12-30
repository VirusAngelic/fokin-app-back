import { Public } from '@nestjs/authentication';
import { Controller, Sse, UseInterceptors } from '@nestjs/common';
import { Observable } from 'rxjs';
import { HealthService } from './health.service';
import { HealthInterceptor } from './health.interceptor';
import { TStreamData } from './health.types';

@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Sse('/stream', { maxPendingDataLength: 16 * 1024 })
  @Public()
  @UseInterceptors(HealthInterceptor)
  stream(): Observable<TStreamData> {
    return this.healthService.getStreamStatus();
  }
}
