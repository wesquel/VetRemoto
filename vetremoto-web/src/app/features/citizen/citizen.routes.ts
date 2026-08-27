import { Routes } from '@angular/router';
import { Dashboard } from './dashboard/dashboard';
import { PetList } from './pets/pet-list/pet-list';
import { PetForm } from './pets/pet-form/pet-form';
import { AppointmentList } from './appointments/appointment-list/appointment-list';
import { AppointmentRequest } from './appointments/appointment-request/appointment-request';
import { AppointmentDetail } from './appointments/appointment-detail/appointment-detail';
import { MedicalRecordTimeline } from './medical-records/medical-record-timeline/medical-record-timeline';
import { MedicalRecordDetail } from './medical-records/medical-record-detail/medical-record-detail';
import { NotificationList } from './notifications/notification-list/notification-list';
import { Lgpd } from './lgpd/lgpd';
import { Profile } from './profile/profile';

/** Fase 4A completa: Pets, Atendimentos, Prontuário, Notificações e LGPD. Perfil é transversal (Fase 6). */
export const CITIZEN_ROUTES: Routes = [
  { path: 'dashboard', component: Dashboard, data: { title: 'Dashboard do Cidadão' } },
  { path: 'pets', component: PetList, data: { title: 'Meus Pets' } },
  { path: 'pets/novo', component: PetForm, data: { title: 'Novo Pet' } },
  { path: 'pets/:id/editar', component: PetForm, data: { title: 'Editar Pet' } },
  { path: 'pets/:petId/prontuario', component: MedicalRecordTimeline, data: { title: 'Prontuário' } },
  { path: 'prontuarios/:id', component: MedicalRecordDetail, data: { title: 'Detalhe do Atendimento' } },
  { path: 'atendimentos', component: AppointmentList, data: { title: 'Meus Atendimentos' } },
  { path: 'atendimentos/novo', component: AppointmentRequest, data: { title: 'Solicitar Atendimento' } },
  { path: 'atendimentos/:id', component: AppointmentDetail, data: { title: 'Atendimento' } },
  { path: 'notificacoes', component: NotificationList, data: { title: 'Notificações' } },
  { path: 'lgpd', component: Lgpd, data: { title: 'Meus Dados (LGPD)' } },
  { path: 'perfil', component: Profile, data: { title: 'Meu Perfil' } },
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
];
