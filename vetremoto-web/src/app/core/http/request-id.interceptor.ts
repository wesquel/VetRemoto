import { HttpInterceptorFn } from '@angular/common/http';

/**
 * Propaga `X-Request-Id` para correlacionar logs com o `RequestIdLoggingFilter`
 * do backend. O servidor gera um se o cliente não mandar nenhum, mas mandar
 * daqui ajuda a rastrear uma ação do usuário ponta a ponta nos logs.
 */
export const requestIdInterceptor: HttpInterceptorFn = (req, next) => {
  return next(
    req.clone({
      setHeaders: { 'X-Request-Id': crypto.randomUUID() },
    }),
  );
};
