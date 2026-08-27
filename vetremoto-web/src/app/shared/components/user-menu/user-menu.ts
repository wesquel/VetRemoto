import { Component, computed, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { AuthStore } from '../../../core/store/auth.store';
import { roleLabel } from '../../../core/auth/role-labels';
import { initials } from '../../utils/initials';

/** Identidade do usuário no rodapé do sidenav (`AppLayout`) — nome/papel levam a "Meu Perfil"; ícone à parte faz logout. */
@Component({
  imports: [RouterLink],
  selector: 'app-user-menu',
  styleUrl: './user-menu.scss',
  templateUrl: './user-menu.html',
})
export class UserMenu {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly authStore = inject(AuthStore);

  readonly profileRoute = input.required<string>();

  protected readonly initials = computed(() => {
    const user = this.authStore.user();
    return user ? initials(user.full_name) : '';
  });

  protected readonly primaryRoleLabel = computed(() => {
    const role = this.authStore.roles()[0];
    return role ? roleLabel(role) : '';
  });

  protected logout(): void {
    this.authService.logout().subscribe({
      next: () => this.router.navigateByUrl('/auth/login'),
      // Mesmo se a chamada ao backend falhar, a sessão local já foi limpa
      // dentro de AuthService.logout() — não deixa o usuário preso na tela.
      error: () => this.router.navigateByUrl('/auth/login'),
    });
  }
}
