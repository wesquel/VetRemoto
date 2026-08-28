import { Component, effect, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs/operators';
import { HttpErrorResponse } from '@angular/common/http';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { UserAdminService } from '../user-admin.service';
import { UserAccountStatus } from '../../../../shared/models/veterinarian.model';
import { UserAdminResponse } from '../../../../shared/models/user-admin.model';
import { UserRole } from '../../../../shared/models/auth.model';
import { roleLabel } from '../../../../core/auth/role-labels';
import { ErrorResponse } from '../../../../shared/models/api-response.model';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { DsInput } from '../../../../shared/ui/input/ds-input';
import { DsSelect, DsSelectOption } from '../../../../shared/ui/select/ds-select';
import { DsButton } from '../../../../shared/ui/button/ds-button';
import { DsIconButton } from '../../../../shared/ui/icon-button/ds-icon-button';
import { Alert } from '../../../../shared/ui/alert/alert';

const STATUS_OPTIONS: DsSelectOption[] = [
  { value: 'active', label: 'Ativo' },
  { value: 'inactive', label: 'Inativo' },
  { value: 'suspended', label: 'Suspenso' },
];

/** Papéis que a prefeitura pode atribuir à própria equipe — nunca papéis de escopo global. */
const ASSIGNABLE_ROLES: UserRole[] = ['municipal_admin', 'municipal_manager'];
const ROLE_OPTIONS: DsSelectOption[] = ASSIGNABLE_ROLES.map((role) => ({ value: role, label: roleLabel(role) }));

const PASSWORD_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$%';

function generatePassword(length = 14): string {
  return Array.from({ length }, () => PASSWORD_CHARS[Math.floor(Math.random() * PASSWORD_CHARS.length)]).join('');
}

/**
 * Cadastro e edição de usuários da equipe da prefeitura — mesmo padrão de
 * `veterinarian-form.ts` (cria E edita no mesmo componente, senha definida
 * aqui mesmo direto ou gerada, sem convite por e-mail). Papel só é escolhido
 * na criação (`coordinator`/`receptionist` ficam de fora do seletor: existem
 * no catálogo mas ainda sem endpoint/tela própria).
 */
@Component({
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatProgressBarModule,
    PageHeader,
    DsInput,
    DsSelect,
    DsButton,
    DsIconButton,
    Alert,
  ],
  selector: 'app-user-form',
  styleUrl: './user-form.scss',
  templateUrl: './user-form.html',
})
export class UserForm {
  private readonly fb = inject(FormBuilder);
  private readonly userAdminService = inject(UserAdminService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly statusOptions = STATUS_OPTIONS;
  protected readonly roleOptions = ROLE_OPTIONS;
  protected readonly roleLabel = roleLabel;

  protected readonly userId = toSignal(
    this.route.paramMap.pipe(map((params) => params.get('id'))),
    { initialValue: this.route.snapshot.paramMap.get('id') },
  );

  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly showPassword = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly currentRoles = signal<string[]>([]);

  protected readonly form = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.maxLength(255)]],
    email: ['', [Validators.required, Validators.email]],
    phone: [''],
    password: ['', [Validators.minLength(8)]],
    roleCode: ['municipal_admin' as UserRole, []],
    status: ['active' as UserAccountStatus, []],
  });

  constructor() {
    effect(() => {
      const id = this.userId();
      if (id) {
        this.loadUser(id);
        this.form.controls.password.clearValidators();
      } else {
        this.form.controls.password.setValidators([Validators.required, Validators.minLength(8)]);
      }
      this.form.controls.password.updateValueAndValidity();
    });
  }

  protected currentRolesLabel(): string {
    const roles = this.currentRoles();
    return roles.length > 0 ? roles.map(roleLabel).join(', ') : '—';
  }

  protected generatePassword(): void {
    this.form.controls.password.setValue(generatePassword());
    this.showPassword.set(true);
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.errorMessage.set(null);
    this.saving.set(true);
    const raw = this.form.getRawValue();
    const id = this.userId();

    const request$ = id
      ? this.userAdminService.updateStatus(id, { status: raw.status })
      : this.userAdminService.create({
          full_name: raw.fullName,
          email: raw.email,
          phone: raw.phone || undefined,
          password: raw.password,
          role_code: raw.roleCode,
        });

    request$.subscribe({
      next: () => {
        this.saving.set(false);
        this.snackBar.open(id ? 'Usuário atualizado.' : 'Usuário cadastrado.', 'Fechar', { duration: 4000 });
        this.router.navigateByUrl('/admin/usuarios');
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.showError(error);
      },
    });
  }

  private loadUser(id: string): void {
    this.loading.set(true);
    this.userAdminService.get(id).subscribe({
      next: (user: UserAdminResponse) => {
        this.form.patchValue({
          fullName: user.full_name,
          email: user.email,
          phone: user.phone ?? '',
          status: user.status,
        });
        this.currentRoles.set(user.roles);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.showError(error);
      },
    });
  }

  private showError(error: unknown): void {
    const message =
      error instanceof HttpErrorResponse && (error.error as ErrorResponse | null)?.message
        ? (error.error as ErrorResponse).message
        : 'Não foi possível completar a ação. Tente novamente.';
    this.errorMessage.set(message);
  }
}
