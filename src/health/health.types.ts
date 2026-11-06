export type HealthStatus = 'available' | 'unavailable';

export type HealthSnapshot = {
  status: HealthStatus;
  timestamp: string;
};

export type TStreamData = {
  type: string;
  data: object;
  retry?: number;
};
