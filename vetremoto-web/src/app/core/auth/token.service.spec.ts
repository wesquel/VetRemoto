import { TokenService } from './token.service';
import { JwtPayload } from '../../shared/models/auth.model';

function makeToken(payload: Partial<JwtPayload>): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = btoa(JSON.stringify(payload));
  return `${header}.${body}.fake-signature`;
}

describe('TokenService', () => {
  let service: TokenService;

  beforeEach(() => {
    service = new TokenService();
    sessionStorage.clear();
  });

  afterEach(() => {
    sessionStorage.clear();
  });

  describe('storage', () => {
    it('returns null for both tokens when nothing has been saved', () => {
      expect(service.getAccessToken()).toBeNull();
      expect(service.getRefreshToken()).toBeNull();
    });

    it('saveTokens persists both tokens, retrievable via the getters', () => {
      service.saveTokens('access-123', 'refresh-456');

      expect(service.getAccessToken()).toBe('access-123');
      expect(service.getRefreshToken()).toBe('refresh-456');
    });

    it('saveTokens persists to sessionStorage under the vetremoto namespace', () => {
      service.saveTokens('access-123', 'refresh-456');

      expect(sessionStorage.getItem('vetremoto.access_token')).toBe('access-123');
      expect(sessionStorage.getItem('vetremoto.refresh_token')).toBe('refresh-456');
    });

    it('clearTokens removes both tokens', () => {
      service.saveTokens('access-123', 'refresh-456');

      service.clearTokens();

      expect(service.getAccessToken()).toBeNull();
      expect(service.getRefreshToken()).toBeNull();
    });
  });

  describe('getDecodedToken', () => {
    it('returns null when there is no stored token', () => {
      expect(service.getDecodedToken()).toBeNull();
    });

    it('returns null for a malformed token instead of throwing', () => {
      service.saveTokens('not-a-valid-jwt', 'refresh');

      expect(service.getDecodedToken()).toBeNull();
    });

    it('decodes a well-formed token payload', () => {
      const token = makeToken({ sub: 'user-1', roles: ['citizen'], exp: 9999999999, iat: 1, iss: 'vetremoto' });
      service.saveTokens(token, 'refresh');

      expect(service.getDecodedToken()).toEqual({
        sub: 'user-1',
        roles: ['citizen'],
        exp: 9999999999,
        iat: 1,
        iss: 'vetremoto',
      });
    });
  });

  describe('claim accessors', () => {
    it('getUserId returns the sub claim', () => {
      service.saveTokens(makeToken({ sub: 'user-42', exp: 9999999999 }), 'refresh');
      expect(service.getUserId()).toBe('user-42');
    });

    it('getUserId returns null when there is no token', () => {
      expect(service.getUserId()).toBeNull();
    });

    it('getTenantId returns the tenant_id claim when present', () => {
      service.saveTokens(makeToken({ sub: 'u1', tenant_id: 'tenant-9', exp: 9999999999 }), 'refresh');
      expect(service.getTenantId()).toBe('tenant-9');
    });

    it('getTenantId returns null for a global-scope user (no tenant_id claim)', () => {
      service.saveTokens(makeToken({ sub: 'u1', exp: 9999999999 }), 'refresh');
      expect(service.getTenantId()).toBeNull();
    });

    it('getRoles returns the roles claim', () => {
      service.saveTokens(
        makeToken({ sub: 'u1', roles: ['platform_admin', 'support'], exp: 9999999999 }),
        'refresh',
      );
      expect(service.getRoles()).toEqual(['platform_admin', 'support']);
    });

    it('getRoles returns an empty array when there is no token', () => {
      expect(service.getRoles()).toEqual([]);
    });

    it('isGlobalScope reflects the is_global_scope claim', () => {
      service.saveTokens(makeToken({ sub: 'u1', is_global_scope: true, exp: 9999999999 }), 'refresh');
      expect(service.isGlobalScope()).toBe(true);
    });

    it('isGlobalScope defaults to false when the claim is absent', () => {
      service.saveTokens(makeToken({ sub: 'u1', exp: 9999999999 }), 'refresh');
      expect(service.isGlobalScope()).toBe(false);
    });
  });

  describe('isTokenExpired', () => {
    it('is true when there is no token at all', () => {
      expect(service.isTokenExpired()).toBe(true);
    });

    it('is true when exp is in the past', () => {
      const pastSeconds = Math.floor(Date.now() / 1000) - 3600;
      service.saveTokens(makeToken({ sub: 'u1', exp: pastSeconds }), 'refresh');

      expect(service.isTokenExpired()).toBe(true);
    });

    it('is false when exp is in the future', () => {
      const futureSeconds = Math.floor(Date.now() / 1000) + 3600;
      service.saveTokens(makeToken({ sub: 'u1', exp: futureSeconds }), 'refresh');

      expect(service.isTokenExpired()).toBe(false);
    });
  });
});
