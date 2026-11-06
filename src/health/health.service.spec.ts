import { getConnectionToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { HealthService } from './health.service';
import { TStreamData } from './health.types';

describe('HealthService', () => {
  let service: HealthService;
  const ping = jest.fn();
  const connection = {
    readyState: 1,
    db: { admin: () => ({ ping }) }
  };

  beforeEach(async () => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    connection.readyState = 1;
    ping.mockResolvedValue({ ok: 1 });

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        HealthService,
        { provide: getConnectionToken(), useValue: connection }
      ]
    }).compile();

    service = module.get<HealthService>(HealthService);
  });

  afterEach(() => {
    service.onModuleDestroy();
    jest.useRealTimers();
  });

  describe('check', () => {
    it('returns available when ping succeeds', async () => {
      await expect(service.check()).resolves.toBe('available');
    });

    it('returns unavailable when ping rejects', async () => {
      ping.mockRejectedValue(new Error('down'));
      await expect(service.check()).resolves.toBe('unavailable');
    });

    it('returns unavailable after 3 s when ping hangs', async () => {
      ping.mockReturnValue(new Promise(() => undefined));
      const result = service.check();
      await jest.advanceTimersByTimeAsync(3_000);
      await expect(result).resolves.toBe('unavailable');
    });

    it('returns unavailable without pinging when not connected', async () => {
      connection.readyState = 0;
      await expect(service.check()).resolves.toBe('unavailable');
      expect(ping).not.toHaveBeenCalled();
    });
  });

  describe('stream', () => {
    it('emits the current health first and pings once for many subscribers', async () => {
      await service.onApplicationBootstrap();
      const first: TStreamData[][] = [[], [], []];
      const subs = first.map((events) =>
        service.getStreamStatus().subscribe((event) => events.push(event))
      );

      first.forEach((events) => {
        expect(events).toHaveLength(1);
        expect(events[0]).toMatchObject({
          type: 'health',
          retry: 3000,
          data: { status: 'available' }
        });
      });

      await jest.advanceTimersByTimeAsync(5_000);
      expect(ping).toHaveBeenCalledTimes(2);
      subs.forEach((sub) => sub.unsubscribe());
    });

    it('emits health only when the status changes', async () => {
      await service.onApplicationBootstrap();
      const events: TStreamData[] = [];
      const sub = service
        .getStreamStatus()
        .subscribe((event) => events.push(event));

      await jest.advanceTimersByTimeAsync(5_000);
      expect(events.filter((e) => e.type === 'health')).toHaveLength(1);

      ping.mockRejectedValue(new Error('down'));
      await jest.advanceTimersByTimeAsync(5_000);
      const health = events.filter((e) => e.type === 'health');
      expect(health).toHaveLength(2);
      expect(health[1].data).toMatchObject({ status: 'unavailable' });
      sub.unsubscribe();
    });

    it('emits a heartbeat with only a timestamp every 15 s', async () => {
      await service.onApplicationBootstrap();
      const events: TStreamData[] = [];
      const sub = service
        .getStreamStatus()
        .subscribe((event) => events.push(event));

      await jest.advanceTimersByTimeAsync(15_000);
      const heartbeat = events.find((e) => e.type === 'heartbeat');
      expect(heartbeat).toBeDefined();
      expect(Object.keys(heartbeat!.data)).toEqual(['timestamp']);
      sub.unsubscribe();
    });

    it('completes open streams and stops checking on destroy', async () => {
      await service.onApplicationBootstrap();
      let completed = false;
      service
        .getStreamStatus()
        .subscribe({ complete: () => (completed = true) });

      service.onModuleDestroy();
      expect(completed).toBe(true);

      ping.mockClear();
      await jest.advanceTimersByTimeAsync(10_000);
      expect(ping).not.toHaveBeenCalled();
    });
  });
});
