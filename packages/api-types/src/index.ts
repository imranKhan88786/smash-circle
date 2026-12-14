export type HealthResponse = {
  status: 'ok';
  service: string;
  version: string;
  timestamp: string;
};

export type ServerStatus = 'ok' | 'degraded' | 'down';
