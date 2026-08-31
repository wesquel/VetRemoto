import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot } from '@angular/router';
import { unauthenticatedGuard } from './unauthenticated.guard';
import { TokenService } from '../auth/token.service';
import { UserRole } from '../../shared/models/auth.model';

describe('unauthenticatedGuard', () => {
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

  it('allows navigation to /auth when there is no access token', () => {
    setup({ getAccessToken: () => null, isTokenExpired: () => true, getRoles: () => [] });

    const result = TestBed.runInInjectionContext(() => unauthenticatedGuard(route, state));

    expect(result).toBe(true);
  });

  it('allows navigation to /auth when the stored token is expired', () => {
    setup({ getAccessToken: () => 'expired', isTokenExpired: () => true, getRoles: () => [] });

    const result = TestBed.runInInjectionContext(() => unauthenticatedGuard(route, state));

    expect(result).toBe(true);
  });

  it('redirects a citizen away from /auth to their role home route', () => {
    const { createUrlTree } = setup({
      getAccessToken: () => 'valid',
      isTokenExpired: () => false,
      getRoles: () => ['citizen'] as UserRole[],
    });

    const result = TestBed.runInInjectionContext(() => unauthenticatedGuard(route, state));

    expect(createUrlTree).toHaveBeenCalledWith(['/cidadao/dashboard']);
    expect(result).toBe('URL_TREE');
  });

  it('redirects a platform_admin away from /auth to the platform dashboard', () => {
    const { createUrlTree } = setup({
      getAccessToken: () => 'valid',
      isTokenExpired: () => false,
      getRoles: () => ['platform_admin'] as UserRole[],
    });

    TestBed.runInInjectionContext(() => unauthenticatedGuard(route, state));

    expect(createUrlTree).toHaveBeenCalledWith(['/plataforma/dashboard']);
  });

  it('redirects to /acesso-negado for a role with no known home route', () => {
    const { createUrlTree } = setup({
      getAccessToken: () => 'valid',
      isTokenExpired: () => false,
      getRoles: () => ['coordinator'] as UserRole[],
    });

    TestBed.runInInjectionContext(() => unauthenticatedGuard(route, state));

    expect(createUrlTree).toHaveBeenCalledWith(['/acesso-negado']);
  });
});
