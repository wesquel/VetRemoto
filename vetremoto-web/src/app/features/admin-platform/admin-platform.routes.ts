import { Routes } from '@angular/router';
import { UsageGlobal } from './usage-global/usage-global';
import { PlanList } from './plans/plan-list/plan-list';
import { TenantBilling } from './tenant-billing/tenant-billing';
import { AuditLogList } from './audit-log/audit-log-list/audit-log-list';

/** Fase 4D completa: Uso Global, Planos, Contratos/Faturas por tenant, Auditoria. */
export const ADMIN_PLATFORM_ROUTES: Routes = [
  { path: 'dashboard', component: UsageGlobal, data: { title: 'Uso Global' } },
  { path: 'planos', component: PlanList, data: { title: 'Planos' } },
  { path: 'faturamento', component: TenantBilling, data: { title: 'Contratos e Faturas' } },
  { path: 'auditoria', component: AuditLogList, data: { title: 'Auditoria' } },
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
];
