import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthStore } from '../../../core/store/auth.store';

interface DashboardCard {
  title: string;
  description: string;
  icon: string;
  route: string;
}

const CARDS: DashboardCard[] = [
  {
    title: 'Meus Pets',
    description: 'Cadastre e gerencie os pets da sua família.',
    icon: 'paw-print',
    route: '/cidadao/pets',
  },
  {
    title: 'Solicitar Atendimento',
    description: 'Peça uma teleconsulta ou agende um horário.',
    icon: 'stethoscope',
    route: '/cidadao/atendimentos',
  },
  {
    title: 'Notificações',
    description: 'Acompanhe avisos sobre seus atendimentos.',
    icon: 'bell',
    route: '/cidadao/notificacoes',
  },
  {
    title: 'Meus Dados (LGPD)',
    description: 'Consentimentos e solicitações sobre seus dados.',
    icon: 'shield-check',
    route: '/cidadao/lgpd',
  },
];

/** Hub inicial do cidadão — atalhos para as áreas do módulo, sem dados de backend próprios. */
@Component({
  imports: [RouterLink],
  selector: 'app-dashboard',
  styleUrl: './dashboard.scss',
  templateUrl: './dashboard.html',
})
export class Dashboard {
  protected readonly authStore = inject(AuthStore);
  protected readonly cards = CARDS;
}
