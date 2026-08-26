import { Routes } from '@angular/router';
import { ComingSoon } from '../../shared/components/coming-soon/coming-soon';

/** Substituído pela Fase 4A do roadmap (Pets, Triagem, Consulta, Prontuário). */
export const CITIZEN_ROUTES: Routes = [
  { path: 'dashboard', component: ComingSoon, data: { title: 'Dashboard do Cidadão' } },
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
];
