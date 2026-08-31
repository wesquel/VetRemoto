import { HttpErrorResponse, HttpRequest, HttpResponse } from '@angular/common/http';
import { MatSnackBar } from '@angular/material/snack-bar';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { firstValueFrom, of, throwError } from 'rxjs';
import { errorInterceptor } from './error.interceptor';

describe('errorInterceptor', () => {
  function setup() {
    const navigate = vi.fn();
    const open = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        { provide: Router, useValue: { navigate } },
        { provide: MatSnackBar, useValue: { open } },
      ],
    });
    return { navigate, open };
  }

  const req = new HttpRequest('GET', '/api/v1/pets');

  it('navigates to /acesso-negado on a 403, and still rethrows the error', async () => {
    const { navigate, open } = setup();
    const error = new HttpErrorResponse({ status: 403 });
    const next = vi.fn().mockReturnValue(throwError(() => error));

    const result$ = TestBed.runInInjectionContext(() => errorInterceptor(req, next));

    await expect(firstValueFrom(result$)).rejects.toBe(error);
    expect(navigate).toHaveBeenCalledWith(['/acesso-negado']);
    expect(open).not.toHaveBeenCalled();
  });

  it('shows a snackbar on a 404, without navigating', async () => {
    const { navigate, open } = setup();
    const error = new HttpErrorResponse({ status: 404 });
    const next = vi.fn().mockReturnValue(throwError(() => error));

    const result$ = TestBed.runInInjectionContext(() => errorInterceptor(req, next));

    await expect(firstValueFrom(result$)).rejects.toBe(error);
    expect(open).toHaveBeenCalledWith('Recurso não encontrado.', 'Fechar', { duration: 4000 });
    expect(navigate).not.toHaveBeenCalled();
  });

  it('shows a snackbar on a 500', async () => {
    const { open } = setup();
    const error = new HttpErrorResponse({ status: 500 });
    const next = vi.fn().mockReturnValue(throwError(() => error));

    const result$ = TestBed.runInInjectionContext(() => errorInterceptor(req, next));

    await expect(firstValueFrom(result$)).rejects.toBe(error);
    expect(open).toHaveBeenCalledWith('Erro interno. Contate o suporte.', 'Fechar', { duration: 5000 });
  });

  it.each([400, 401, 409, 429])(
    'does not navigate or show a snackbar for a %d (handled elsewhere), but still rethrows',
    async (status) => {
      const { navigate, open } = setup();
      const error = new HttpErrorResponse({ status });
      const next = vi.fn().mockReturnValue(throwError(() => error));

      const result$ = TestBed.runInInjectionContext(() => errorInterceptor(req, next));

      await expect(firstValueFrom(result$)).rejects.toBe(error);
      expect(navigate).not.toHaveBeenCalled();
      expect(open).not.toHaveBeenCalled();
    },
  );

  it('rethrows non-HttpErrorResponse errors untouched, without navigating or snackbar', async () => {
    const { navigate, open } = setup();
    const error = new Error('boom');
    const next = vi.fn().mockReturnValue(throwError(() => error));

    const result$ = TestBed.runInInjectionContext(() => errorInterceptor(req, next));

    await expect(firstValueFrom(result$)).rejects.toBe(error);
    expect(navigate).not.toHaveBeenCalled();
    expect(open).not.toHaveBeenCalled();
  });

  it('passes through a successful response unchanged', async () => {
    setup();
    const response = new HttpResponse({ status: 200 });
    const next = vi.fn().mockReturnValue(of(response));

    const result$ = TestBed.runInInjectionContext(() => errorInterceptor(req, next));

    await expect(firstValueFrom(result$)).resolves.toBe(response);
  });
});
