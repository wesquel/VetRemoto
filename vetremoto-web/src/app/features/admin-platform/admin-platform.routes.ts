import { Routes } from '@angular/router';
import { UsageGlobal } from './usage-global/usage-global';
import { TenantList } from './tenants/tenant-list/tenant-list';
import { PlanList } from './plans/plan-list/plan-list';
import { TenantBilling } from './tenant-billing/tenant-billing';
import { AuditLogList } from './audit-log/audit-log-list/audit-log-list';
import { UserList } from './users/user-list/user-list';
import { UserForm } from './users/user-form/user-form';
import { NotificationList } from '../citizen/notifications/notification-list/notification-list';
import { Profile } from '../citizen/profile/profile';

/** Fase 4D completa: Uso Global, Planos, Contratos/Faturas por tenant, Auditoria. Notificações/Perfil são transversais (Fases 5/6). */
export const ADMIN_PLATFORM_ROUTES: Routes = [
  { path: 'dashboard', component: UsageGlobal, data: { title: 'Uso Global' } },
  { path: 'municipios', component: TenantList, data: { title: 'Municípios' } },
  { path: 'planos', component: PlanList, data: { title: 'Planos' } },
  { path: 'faturamento', component: TenantBilling, data: { title: 'Contratos e Faturas' } },
  { path: 'auditoria', component: AuditLogList, data: { title: 'Auditoria' } },
  { path: 'usuarios', component: UserList, data: { title: 'Usuários' } },
  { path: 'usuarios/novo', component: UserForm, data: { title: 'Novo Usuário' } },
  { path: 'usuarios/:id/editar', component: UserForm, data: { title: 'Editar Usuário' } },
  { path: 'notificacoes', component: NotificationList, data: { title: 'Notificações' } },
  { path: 'perfil', component: Profile, data: { title: 'Meu Perfil' } },
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
];
