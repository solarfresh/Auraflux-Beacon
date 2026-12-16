/**
 * HOME is served by the chess frontend at the gateway root (`/`), while the
 * auth app lives under `/auth/` (see infrastructure/gateway/nginx.conf),
 * so going HOME is a full navigation out of this app's router.
 */
export function goHome(): void {
  window.location.assign('/');
}
