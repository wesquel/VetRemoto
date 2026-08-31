import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { Router } from '@angular/router';
import { authGuard } from './auth.guard';
import { TokenService } from '../auth/token.service';

describe('authGuard', () => {
  const route = {} as ActivatedRouteSnapshot;
  const state = {} as RouterStateSnapshot;

  function setup(tokenService: Partial<TokenService>) {
    const createUrlTree = vi.fn().mockReturnValue('URL_TREE' as never);
    TestBed.configureTestingModule({
      providers: [
        { provide: TokenService, useValue: tokenService },
        { provide: Router, useValue: { createUrlTree } },
      ],
    });
    return { createUrlTree };
  }

  it('allows navigation when there is a valid, non-expired token', () => {
    setup({ getAccessToken: () => 'valid-token', isTokenExpired: () => false });

    const result = TestBed.runInInjectionContext(() => authGuard(route, state));

    expect(result).toBe(true);
  });

  it('redirects to /auth/login when there is no access token', () => {
    const { createUrlTree } = setup({ getAccessToken: () => null, isTokenExpired: () => true });

    const result = TestBed.runInInjectionContext(() => authGuard(route, state));

    expect(createUrlTree).toHaveBeenCalledWith(['/auth/login']);
    expect(result).toBe('URL_TREE');
  });

  it('redirects to /auth/login when the token is expired, even if present', () => {
    const { createUrlTree } = setup({
      getAccessToken: () => 'expired-token',
      isTokenExpired: () => true,
    });

    const result = TestBed.runInInjectionContext(() => authGuard(route, state));

    expect(createUrlTree).toHaveBeenCalledWith(['/auth/login']);
    expect(result).toBe('URL_TREE');
  });
});
