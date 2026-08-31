import { HttpErrorResponse, HttpHeaders, HttpRequest, HttpResponse } from '@angular/common/http';
import { MatSnackBar } from '@angular/material/snack-bar';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom, of, throwError } from 'rxjs';
import { rateLimitInterceptor } from './rate-limit.interceptor';

describe('rateLimitInterceptor', () => {
  function setup() {
    const open = vi.fn();
    TestBed.configureTestingModule({
      providers: [{ provide: MatSnackBar, useValue: { open } }],
    });
    return { open };
  }

  const req = new HttpRequest('GET', '/api/v1/pets');

  it('shows a snackbar with the real Retry-After wait time on a 429', async () => {
    const { open } = setup();
    const error = new HttpErrorResponse({
      status: 429,
      headers: new HttpHeaders({ 'Retry-After': '45' }),
    });
    const next = vi.fn().mockReturnValue(throwError(() => error));

    const result$ = TestBed.runInInjectionContext(() => rateLimitInterceptor(req, next));

    await expect(firstValueFrom(result$)).rejects.toBe(error);
    expect(open).toHaveBeenCalledWith(
      'Muitas requisições. Aguarde 45s e tente novamente.',
      'Fechar',
      { duration: 5000 },
    );
  });

  it('defaults to a 60s wait when there is no Retry-After header', async () => {
    const { open } = setup();
    const error = new HttpErrorResponse({ status: 429 });
    const next = vi.fn().mockReturnValue(throwError(() => error));

    const result$ = TestBed.runInInjectionContext(() => rateLimitInterceptor(req, next));

    await expect(firstValueFrom(result$)).rejects.toBe(error);
    expect(open).toHaveBeenCalledWith(
      'Muitas requisições. Aguarde 60s e tente novamente.',
      'Fechar',
      { duration: 5000 },
    );
  });

  it('defaults to 60s when Retry-After is present but not a number', async () => {
    const { open } = setup();
    const error = new HttpErrorResponse({
      status: 429,
      headers: new HttpHeaders({ 'Retry-After': 'not-a-number' }),
    });
    const next = vi.fn().mockReturnValue(throwError(() => error));

    const result$ = TestBed.runInInjectionContext(() => rateLimitInterceptor(req, next));

    await expect(firstValueFrom(result$)).rejects.toBe(error);
    expect(open).toHaveBeenCalledWith(
      'Muitas requisições. Aguarde 60s e tente novamente.',
      'Fechar',
      { duration: 5000 },
    );
  });

  it('does not show a snackbar for non-429 errors, and rethrows them', async () => {
    const { open } = setup();
    const error = new HttpErrorResponse({ status: 500 });
    const next = vi.fn().mockReturnValue(throwError(() => error));

    const result$ = TestBed.runInInjectionContext(() => rateLimitInterceptor(req, next));

    await expect(firstValueFrom(result$)).rejects.toBe(error);
    expect(open).not.toHaveBeenCalled();
  });

  it('passes through a successful response unchanged', async () => {
    setup();
    const response = new HttpResponse({ status: 200 });
    const next = vi.fn().mockReturnValue(of(response));

    const result$ = TestBed.runInInjectionContext(() => rateLimitInterceptor(req, next));

    await expect(firstValueFrom(result$)).resolves.toBe(response);
  });
});
