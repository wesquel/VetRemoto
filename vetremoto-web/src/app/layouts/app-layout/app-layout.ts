import { Component, inject } from '@angular/core';
import { ActivatedRoute, NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map, startWith } from 'rxjs';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog } from '@angular/material/dialog';
import { BrandMark } from '../../shared/components/brand-mark/brand-mark';
import { NotificationBadge } from '../../shared/components/notification-badge/notification-badge';
import { UserMenu } from '../../shared/components/user-menu/user-menu';
import { AuthService } from '../../core/auth/auth.service';
import { AuthStore } from '../../core/store/auth.store';
import { LgpdService } from '../../core/consent/lgpd.service';
import { ConsentGateDialog } from '../../core/consent/consent-gate-dialog';
import { CURRENT_CONSENT_VERSION, MANDATORY_CONSENT_TYPES } from '../../core/consent/consent-catalog';

interface NavItem {
  label: string;
  route: string;
  icon: string;
}

/** Itens de navegação por seção (primeiro segmento da URL). */
const NAV_ITEMS: Record<string, NavItem[]> = {
  cidadao: [
    { label: 'Dashboard', route: '/cidadao/dashboard', icon: 'space_dashboard' },
    { label: 'Meus Pets', route: '/cidadao/pets', icon: 'pets' },
    { label: 'Meus Atendimentos', route: '/cidadao/atendimentos', icon: 'medical_services' },
    { label: 'Notificações', route: '/cidadao/notificacoes', icon: 'notifications' },
    { label: 'Meus Dados (LGPD)', route: '/cidadao/lgpd', icon: 'privacy_tip' },
  ],
  veterinario: [
    { label: 'Fila de Atendimento', route: '/veterinario/dashboard', icon: 'medical_services' },
    { label: 'Notificações', route: '/veterinario/notificacoes', icon: 'notifications' },
  ],
  admin: [
    { label: 'Dashboard de Uso', route: '/admin/dashboard', icon: 'space_dashboard' },
    { label: 'Faturas', route: '/admin/faturas', icon: 'receipt_long' },
    { label: 'Fila LGPD', route: '/admin/lgpd', icon: 'privacy_tip' },
    { label: 'Notificações', route: '/admin/notificacoes', icon: 'notifications' },
  ],
  plataforma: [
    { label: 'Uso Global', route: '/plataforma/dashboard', icon: 'space_dashboard' },
    { label: 'Planos', route: '/plataforma/planos', icon: 'inventory_2' },
    { label: 'Contratos e Faturas', route: '/plataforma/faturamento', icon: 'receipt_long' },
    { label: 'Auditoria', route: '/plataforma/auditoria', icon: 'fact_check' },
    { label: 'Notificações', route: '/plataforma/notificacoes', icon: 'notifications' },
  ],
};

/** Mesmo padrão de rota (`/{seção}/notificacoes`) em todo perfil — usado pelo sino do cabeçalho. */
function notificationsRouteFor(topSegment: string): string {
  return `/${topSegment}/notificacoes`;
}

/** Mesmo padrão de rota (`/{seção}/perfil`) em todo perfil — usado pelo menu do usuário. */
function profileRouteFor(topSegment: string): string {
  return `/${topSegment}/perfil`;
}

/**
 * Shell com sidenav + header — usado por todas as rotas autenticadas
 * (cidadão, veterinário, admin municipal, admin plataforma). O título na
 * toolbar lê `data.title` da rota folha ativa (mesma convenção já usada pelo
 * `ComingSoon`) — cada tela de feature só precisa declarar `data: { title }`
 * na sua rota para aparecer aqui, sem lógica própria. Os itens do menu lateral
 * são escolhidos pelo primeiro segmento da URL (`/cidadao`, `/veterinario`...).
 */
@Component({
  imports: [
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    MatToolbarModule,
    MatSidenavModule,
    MatListModule,
    MatIconModule,
    BrandMark,
    NotificationBadge,
    UserMenu,
  ],
  selector: 'app-app-layout',
  styleUrl: './app-layout.scss',
  templateUrl: './app-layout.html',
})
export class AppLayout {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly authService = inject(AuthService);
  private readonly lgpdService = inject(LgpdService);
  private readonly dialog = inject(MatDialog);
  protected readonly authStore = inject(AuthStore);

  protected readonly pageTitle = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      startWith(null),
      map(() => this.deepestTitle(this.route)),
    ),
    { initialValue: this.deepestTitle(this.route) },
  );

  protected readonly navItems = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      startWith(null),
      map(() => this.navItemsForCurrentUrl()),
    ),
    { initialValue: this.navItemsForCurrentUrl() },
  );

  protected readonly notificationsRoute = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      startWith(null),
      map(() => notificationsRouteFor(this.topSegment())),
    ),
    { initialValue: notificationsRouteFor(this.topSegment()) },
  );

  protected readonly profileRoute = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      startWith(null),
      map(() => profileRouteFor(this.topSegment())),
    ),
    { initialValue: profileRouteFor(this.topSegment()) },
  );

  constructor() {
    // Hidrata o AuthStore quando o usuário chega direto numa rota protegida
    // (ex.: F5 na página) — o AuthGuard já validou o token, mas o /auth/me
    // só é chamado no fluxo de login, então o store fica vazio sem isso.
    if (!this.authStore.isAuthenticated()) {
      this.authService.loadProfile().subscribe();
    }

    this.checkMandatoryConsents();
  }

  private checkMandatoryConsents(): void {
    this.lgpdService.listConsents().subscribe({
      next: (consents) => {
        const missing = MANDATORY_CONSENT_TYPES.some(
          (type) => !consents.some((c) => c.consent_type === type && c.version === CURRENT_CONSENT_VERSION),
        );
        if (missing) {
          this.dialog.open(ConsentGateDialog, { disableClose: true });
        }
      },
    });
  }

  private deepestTitle(route: ActivatedRoute): string {
    let current = route;
    while (current.firstChild) {
      current = current.firstChild;
    }
    // No momento da construção do componente (antes da 1ª NavigationEnd), o
    // Router ainda pode não ter povoado o snapshot dos filhos — evita lançar
    // e deixar o componente inteiro sem renderizar; a próxima NavigationEnd
    // recalcula com o valor certo.
    return (current.snapshot?.data?.['title'] as string | undefined) ?? '';
  }

  private navItemsForCurrentUrl(): NavItem[] {
    return NAV_ITEMS[this.topSegment()] ?? [];
  }

  private topSegment(): string {
    return this.router.url.split('/').filter(Boolean)[0] ?? '';
  }
}
