import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot } from '@angular/router';
import { roleGuard } from './role.guard';
import { TokenService } from '../auth/token.service';
import { UserRole } from '../../shared/models/auth.model';

describe('roleGuard', () => {
  const state = {} as RouterStateSnapshot;

  function setup(userRoles: UserRole[]) {
    const createUrlTree = vi.fn().mockReturnValue('URL_TREE' as never);
    TestBed.configureTestingModule({
      providers: [
        { provide: TokenService, useValue: { getRoles: () => userRoles } },
        { provide: Router, useValue: { createUrlTree } },
      ],
    });
    return { createUrlTree };
  }

  function routeWithRoles(requiredRoles?: UserRole[]): ActivatedRouteSnapshot {
    return { data: { requiredRoles } } as unknown as ActivatedRouteSnapshot;
  }

  it('allows navigation when the route has no requiredRoles data', () => {
    setup(['citizen']);

    const result = TestBed.runInInjectionContext(() => roleGuard(routeWithRoles(undefined), state));

    expect(result).toBe(true);
  });

  it('allows navigation when requiredRoles is an empty array', () => {
    setup(['citizen']);

    const result = TestBed.runInInjectionContext(() => roleGuard(routeWithRoles([]), state));

    expect(result).toBe(true);
  });

  it('allows navigation when the user has at least one of the required roles', () => {
    setup(['veterinarian', 'citizen']);

    const result = TestBed.runInInjectionContext(() =>
      roleGuard(routeWithRoles(['municipal_admin', 'citizen']), state),
    );

    expect(result).toBe(true);
  });

  it('redirects to /acesso-negado when the user has none of the required roles', () => {
    const { createUrlTree } = setup(['citizen']);

    const result = TestBed.runInInjectionContext(() =>
      roleGuard(routeWithRoles(['platform_admin']), state),
    );

    expect(createUrlTree).toHaveBeenCalledWith(['/acesso-negado']);
    expect(result).toBe('URL_TREE');
  });

  it('redirects to /acesso-negado when the user has no roles at all', () => {
    const { createUrlTree } = setup([]);

    const result = TestBed.runInInjectionContext(() =>
      roleGuard(routeWithRoles(['citizen']), state),
    );

    expect(createUrlTree).toHaveBeenCalledWith(['/acesso-negado']);
    expect(result).toBe('URL_TREE');
  });
});
