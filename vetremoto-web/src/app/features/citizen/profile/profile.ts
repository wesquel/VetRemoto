import { Component, inject } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { AuthStore } from '../../../core/store/auth.store';
import { UserRole } from '../../../shared/models/auth.model';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { DateBrPipe } from '../../../shared/pipes/date-br.pipe';

const ROLE_LABELS: Record<UserRole, string> = {
  citizen: 'Cidadão',
  veterinarian: 'Veterinário',
  coordinator: 'Coordenador',
  receptionist: 'Recepcionista',
  municipal_admin: 'Administrador Municipal',
  municipal_manager: 'Gestor Municipal',
  platform_admin: 'Administrador da Plataforma',
  support: 'Suporte',
  auditor: 'Auditor',
};

/** `GET /auth/me` já é carregado pelo `AppLayout` ao entrar — esta tela só lê o `AuthStore`. */
@Component({
  imports: [MatCardModule, MatProgressBarModule, PageHeader, DateBrPipe],
  selector: 'app-profile',
  styleUrl: './profile.scss',
  templateUrl: './profile.html',
})
export class Profile {
  protected readonly authStore = inject(AuthStore);

  protected roleLabel(role: string): string {
    return ROLE_LABELS[role as UserRole] ?? role;
  }
}
