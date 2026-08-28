import { Routes } from '@angular/router';
import { Queue } from './queue/queue';
import { ConsultationPage } from './consultation/consultation';
import { PatientList } from './patients/patient-list/patient-list';
import { NotificationList } from '../citizen/notifications/notification-list/notification-list';
import { Profile } from '../citizen/profile/profile';
import { MedicalRecordTimeline } from '../citizen/medical-records/medical-record-timeline/medical-record-timeline';
import { MedicalRecordDetail } from '../citizen/medical-records/medical-record-detail/medical-record-detail';

/**
 * Fase 4B: Fila, Atendimento (consulta + prontuário + prescrição). Notificações/Perfil
 * são transversais (Fases 5/6). `MedicalRecordTimeline`/`MedicalRecordDetail` são os
 * mesmos componentes do cidadão (mesmo padrão já usado acima pra `NotificationList`/
 * `Profile`) — nenhum deles tem chrome específico de papel, só `petId`/`id` da rota.
 */
export const VETERINARIAN_ROUTES: Routes = [
  { path: 'dashboard', component: Queue, data: { title: 'Fila de Atendimento' } },
  { path: 'atendimentos/:id', component: ConsultationPage, data: { title: 'Atendimento' } },
  { path: 'pacientes', component: PatientList, data: { title: 'Meus Pacientes' } },
  { path: 'pacientes/:petId/historico', component: MedicalRecordTimeline, data: { title: 'Prontuário' } },
  { path: 'prontuarios/:id', component: MedicalRecordDetail, data: { title: 'Detalhe do Atendimento' } },
  { path: 'notificacoes', component: NotificationList, data: { title: 'Notificações' } },
  { path: 'perfil', component: Profile, data: { title: 'Meu Perfil' } },
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
];
