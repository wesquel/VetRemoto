import { HttpInterceptorFn } from '@angular/common/http';

/**
 * Espelha `IdempotencyFilter.PROTECTED_PATTERNS` do backend — só estas rotas
 * exigem (e usam) o header. Mandar em qualquer outro POST não tem efeito
 * nenhum no backend, então nem geramos o header à toa.
 */
const PROTECTED_PATTERNS: RegExp[] = [
  /\/pets$/,
  /\/medical-records\/[^/]+\/prescriptions$/,
  /\/tenants\/[^/]+\/contracts$/,
  /\/veterinarians$/,
  /\/appointments$/,
];

export const idempotencyInterceptor: HttpInterceptorFn = (req, next) => {
  if (req.method !== 'POST' || !PROTECTED_PATTERNS.some((pattern) => pattern.test(req.url))) {
    return next(req);
  }

  return next(
    req.clone({
      setHeaders: { 'Idempotency-Key': crypto.randomUUID() },
    }),
  );
};
