interface RuntimeConfig {
  NODE_ENV: 'development' | 'production' | 'test';
  AURAFLUX_AUTH_URL: string;
  AURAFLUX_CHESS_URL: string;
  AURAFLUX_CHESS_WS_URL: string;
  AURAFLUX_CHESS_CLIENT_ID: string;
  DEBOUNCE_TIME: number;
  WS_MAX_RECONNECT_ATTEMPTS: number;
  WS_INITIAL_BACKOFF_TIME_MS: number;
  WS_MAX_BACKOFF_TIME_MS: number;
}


const config: RuntimeConfig = {
  NODE_ENV: import.meta.env.VITE_NODE_ENV as RuntimeConfig['NODE_ENV'],
  AURAFLUX_AUTH_URL: import.meta.env.VITE_AURAFLUX_AUTH_URL as string,
  AURAFLUX_CHESS_URL: import.meta.env.VITE_AURAFLUX_CHESS_URL as string,
  AURAFLUX_CHESS_WS_URL: import.meta.env.VITE_AURAFLUX_CHESS_WS_URL as string,
  AURAFLUX_CHESS_CLIENT_ID: import.meta.env.VITE_AURAFLUX_CHESS_CLIENT_ID as string,
  DEBOUNCE_TIME: import.meta.env.VITE_DEBOUNCE_TIME as number,
  WS_MAX_RECONNECT_ATTEMPTS: import.meta.env.VITE_WS_MAX_RECONNECT_ATTEMPTS as number,
  WS_INITIAL_BACKOFF_TIME_MS: import.meta.env.VITE_WS_INITIAL_BACKOFF_TIME_MS as number,
  WS_MAX_BACKOFF_TIME_MS: import.meta.env.VITE_WS_MAX_BACKOFF_TIME_MS as number,
};

const requiredKeys = [
  'VITE_AURAFLUX_AUTH_URL',
  'VITE_AURAFLUX_CHESS_URL',
  'VITE_AURAFLUX_CHESS_WS_URL',
  'VITE_AURAFLUX_CHESS_CLIENT_ID',
] as const;

const missingKeys = requiredKeys.filter((key) => !import.meta.env[key]);
if (missingKeys.length > 0) {
  throw new Error(`Missing required environment variables: ${missingKeys.join(', ')}`);
}

export default config;