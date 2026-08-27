import { Routes } from '@angular/router';
import { Queue } from './queue/queue';
import { ConsultationPage } from './consultation/consultation';
import { NotificationList } from '../citizen/notifications/notification-list/notification-list';
import { Profile } from '../citizen/profile/profile';

/** Fase 4B: Fila, Atendimento (consulta + prontuário + prescrição). Notificações/Perfil são transversais (Fases 5/6). */
export const VETERINARIAN_ROUTES: Routes = [
  { path: 'dashboard', component: Queue, data: { title: 'Fila de Atendimento' } },
  { path: 'atendimentos/:id', component: ConsultationPage, data: { title: 'Atendimento' } },
  { path: 'notificacoes', component: NotificationList, data: { title: 'Notificações' } },
  { path: 'perfil', component: Profile, data: { title: 'Meu Perfil' } },
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
];
