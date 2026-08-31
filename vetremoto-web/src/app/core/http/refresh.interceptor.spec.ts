import { HttpErrorResponse, HttpRequest, HttpResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { Subject, firstValueFrom, of, throwError } from 'rxjs';
import { refreshInterceptor } from './refresh.interceptor';
import { AuthService } from '../auth/auth.service';
import { LoginResponse } from '../../shared/models/auth.model';

describe('refreshInterceptor', () => {
  function setup() {
    const refresh = vi.fn();
    const clearLocalSession = vi.fn();
    const navigate = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: { refresh, clearLocalSession } },
        { provide: Router, useValue: { navigate } },
      ],
    });
    return { refresh, clearLocalSession, navigate };
  }

  function unauthorized(url = '/api/v1/pets'): HttpErrorResponse {
    return new HttpErrorResponse({ status: 401, url, statusText: 'Unauthorized' });
  }

  const ok = new HttpResponse({ status: 200 });

  it('passes through non-401 errors untouched, without ever calling refresh()', async () => {
    const { refresh } = setup();
    const error = new HttpErrorResponse({ status: 500 });
    const next = vi.fn().mockReturnValue(throwError(() => error));
    const req = new HttpRequest('GET', '/api/v1/pets');

    const result$ = TestBed.runInInjectionContext(() => refreshInterceptor(req, next));

    await expect(firstValueFrom(result$)).rejects.toBe(error);
    expect(refresh).not.toHaveBeenCalled();
  });

  it('passes through a successful response untouched', async () => {
    setup();
    const next = vi.fn().mockReturnValue(of(ok));
    const req = new HttpRequest('GET', '/api/v1/pets');

    const result$ = TestBed.runInInjectionContext(() => refreshInterceptor(req, next));

    await expect(firstValueFrom(result$)).resolves.toBe(ok);
  });

  it('does not try to refresh a 401 coming from the refresh call itself (no infinite loop)', async () => {
    const { refresh, clearLocalSession, navigate } = setup();
    const error = unauthorized('/api/v1/auth/refresh');
    const next = vi.fn().mockReturnValue(throwError(() => error));
    const req = new HttpRequest('POST', '/api/v1/auth/refresh', {});

    const result$ = TestBed.runInInjectionContext(() => refreshInterceptor(req, next));

    await expect(firstValueFrom(result$)).rejects.toBe(error);
    expect(refresh).not.toHaveBeenCalled();
    expect(clearLocalSession).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });

  it('happy path: on a 401 it refreshes the token and retries the original request with it', async () => {
    const { refresh } = setup();
    const loginResponse: LoginResponse = { access_token: 'new-access-token' };
    refresh.mockReturnValue(of(loginResponse));

    const req = new HttpRequest('GET', '/api/v1/pets');
    const next = vi
      .fn()
      .mockReturnValueOnce(throwError(() => unauthorized()))
      .mockReturnValueOnce(of(ok));

    const result$ = TestBed.runInInjectionContext(() => refreshInterceptor(req, next));

    await expect(firstValueFrom(result$)).resolves.toBe(ok);
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(next).toHaveBeenCalledTimes(2);

    const retriedReq = next.mock.calls[1][0] as HttpRequest<unknown>;
    expect(retriedReq.headers.get('Authorization')).toBe('Bearer new-access-token');
    // Original request identity (method/url) is preserved on retry.
    expect(retriedReq.method).toBe('GET');
    expect(retriedReq.url).toBe('/api/v1/pets');
  });

  it('failure path: when the refresh call itself fails, it clears the session and redirects to login', async () => {
    const { refresh, clearLocalSession, navigate } = setup();
    const refreshError = new HttpErrorResponse({ status: 401, url: '/api/v1/auth/refresh' });
    refresh.mockReturnValue(throwError(() => refreshError));

    const req = new HttpRequest('GET', '/api/v1/pets');
    const next = vi.fn().mockReturnValue(throwError(() => unauthorized()));

    const result$ = TestBed.runInInjectionContext(() => refreshInterceptor(req, next));

    await expect(firstValueFrom(result$)).rejects.toBe(refreshError);
    expect(clearLocalSession).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledWith(['/auth/login']);
    // Only the original failing call — no retry was attempted since refresh failed.
    expect(next).toHaveBeenCalledTimes(1);
  });

  it('dedupes concurrent refreshes: N simultaneous 401s trigger exactly one refresh() call, and all are retried', async () => {
    const { refresh } = setup();
    const refreshSubject = new Subject<LoginResponse>();
    refresh.mockReturnValue(refreshSubject.asObservable());

    const req1 = new HttpRequest('GET', '/api/v1/pets');
    const req2 = new HttpRequest('GET', '/api/v1/appointments');
    const next1 = vi
      .fn()
      .mockReturnValueOnce(throwError(() => unauthorized('/api/v1/pets')))
      .mockReturnValueOnce(of(ok));
    const next2 = vi
      .fn()
      .mockReturnValueOnce(throwError(() => unauthorized('/api/v1/appointments')))
      .mockReturnValueOnce(of(ok));

    const result1$ = TestBed.runInInjectionContext(() => refreshInterceptor(req1, next1));
    const result2$ = TestBed.runInInjectionContext(() => refreshInterceptor(req2, next2));

    const received: unknown[] = [];
    const errors: unknown[] = [];
    result1$.subscribe({ next: (v) => received.push(v), error: (e) => errors.push(e) });
    result2$.subscribe({ next: (v) => received.push(v), error: (e) => errors.push(e) });

    // Both requests hit 401 and are now waiting on the single in-flight refresh.
    expect(refresh).toHaveBeenCalledTimes(1);

    refreshSubject.next({ access_token: 'shared-new-token' });
    refreshSubject.complete();

    expect(errors).toEqual([]);
    expect(received).toEqual([ok, ok]);
    expect(next1).toHaveBeenCalledTimes(2);
    expect(next2).toHaveBeenCalledTimes(2);

    const retried1 = next1.mock.calls[1][0] as HttpRequest<unknown>;
    const retried2 = next2.mock.calls[1][0] as HttpRequest<unknown>;
    expect(retried1.headers.get('Authorization')).toBe('Bearer shared-new-token');
    expect(retried2.headers.get('Authorization')).toBe('Bearer shared-new-token');
  });
});
