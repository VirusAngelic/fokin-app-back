import {
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnModuleDestroy
} from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import {
  defer,
  interval,
  map,
  merge,
  Observable,
  startWith,
  Subject,
  takeUntil
} from 'rxjs';
import { HealthSnapshot, HealthStatus, TStreamData } from './health.types';

const CHECK_INTERVAL_MS = 5_000;
const CHECK_TIMEOUT_MS = 3_000;
const HEARTBEAT_INTERVAL_MS = 15_000;
const RETRY_MS = 3_000;
const CONNECTED_STATE = 1;

@Injectable()
export class HealthService implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(HealthService.name);
  private readonly changes$ = new Subject<HealthSnapshot>();
  private readonly shutdown$ = new Subject<void>();
  private current?: HealthSnapshot;
  private timer?: NodeJS.Timeout;
  private stopped = false;
  private lastError?: unknown;

  constructor(@InjectConnection() private readonly connection: Connection) {}

  async onApplicationBootstrap(): Promise<void> {
    await this.refresh();
    this.schedule();
  }

  onModuleDestroy(): void {
    this.stopped = true;
    clearTimeout(this.timer);
    this.shutdown$.next();
  }

  async check(): Promise<HealthStatus> {
    if (this.connection.readyState !== CONNECTED_STATE) {
      this.lastError = new Error('connection not ready');
      return 'unavailable';
    }

    let timeout: NodeJS.Timeout | undefined;
    try {
      await Promise.race([
        this.connection.db.admin().ping(),
        new Promise<never>((_, reject) => {
          timeout = setTimeout(
            () => reject(new Error('ping timeout')),
            CHECK_TIMEOUT_MS
          );
        })
      ]);
      return 'available';
    } catch (error) {
      this.lastError = error;
      return 'unavailable';
    } finally {
      clearTimeout(timeout);
    }
  }

  getStreamStatus(): Observable<TStreamData> {
    const health$ = defer(() =>
      this.changes$.pipe(startWith(this.current))
    ).pipe(
      map((snapshot) => ({ type: 'health', retry: RETRY_MS, data: snapshot }))
    );

    const heartbeat$ = interval(HEARTBEAT_INTERVAL_MS).pipe(
      map(() => ({
        type: 'heartbeat',
        data: { timestamp: new Date().toISOString() }
      }))
    );

    return merge(health$, heartbeat$).pipe(takeUntil(this.shutdown$));
  }

  private async refresh(): Promise<void> {
    const status = await this.check();
    const changed = status !== this.current?.status;
    this.current = { status, timestamp: new Date().toISOString() };
    if (!changed) return;

    if (status === 'unavailable') {
      this.logger.warn(`MongoDB unavailable: ${String(this.lastError)}`);
    } else {
      this.logger.log('MongoDB available');
    }
    this.changes$.next(this.current);
  }

  private schedule(): void {
    this.timer = setTimeout(async () => {
      await this.refresh();
      if (!this.stopped) this.schedule();
    }, CHECK_INTERVAL_MS);
  }
}
