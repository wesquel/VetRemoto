import { Routes } from '@angular/router';
import { UsageDashboard } from './billing/usage-dashboard/usage-dashboard';
import { InvoiceList } from './billing/invoice-list/invoice-list';
import { LgpdQueue } from './lgpd-queue/lgpd-queue';

/** Fase 4C: Dashboard de uso, Faturas (leitura) e Fila LGPD. Sem gestão de usuários — sem endpoint no backend ainda. */
export const ADMIN_MUNICIPAL_ROUTES: Routes = [
  { path: 'dashboard', component: UsageDashboard, data: { title: 'Dashboard de Uso' } },
  { path: 'faturas', component: InvoiceList, data: { title: 'Faturas' } },
  { path: 'lgpd', component: LgpdQueue, data: { title: 'Fila LGPD' } },
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
];
