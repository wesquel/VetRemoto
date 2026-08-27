import { Routes } from '@angular/router';
import { Queue } from './queue/queue';
import { ConsultationPage } from './consultation/consultation';
import { NotificationList } from '../citizen/notifications/notification-list/notification-list';

/** Fase 4B: Fila, Atendimento (consulta + prontuário + prescrição). Notificações é transversal (Fase 5). */
export const VETERINARIAN_ROUTES: Routes = [
  { path: 'dashboard', component: Queue, data: { title: 'Fila de Atendimento' } },
  { path: 'atendimentos/:id', component: ConsultationPage, data: { title: 'Atendimento' } },
  { path: 'notificacoes', component: NotificationList, data: { title: 'Notificações' } },
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
];
