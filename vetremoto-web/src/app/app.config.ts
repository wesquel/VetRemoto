import { ApplicationConfig, provideBrowserGlobalErrorListeners, provideZoneChangeDetection } from '@angular/core';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { requestIdInterceptor } from './core/http/request-id.interceptor';
import { authInterceptor } from './core/http/auth.interceptor';
import { idempotencyInterceptor } from './core/http/idempotency.interceptor';
import { errorInterceptor } from './core/http/error.interceptor';
import { rateLimitInterceptor } from './core/http/rate-limit.interceptor';
import { refreshInterceptor } from './core/http/refresh.interceptor';

/**
 * Ordem dos interceptors: os 3 primeiros só preparam a requisição (headers) e
 * não importam entre si na fase de resposta. `error`/`rateLimit` precisam
 * envolver `refresh` (ficar antes dele no array) para enxergar erros que
 * escapam até de um retry disparado pelo próprio refresh — mas `refresh`
 * precisa vir depois de `idempotency`/`auth` para que seu retry (que clona a
 * requisição original já com os headers deles) preserve o `Idempotency-Key`
 * e reaproveite o mesmo objeto de requisição.
 */
export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    provideAnimationsAsync(),
    provideHttpClient(
      withInterceptors([
        requestIdInterceptor,
        authInterceptor,
        idempotencyInterceptor,
        errorInterceptor,
        rateLimitInterceptor,
        refreshInterceptor,
      ]),
    ),
  ]
};
