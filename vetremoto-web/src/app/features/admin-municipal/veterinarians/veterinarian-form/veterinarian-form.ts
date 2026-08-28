import { Component, effect, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs/operators';
import { HttpErrorResponse } from '@angular/common/http';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { VeterinarianService } from '../veterinarian.service';
import { UserAccountStatus, VeterinarianAdminResponse } from '../../../../shared/models/veterinarian.model';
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

const PASSWORD_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$%';

function generatePassword(length = 14): string {
  return Array.from({ length }, () => PASSWORD_CHARS[Math.floor(Math.random() * PASSWORD_CHARS.length)]).join('');
}

/**
 * Cadastro (`municipal_admin`/`municipal_manager`) e edição de veterinários —
 * cria E edita no mesmo componente, mesmo padrão de `pet-form.ts`. Sem convite
 * por e-mail (não há infra de envio de e-mail no backend): a senha é definida
 * aqui mesmo, direto ou gerada, e a prefeitura repassa por fora.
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
  selector: 'app-veterinarian-form',
  styleUrl: './veterinarian-form.scss',
  templateUrl: './veterinarian-form.html',
})
export class VeterinarianForm {
  private readonly fb = inject(FormBuilder);
  private readonly veterinarianService = inject(VeterinarianService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly statusOptions = STATUS_OPTIONS;

  protected readonly vetId = toSignal(
    this.route.paramMap.pipe(map((params) => params.get('id'))),
    { initialValue: this.route.snapshot.paramMap.get('id') },
  );

  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly showPassword = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.maxLength(255)]],
    email: ['', [Validators.required, Validators.email]],
    phone: [''],
    crmv: ['', [Validators.required]],
    specialties: [''],
    password: ['', [Validators.minLength(8)]],
    status: ['active' as UserAccountStatus, []],
  });

  constructor() {
    effect(() => {
      const id = this.vetId();
      if (id) {
        this.loadVeterinarian(id);
        this.form.controls.password.clearValidators();
      } else {
        this.form.controls.password.setValidators([Validators.required, Validators.minLength(8)]);
      }
      this.form.controls.password.updateValueAndValidity();
    });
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
    const specialties = raw.specialties
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    const id = this.vetId();

    const request$ = id
      ? this.veterinarianService.updateByAdmin(id, {
          full_name: raw.fullName,
          email: raw.email,
          phone: raw.phone || undefined,
          crmv: raw.crmv,
          specialties,
          status: raw.status,
          password: raw.password || undefined,
        })
      : this.veterinarianService.create({
          full_name: raw.fullName,
          email: raw.email,
          phone: raw.phone || undefined,
          password: raw.password,
          crmv: raw.crmv,
          specialties,
        });

    request$.subscribe({
      next: () => {
        this.saving.set(false);
        this.snackBar.open(id ? 'Veterinário atualizado.' : 'Veterinário cadastrado.', 'Fechar', { duration: 4000 });
        this.router.navigateByUrl('/admin/veterinarios');
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.showError(error);
      },
    });
  }

  private loadVeterinarian(id: string): void {
    this.loading.set(true);
    this.veterinarianService.get(id).subscribe({
      next: (vet: VeterinarianAdminResponse) => {
        this.form.patchValue({
          fullName: vet.full_name,
          email: vet.email,
          phone: vet.phone ?? '',
          crmv: vet.crmv,
          specialties: (vet.specialties ?? []).join(', '),
          status: vet.status,
        });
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
