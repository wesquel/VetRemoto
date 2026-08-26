import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { catchError, throwError } from 'rxjs';

/**
 * Trata `429 Too Many Requests` (`RateLimitFilter` do backend, 100 req/60s por
 * IP e por ator). Só avisa o usuário via snackbar com o tempo de espera real
 * (`Retry-After`) — nunca reenfileira a requisição automaticamente.
 */
export const rateLimitInterceptor: HttpInterceptorFn = (req, next) => {
  const snackBar = inject(MatSnackBar);

  return next(req).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && error.status === 429) {
        const retryAfterSeconds = Number(error.headers.get('Retry-After')) || 60;
        snackBar.open(
          `Muitas requisições. Aguarde ${retryAfterSeconds}s e tente novamente.`,
          'Fechar',
          { duration: 5000 },
        );
      }
      return throwError(() => error);
    }),
  );
};
