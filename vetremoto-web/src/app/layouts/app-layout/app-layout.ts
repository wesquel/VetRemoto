import { Component, inject } from '@angular/core';
import { ActivatedRoute, NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { BreakpointObserver } from '@angular/cdk/layout';
import { filter, map, startWith } from 'rxjs';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatDialog } from '@angular/material/dialog';
import { BrandMark } from '../../shared/components/brand-mark/brand-mark';
import { NotificationBadge } from '../../shared/components/notification-badge/notification-badge';
import { UserMenu } from '../../shared/components/user-menu/user-menu';
import { AuthService } from '../../core/auth/auth.service';
import { TokenService } from '../../core/auth/token.service';
import { AuthStore } from '../../core/store/auth.store';
import { LgpdService } from '../../core/consent/lgpd.service';
import { ConsentGateDialog } from '../../core/consent/consent-gate-dialog';
import { CURRENT_CONSENT_VERSION, MANDATORY_CONSENT_TYPES } from '../../core/consent/consent-catalog';

interface NavItem {
  label: string;
  route: string;
  /** Slug do Phosphor Icons (ver `Design System/SKILL.md`), ex. "house". */
  icon: string;
}

const MOBILE_BREAKPOINT = '(max-width: 900px)';

/** Eyebrow do sidenav por seção (primeiro segmento da URL). */
const SECTION_LABELS: Record<string, string> = {
  cidadao: 'Cidadão',
  veterinario: 'Veterinário',
  admin: 'Administração municipal',
  plataforma: 'Administração da plataforma',
};

/** Itens de navegação por seção (primeiro segmento da URL). */
const NAV_ITEMS: Record<string, NavItem[]> = {
  cidadao: [
    { label: 'Dashboard', route: '/cidadao/dashboard', icon: 'house' },
    { label: 'Meus Pets', route: '/cidadao/pets', icon: 'paw-print' },
    { label: 'Meus Atendimentos', route: '/cidadao/atendimentos', icon: 'stethoscope' },
    { label: 'Notificações', route: '/cidadao/notificacoes', icon: 'bell' },
    { label: 'Meus Dados (LGPD)', route: '/cidadao/lgpd', icon: 'shield-check' },
  ],
  veterinario: [
    { label: 'Fila de Atendimento', route: '/veterinario/dashboard', icon: 'calendar-dot' },
    { label: 'Meus Pacientes', route: '/veterinario/pacientes', icon: 'paw-print' },
    { label: 'Notificações', route: '/veterinario/notificacoes', icon: 'bell' },
  ],
  admin: [
    { label: 'Dashboard de Uso', route: '/admin/dashboard', icon: 'house' },
    { label: 'Faturas', route: '/admin/faturas', icon: 'receipt' },
    { label: 'Fila LGPD', route: '/admin/lgpd', icon: 'shield-check' },
    { label: 'Veterinários', route: '/admin/veterinarios', icon: 'stethoscope' },
    { label: 'Usuários', route: '/admin/usuarios', icon: 'users' },
    { label: 'Notificações', route: '/admin/notificacoes', icon: 'bell' },
  ],
  plataforma: [
    { label: 'Uso Global', route: '/plataforma/dashboard', icon: 'house' },
    { label: 'Municípios', route: '/plataforma/municipios', icon: 'buildings' },
    { label: 'Planos', route: '/plataforma/planos', icon: 'package' },
    { label: 'Contratos e Faturas', route: '/plataforma/faturamento', icon: 'receipt' },
    { label: 'Auditoria', route: '/plataforma/auditoria', icon: 'clock-counter-clockwise' },
    { label: 'Usuários', route: '/plataforma/usuarios', icon: 'users' },
    { label: 'Notificações', route: '/plataforma/notificacoes', icon: 'bell' },
  ],
};

/** Mesmo padrão de rota (`/{seção}/notificacoes`) em todo perfil — usado pelo sino do cabeçalho. */
function notificationsRouteFor(topSegment: string): string {
  return `/${topSegment}/notificacoes`;
}

/** Mesmo padrão de rota (`/{seção}/perfil`) em todo perfil — usado pela identidade no rodapé do sidenav. */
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
    MatSidenavModule,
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
  private readonly tokenService = inject(TokenService);
  private readonly lgpdService = inject(LgpdService);
  private readonly dialog = inject(MatDialog);
  private readonly breakpointObserver = inject(BreakpointObserver);
  protected readonly authStore = inject(AuthStore);

  protected readonly isMobile = toSignal(
    this.breakpointObserver.observe(MOBILE_BREAKPOINT).pipe(map((state) => state.matches)),
    { initialValue: this.breakpointObserver.isMatched(MOBILE_BREAKPOINT) },
  );

  protected mobileNavOpen = false;

  protected readonly pageTitle = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      startWith(null),
      map(() => this.deepestTitle(this.route)),
    ),
    { initialValue: this.deepestTitle(this.route) },
  );

  protected readonly sectionLabel = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      startWith(null),
      map(() => SECTION_LABELS[this.topSegment()] ?? ''),
    ),
    { initialValue: SECTION_LABELS[this.topSegment()] ?? '' },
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

  protected toggleMobileNav(): void {
    this.mobileNavOpen = !this.mobileNavOpen;
  }

  protected closeMobileNav(): void {
    this.mobileNavOpen = false;
  }

  /**
   * `ConsentService.create()` no backend exige `tenant_id` (`TenantContext.getRequired()`)
   * — atores de escopo global (`platform_admin`, `support`, `auditor`) nunca têm tenant no
   * JWT, então o `POST /consents` sempre daria `500` pra eles. Como o gate é obrigatório
   * (`disableClose: true`), isso os deixava travados na tela sem conseguir fechar o modal.
   * Consentimento LGPD é sobre titular de dados (cidadão) — não faz sentido pra equipe da
   * plataforma mesmo, então pular o gate pra esses papéis é o comportamento certo, não só
   * um contorno do bug.
   */
  private checkMandatoryConsents(): void {
    if (this.tokenService.isGlobalScope()) {
      return;
    }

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
