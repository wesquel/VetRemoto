import { HttpRequest, HttpResponse } from '@angular/common/http';
import { of } from 'rxjs';
import { requestIdInterceptor } from './request-id.interceptor';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

describe('requestIdInterceptor', () => {
  function makeNext() {
    return vi.fn().mockReturnValue(of(new HttpResponse({ status: 200 })));
  }

  it('adds a valid X-Request-Id header to the request', () => {
    const next = makeNext();
    const req = new HttpRequest('GET', '/api/v1/pets');

    requestIdInterceptor(req, next);

    const forwardedReq = next.mock.calls[0][0] as HttpRequest<unknown>;
    expect(forwardedReq.headers.has('X-Request-Id')).toBe(true);
    expect(forwardedReq.headers.get('X-Request-Id')).toMatch(UUID_RE);
  });

  it('generates a different id on every request, even for identical requests', () => {
    const next = makeNext();
    requestIdInterceptor(new HttpRequest('GET', '/api/v1/pets'), next);
    requestIdInterceptor(new HttpRequest('GET', '/api/v1/pets'), next);

    const id1 = (next.mock.calls[0][0] as HttpRequest<unknown>).headers.get('X-Request-Id');
    const id2 = (next.mock.calls[1][0] as HttpRequest<unknown>).headers.get('X-Request-Id');
    expect(id1).not.toBe(id2);
  });

  it('preserves method, url and body while adding the header', () => {
    const next = makeNext();
    const body = { name: 'Rex' };
    const req = new HttpRequest('POST', '/api/v1/pets', body);

    requestIdInterceptor(req, next);

    const forwardedReq = next.mock.calls[0][0] as HttpRequest<unknown>;
    expect(forwardedReq.method).toBe('POST');
    expect(forwardedReq.url).toBe('/api/v1/pets');
    expect(forwardedReq.body).toEqual(body);
  });

  it('applies to every request, including auth/public paths', () => {
    const next = makeNext();
    const req = new HttpRequest('POST', '/api/v1/auth/login', {});

    requestIdInterceptor(req, next);

    const forwardedReq = next.mock.calls[0][0] as HttpRequest<unknown>;
    expect(forwardedReq.headers.has('X-Request-Id')).toBe(true);
  });
});
