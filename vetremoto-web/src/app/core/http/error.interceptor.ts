import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { catchError, throwError } from 'rxjs';

/**
 * Tratamento global de erro por status — o que NÃO precisa de reação
 * específica de tela. `400`/`409` são sempre repassados ao componente (formulário
 * e fluxo de duplicata de pet, respectivamente, sabem ler o corpo do erro
 * melhor do que um snackbar genérico poderia). `401`/`429` já são tratados
 * pelo `RefreshInterceptor`/`RateLimitInterceptor` — ignorados aqui de propósito,
 * para não reagir duas vezes ao mesmo erro.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const snackBar = inject(MatSnackBar);

  return next(req).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse) {
        switch (error.status) {
          case 403:
            router.navigate(['/acesso-negado']);
            break;
          case 404:
            snackBar.open('Recurso não encontrado.', 'Fechar', { duration: 4000 });
            break;
          case 500:
            snackBar.open('Erro interno. Contate o suporte.', 'Fechar', { duration: 5000 });
            break;
          // 400, 401, 409, 429: propagados sem tratamento genérico — ver comentário acima.
        }
      }
      return throwError(() => error);
    }),
  );
};
