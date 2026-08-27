import { Component, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MatMenuModule } from '@angular/material/menu';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { AuthService } from '../../../core/auth/auth.service';
import { AuthStore } from '../../../core/store/auth.store';

/** Menu do usuário no cabeçalho — "Meu Perfil" e "Sair", em qualquer perfil. */
@Component({
  imports: [RouterLink, MatMenuModule, MatIconModule, MatButtonModule],
  selector: 'app-user-menu',
  styleUrl: './user-menu.scss',
  templateUrl: './user-menu.html',
})
export class UserMenu {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly authStore = inject(AuthStore);

  readonly profileRoute = input.required<string>();

  protected logout(): void {
    this.authService.logout().subscribe({
      next: () => this.router.navigateByUrl('/auth/login'),
      // Mesmo se a chamada ao backend falhar, a sessão local já foi limpa
      // dentro de AuthService.logout() — não deixa o usuário preso na tela.
      error: () => this.router.navigateByUrl('/auth/login'),
    });
  }
}
