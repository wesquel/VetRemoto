import { Routes } from '@angular/router';
import { Queue } from './queue/queue';
import { ConsultationPage } from './consultation/consultation';

/** Fase 4B: Fila, Atendimento (consulta + prontuário + prescrição). */
export const VETERINARIAN_ROUTES: Routes = [
  { path: 'dashboard', component: Queue, data: { title: 'Fila de Atendimento' } },
  { path: 'atendimentos/:id', component: ConsultationPage, data: { title: 'Atendimento' } },
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
];
