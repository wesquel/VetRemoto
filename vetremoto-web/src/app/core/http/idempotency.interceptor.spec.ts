import { HttpRequest, HttpResponse } from '@angular/common/http';
import { of } from 'rxjs';
import { idempotencyInterceptor } from './idempotency.interceptor';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

describe('idempotencyInterceptor', () => {
  function makeNext() {
    return vi.fn().mockReturnValue(of(new HttpResponse({ status: 200 })));
  }

  it.each([
    '/api/v1/pets',
    '/api/v1/medical-records/abc-123/prescriptions',
    '/api/v1/tenants/abc-123/contracts',
    '/api/v1/veterinarians',
    '/api/v1/appointments',
  ])('adds a valid Idempotency-Key header on POST %s (a protected path)', (url) => {
    const next = makeNext();
    const req = new HttpRequest('POST', url, {});

    idempotencyInterceptor(req, next);

    const forwardedReq = next.mock.calls[0][0] as HttpRequest<unknown>;
    expect(forwardedReq.headers.has('Idempotency-Key')).toBe(true);
    expect(forwardedReq.headers.get('Idempotency-Key')).toMatch(UUID_RE);
  });

  it('does not add the header on POST to a path that is not in PROTECTED_PATTERNS', () => {
    const next = makeNext();
    const req = new HttpRequest('POST', '/api/v1/auth/login', {});

    idempotencyInterceptor(req, next);

    const forwardedReq = next.mock.calls[0][0] as HttpRequest<unknown>;
    expect(forwardedReq.headers.has('Idempotency-Key')).toBe(false);
    expect(forwardedReq).toBe(req);
  });

  it('does not add the header on a GET to a protected-looking path (only POST matches)', () => {
    const next = makeNext();
    const req = new HttpRequest('GET', '/api/v1/pets');

    idempotencyInterceptor(req, next);

    const forwardedReq = next.mock.calls[0][0] as HttpRequest<unknown>;
    expect(forwardedReq.headers.has('Idempotency-Key')).toBe(false);
  });

  it('does not match a path that merely contains "pets" as a substring, not a suffix', () => {
    const next = makeNext();
    const req = new HttpRequest('POST', '/api/v1/pets/abc-123/vaccines', {});

    idempotencyInterceptor(req, next);

    const forwardedReq = next.mock.calls[0][0] as HttpRequest<unknown>;
    expect(forwardedReq.headers.has('Idempotency-Key')).toBe(false);
  });

  it('generates a different key for each call, even for the same URL', () => {
    const next = makeNext();
    idempotencyInterceptor(new HttpRequest('POST', '/api/v1/pets', {}), next);
    idempotencyInterceptor(new HttpRequest('POST', '/api/v1/pets', {}), next);

    const key1 = (next.mock.calls[0][0] as HttpRequest<unknown>).headers.get('Idempotency-Key');
    const key2 = (next.mock.calls[1][0] as HttpRequest<unknown>).headers.get('Idempotency-Key');
    expect(key1).not.toBe(key2);
  });
});
