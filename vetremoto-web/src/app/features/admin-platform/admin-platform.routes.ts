import { Routes } from '@angular/router';
import { ComingSoon } from '../../shared/components/coming-soon/coming-soon';

/** Substituído pela Fase 4D do roadmap (Planos, Contratos, Uso Global, Auditoria). Sem CRUD de município — sem endpoint no backend ainda. */
export const ADMIN_PLATFORM_ROUTES: Routes = [
  { path: 'dashboard', component: ComingSoon, data: { title: 'Dashboard da Plataforma' } },
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
];
