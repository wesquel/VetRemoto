import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthService } from './auth.service';
import { TokenService } from './token.service';
import { AuthStore } from '../store/auth.store';
import { ApiResponse } from '../../shared/models/api-response.model';
import { LoginResponse, UserProfileDto } from '../../shared/models/auth.model';

function envelope<T>(data: T): ApiResponse<T> {
  return { success: true, data, timestamp: '2026-01-01T00:00:00Z' };
}

/** The testing backend resolves relative URLs to an absolute origin, so match by suffix. */
function byUrl(urlEndingWith: string) {
  return (req: { url: string }) => req.url.endsWith(urlEndingWith);
}

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;
  let tokenService: TokenService;
  let authStore: InstanceType<typeof AuthStore>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
    tokenService = TestBed.inject(TokenService);
    authStore = TestBed.inject(AuthStore);
    sessionStorage.clear();
  });

  afterEach(() => {
    httpMock.verify();
    sessionStorage.clear();
  });

  describe('login', () => {
    it('POSTs credentials, persists tokens on success, and clears isLoading', () => {
      service.login({ email: 'a@b.com', password: 'secret' }).subscribe();

      expect(authStore.isLoading()).toBe(true);

      const req = httpMock.expectOne(byUrl('/api/v1/auth/login'));
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({ email: 'a@b.com', password: 'secret' });

      const loginResponse: LoginResponse = { access_token: 'acc', refresh_token: 'ref' };
      req.flush(envelope(loginResponse));

      expect(tokenService.getAccessToken()).toBe('acc');
      expect(tokenService.getRefreshToken()).toBe('ref');
      expect(authStore.isLoading()).toBe(false);
    });

    it('does not persist tokens when the response only carries an MFA challenge', () => {
      service.login({ email: 'a@b.com', password: 'secret' }).subscribe();

      const req = httpMock.expectOne(byUrl('/api/v1/auth/login'));
      const mfaResponse: LoginResponse = { mfa_required: true, mfa_challenge_id: 'chal-1' };
      req.flush(envelope(mfaResponse));

      expect(tokenService.getAccessToken()).toBeNull();
      expect(authStore.isLoading()).toBe(false);
    });
  });

  describe('verifyMfa', () => {
    it('POSTs the challenge/code and persists tokens on success', () => {
      service.verifyMfa({ mfa_challenge_id: 'chal-1', otp_code: '123456' }).subscribe();

      const req = httpMock.expectOne(byUrl('/api/v1/auth/mfa/verify'));
      expect(req.request.method).toBe('POST');
      req.flush(envelope<LoginResponse>({ access_token: 'acc2', refresh_token: 'ref2' }));

      expect(tokenService.getAccessToken()).toBe('acc2');
      expect(tokenService.getRefreshToken()).toBe('ref2');
    });
  });

  describe('refresh', () => {
    it('throws synchronously, without any HTTP call, when there is no stored refresh token', () => {
      expect(() => service.refresh()).toThrow();
      httpMock.expectNone(byUrl('/api/v1/auth/refresh'));
    });

    it('POSTs the stored refresh token and persists the rotated tokens', () => {
      tokenService.saveTokens('old-acc', 'old-ref');

      service.refresh().subscribe();

      const req = httpMock.expectOne(byUrl('/api/v1/auth/refresh'));
      expect(req.request.body).toEqual({ refresh_token: 'old-ref' });
      req.flush(envelope<LoginResponse>({ access_token: 'new-acc', refresh_token: 'new-ref' }));

      expect(tokenService.getAccessToken()).toBe('new-acc');
      expect(tokenService.getRefreshToken()).toBe('new-ref');
    });
  });

  describe('logout', () => {
    it('POSTs the refresh token when present, then clears the local session', () => {
      tokenService.saveTokens('acc', 'ref');
      authStore.setAuthenticatedUser({
        id: 'u1',
        full_name: 'A',
        email: 'a@b.com',
        roles: ['citizen'],
        mfa_enabled: false,
      });

      service.logout().subscribe();

      const req = httpMock.expectOne(byUrl('/api/v1/auth/logout'));
      expect(req.request.body).toEqual({ refresh_token: 'ref' });
      req.flush(envelope(undefined));

      expect(tokenService.getAccessToken()).toBeNull();
      expect(tokenService.getRefreshToken()).toBeNull();
      expect(authStore.isAuthenticated()).toBe(false);
    });

    it('makes no HTTP call when there is no refresh token, but still clears the local session', () => {
      authStore.setAuthenticatedUser({
        id: 'u1',
        full_name: 'A',
        email: 'a@b.com',
        roles: ['citizen'],
        mfa_enabled: false,
      });

      service.logout().subscribe();

      httpMock.expectNone(byUrl('/api/v1/auth/logout'));
      expect(authStore.isAuthenticated()).toBe(false);
    });

    it('still clears the local session even when the backend logout call fails', () => {
      tokenService.saveTokens('acc', 'ref');
      authStore.setAuthenticatedUser({
        id: 'u1',
        full_name: 'A',
        email: 'a@b.com',
        roles: ['citizen'],
        mfa_enabled: false,
      });

      service.logout().subscribe({ error: () => undefined });

      const req = httpMock.expectOne(byUrl('/api/v1/auth/logout'));
      req.flush('boom', { status: 500, statusText: 'Internal Server Error' });

      expect(tokenService.getAccessToken()).toBeNull();
      expect(authStore.isAuthenticated()).toBe(false);
    });
  });

  describe('logoutAll', () => {
    it('POSTs to /auth/logout-all with no body, and clears the local session on success', () => {
      tokenService.saveTokens('acc', 'ref');

      service.logoutAll().subscribe();

      const req = httpMock.expectOne(byUrl('/api/v1/auth/logout-all'));
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({});
      req.flush(envelope(undefined));

      expect(tokenService.getAccessToken()).toBeNull();
    });
  });

  describe('clearLocalSession', () => {
    it('clears stored tokens and resets the auth store, without any HTTP call', () => {
      tokenService.saveTokens('acc', 'ref');
      authStore.setAuthenticatedUser({
        id: 'u1',
        full_name: 'A',
        email: 'a@b.com',
        roles: ['citizen'],
        mfa_enabled: false,
      });

      service.clearLocalSession();

      expect(tokenService.getAccessToken()).toBeNull();
      expect(authStore.isAuthenticated()).toBe(false);
      httpMock.expectNone(() => true);
    });
  });

  describe('loadProfile', () => {
    it('GETs the current user and stores it as the authenticated user', () => {
      service.loadProfile().subscribe();

      const req = httpMock.expectOne(byUrl('/api/v1/auth/me'));
      expect(req.request.method).toBe('GET');
      const user: UserProfileDto = {
        id: 'u1',
        full_name: 'Fulano',
        email: 'fulano@example.com',
        roles: ['citizen'],
        mfa_enabled: false,
      };
      req.flush(envelope(user));

      expect(authStore.user()).toEqual(user);
      expect(authStore.isAuthenticated()).toBe(true);
    });
  });
});
