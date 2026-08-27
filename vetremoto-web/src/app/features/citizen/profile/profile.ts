import { Component, computed, inject } from '@angular/core';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { AuthStore } from '../../../core/store/auth.store';
import { roleLabel } from '../../../core/auth/role-labels';
import { initials } from '../../../shared/utils/initials';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { DateBrPipe } from '../../../shared/pipes/date-br.pipe';

/** `GET /auth/me` já é carregado pelo `AppLayout` ao entrar — esta tela só lê o `AuthStore`. */
@Component({
  imports: [MatProgressBarModule, PageHeader, DateBrPipe],
  selector: 'app-profile',
  styleUrl: './profile.scss',
  templateUrl: './profile.html',
})
export class Profile {
  protected readonly authStore = inject(AuthStore);
  protected readonly roleLabel = roleLabel;

  protected readonly initials = computed(() => {
    const user = this.authStore.user();
    return user ? initials(user.full_name) : '';
  });
}
