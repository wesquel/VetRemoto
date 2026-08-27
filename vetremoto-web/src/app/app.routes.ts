import { Routes } from '@angular/router';
import { AuthLayout } from './layouts/auth-layout/auth-layout';
import { AppLayout } from './layouts/app-layout/app-layout';
import { PageNotFound } from './shared/components/page-not-found/page-not-found';
import { AccessDenied } from './shared/components/access-denied/access-denied';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';
import { unauthenticatedGuard } from './core/guards/unauthenticated.guard';

/**
 * Roteamento raiz — cada perfil carrega seu módulo de feature sob demanda
 * (lazy loading). `authGuard` protege todo mundo menos `/auth`; `roleGuard`
 * lê `data.requiredRoles` da própria rota do perfil (`canActivate`, não
 * `canActivateChild` — rotas filhas lazy-loaded não herdam `data` do pai por
 * padrão no Angular Router). `unauthenticatedGuard` impede um usuário já
 * logado de ver a tela de login de novo.
 */
export const routes: Routes = [
  {
    path: 'auth',
    component: AuthLayout,
    canActivate: [unauthenticatedGuard],
    loadChildren: () => import('./features/auth/auth.routes').then((m) => m.AUTH_ROUTES),
  },
  {
    path: 'cidadao',
    component: AppLayout,
    canActivate: [authGuard, roleGuard],
    data: { requiredRoles: ['citizen'] },
    loadChildren: () => import('./features/citizen/citizen.routes').then((m) => m.CITIZEN_ROUTES),
  },
  {
    path: 'veterinario',
    component: AppLayout,
    canActivate: [authGuard, roleGuard],
    data: { requiredRoles: ['veterinarian'] },
    loadChildren: () =>
      import('./features/veterinarian/veterinarian.routes').then((m) => m.VETERINARIAN_ROUTES),
  },
  {
    path: 'admin',
    component: AppLayout,
    canActivate: [authGuard, roleGuard],
    data: { requiredRoles: ['municipal_admin', 'municipal_manager'] },
    loadChildren: () =>
      import('./features/admin-municipal/admin-municipal.routes').then(
        (m) => m.ADMIN_MUNICIPAL_ROUTES,
      ),
  },
  {
    path: 'plataforma',
    component: AppLayout,
    canActivate: [authGuard, roleGuard],
    data: { requiredRoles: ['platform_admin', 'support', 'auditor'] },
    loadChildren: () =>
      import('./features/admin-platform/admin-platform.routes').then(
        (m) => m.ADMIN_PLATFORM_ROUTES,
      ),
  },
  { path: 'acesso-negado', component: AccessDenied },
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./features/landing/landing').then((m) => m.Landing),
  },
  {
    // Variação de teste da landing, focada no tutor do pet — ver comentário
    // no componente `LandingPage2`. Rota digitada como "/lading_page_2" no
    // pedido original; usando a grafia correta em kebab-case pra seguir o
    // padrão das demais rotas da aplicação.
    path: 'landing-page-2',
    pathMatch: 'full',
    loadComponent: () =>
      import('./features/landing-page-2/landing-page-2').then((m) => m.LandingPage2),
  },
  { path: '**', component: PageNotFound },
];
