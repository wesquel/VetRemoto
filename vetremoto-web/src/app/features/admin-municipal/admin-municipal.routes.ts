import { Routes } from '@angular/router';
import { ComingSoon } from '../../shared/components/coming-soon/coming-soon';

/** Substituído pela Fase 4C do roadmap (Billing municipal, LGPD). Sem gestão de usuários — sem endpoint no backend ainda. */
export const ADMIN_MUNICIPAL_ROUTES: Routes = [
  { path: 'dashboard', component: ComingSoon, data: { title: 'Dashboard Municipal' } },
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
];
