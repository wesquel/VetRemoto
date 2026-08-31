import { HttpRequest, HttpResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { authInterceptor } from './auth.interceptor';
import { TokenService } from '../auth/token.service';

describe('authInterceptor', () => {
  function setup(accessToken: string | null) {
    TestBed.configureTestingModule({
      providers: [{ provide: TokenService, useValue: { getAccessToken: () => accessToken } }],
    });
    const next = vi.fn().mockReturnValue(of(new HttpResponse({ status: 200 })));
    return { next };
  }

  it('adds the Authorization header when there is a token and the path is not public', () => {
    const { next } = setup('my-access-token');
    const req = new HttpRequest('GET', '/api/v1/pets');

    TestBed.runInInjectionContext(() => authInterceptor(req, next));

    expect(next).toHaveBeenCalledTimes(1);
    const forwardedReq = next.mock.calls[0][0] as HttpRequest<unknown>;
    expect(forwardedReq.headers.get('Authorization')).toBe('Bearer my-access-token');
  });

  it('does not add an Authorization header when there is no access token', () => {
    const { next } = setup(null);
    const req = new HttpRequest('GET', '/api/v1/pets');

    TestBed.runInInjectionContext(() => authInterceptor(req, next));

    const forwardedReq = next.mock.calls[0][0] as HttpRequest<unknown>;
    expect(forwardedReq.headers.has('Authorization')).toBe(false);
    expect(forwardedReq).toBe(req);
  });

  it.each(['/auth/login', '/auth/refresh', '/auth/mfa/verify'])(
    'does not add an Authorization header for the public path %s, even with a token present',
    (path) => {
      const { next } = setup('my-access-token');
      const req = new HttpRequest('POST', `https://api.vetremoto.dev${path}`, {});

      TestBed.runInInjectionContext(() => authInterceptor(req, next));

      const forwardedReq = next.mock.calls[0][0] as HttpRequest<unknown>;
      expect(forwardedReq.headers.has('Authorization')).toBe(false);
    },
  );

  it('preserves the original request method, url and body when injecting the header', () => {
    const { next } = setup('tok');
    const body = { name: 'Rex' };
    const req = new HttpRequest('POST', '/api/v1/pets', body);

    TestBed.runInInjectionContext(() => authInterceptor(req, next));

    const forwardedReq = next.mock.calls[0][0] as HttpRequest<unknown>;
    expect(forwardedReq.method).toBe('POST');
    expect(forwardedReq.url).toBe('/api/v1/pets');
    expect(forwardedReq.body).toEqual(body);
  });
});
