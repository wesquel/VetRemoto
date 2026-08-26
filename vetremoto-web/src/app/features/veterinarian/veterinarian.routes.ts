import { Routes } from '@angular/router';
import { ComingSoon } from '../../shared/components/coming-soon/coming-soon';

/** Substituído pela Fase 4B do roadmap (Fila, Consulta, Prontuário, Prescrição). */
export const VETERINARIAN_ROUTES: Routes = [
  { path: 'dashboard', component: ComingSoon, data: { title: 'Dashboard do Veterinário' } },
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
];
