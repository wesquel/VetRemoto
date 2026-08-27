import { Routes } from '@angular/router';
import { UsageDashboard } from './billing/usage-dashboard/usage-dashboard';
import { InvoiceList } from './billing/invoice-list/invoice-list';
import { LgpdQueue } from './lgpd-queue/lgpd-queue';
import { NotificationList } from '../citizen/notifications/notification-list/notification-list';
import { Profile } from '../citizen/profile/profile';

/** Fase 4C: Dashboard de uso, Faturas (leitura) e Fila LGPD. Notificações/Perfil são transversais (Fases 5/6). */
export const ADMIN_MUNICIPAL_ROUTES: Routes = [
  { path: 'dashboard', component: UsageDashboard, data: { title: 'Dashboard de Uso' } },
  { path: 'faturas', component: InvoiceList, data: { title: 'Faturas' } },
  { path: 'lgpd', component: LgpdQueue, data: { title: 'Fila LGPD' } },
  { path: 'notificacoes', component: NotificationList, data: { title: 'Notificações' } },
  { path: 'perfil', component: Profile, data: { title: 'Meu Perfil' } },
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
];
