import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatDialog } from '@angular/material/dialog';
import { AuthStore } from '../../../core/store/auth.store';
import { AuthService } from '../../../core/auth/auth.service';
import { roleLabel } from '../../../core/auth/role-labels';
import { initials } from '../../../shared/utils/initials';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { DateBrPipe } from '../../../shared/pipes/date-br.pipe';
import { DsInput } from '../../../shared/ui/input/ds-input';
import { DsSelect, DsSelectOption } from '../../../shared/ui/select/ds-select';
import { DsButton } from '../../../shared/ui/button/ds-button';
import { ConfirmDialog } from '../../../shared/components/confirm-dialog/confirm-dialog';
import { VeterinarianService } from '../../admin-municipal/veterinarians/veterinarian.service';
import { AvailabilityStatus, VeterinarianSelfResponse } from '../../../shared/models/veterinarian.model';
import { MfaSetupResponse } from '../../../shared/models/auth.model';
import { ErrorResponse } from '../../../shared/models/api-response.model';

const AVAILABILITY_OPTIONS: DsSelectOption[] = [
  { value: 'available', label: 'Disponível' },
  { value: 'away', label: 'Ausente' },
];

/**
 * `GET /auth/me` já é carregado pelo `AppLayout` ao entrar — identidade (nome,
 * e-mail, município, papéis) é só-leitura pra todo mundo. A seção "Segurança"
 * deixa qualquer usuário ativar/desativar MFA (TOTP) por conta própria
 * (`POST /auth/mfa/setup|confirm|disable`) e encerrar todas as sessões ativas
 * de uma vez (`POST /auth/logout-all`). Pra veterinário, soma-se uma seção
 * de "Informações profissionais": CRMV e especialidades só-leitura (cadastrados
 * pela prefeitura) + telefone e disponibilidade editáveis (`GET/PATCH
 * /veterinarians/me`) — única parte do próprio cadastro que o médico pode
 * alterar sozinho.
 */
@Component({
  imports: [ReactiveFormsModule, MatProgressBarModule, PageHeader, DateBrPipe, DsInput, DsSelect, DsButton],
  selector: 'app-profile',
  styleUrl: './profile.scss',
  templateUrl: './profile.html',
})
export class Profile {
  private readonly fb = inject(FormBuilder);
  private readonly veterinarianService = inject(VeterinarianService);
  private readonly authService = inject(AuthService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);

  protected readonly authStore = inject(AuthStore);
  protected readonly roleLabel = roleLabel;
  protected readonly availabilityOptions = AVAILABILITY_OPTIONS;

  protected readonly initials = computed(() => {
    const user = this.authStore.user();
    return user ? initials(user.full_name) : '';
  });

  protected readonly isVeterinarian = computed(() => this.authStore.roles().includes('veterinarian'));
  protected readonly vetProfile = signal<VeterinarianSelfResponse | null>(null);
  protected readonly loadingVet = signal(false);
  protected readonly savingVet = signal(false);

  private readonly vetProfileRequested = signal(false);

  protected readonly vetForm = this.fb.nonNullable.group({
    phone: [''],
    availabilityStatus: ['away' as AvailabilityStatus],
  });

  protected readonly mfaSetupData = signal<MfaSetupResponse | null>(null);
  protected readonly mfaBusy = signal(false);
  protected readonly mfaCodeForm = this.fb.nonNullable.group({
    otpCode: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
  });

  protected readonly loggingOutAll = signal(false);

  constructor() {
    // `AppLayout` popula o `AuthStore` de forma assíncrona (`loadProfile()`)
    // quando o usuário chega direto numa rota protegida (ex.: F5 nesta
    // página) — `isVeterinarian()` pode estar `false` no instante em que
    // este construtor roda. `effect` reage assim que os papéis chegarem, em
    // vez de checar uma vez só e nunca mais.
    effect(() => {
      if (this.isVeterinarian() && !this.vetProfileRequested()) {
        this.vetProfileRequested.set(true);
        this.loadingVet.set(true);
        this.veterinarianService.getSelf().subscribe({
          next: (vet) => {
            this.vetProfile.set(vet);
            this.vetForm.patchValue({
              phone: vet.phone ?? '',
              availabilityStatus: vet.availability_status,
            });
            this.loadingVet.set(false);
          },
          error: () => this.loadingVet.set(false),
        });
      }
    });
  }

  protected saveVetProfile(): void {
    this.savingVet.set(true);
    const raw = this.vetForm.getRawValue();
    this.veterinarianService
      .updateSelf({ phone: raw.phone || undefined, availability_status: raw.availabilityStatus })
      .subscribe({
        next: (vet) => {
          this.vetProfile.set(vet);
          this.savingVet.set(false);
          this.snackBar.open('Perfil atualizado.', 'Fechar', { duration: 4000 });
        },
        error: (error: unknown) => {
          this.savingVet.set(false);
          const message =
            error instanceof HttpErrorResponse && (error.error as ErrorResponse | null)?.message
              ? (error.error as ErrorResponse).message
              : 'Não foi possível salvar. Tente novamente.';
          this.snackBar.open(message, 'Fechar', { duration: 5000 });
        },
      });
  }

  protected startMfaSetup(): void {
    this.mfaBusy.set(true);
    this.authService.setupMfa().subscribe({
      next: (data) => {
        this.mfaSetupData.set(data);
        this.mfaBusy.set(false);
      },
      error: (error: unknown) => {
        this.mfaBusy.set(false);
        this.showMfaError(error);
      },
    });
  }

  protected cancelMfaSetup(): void {
    this.mfaSetupData.set(null);
    this.mfaCodeForm.reset({ otpCode: '' });
  }

  protected confirmMfaSetup(): void {
    if (this.mfaCodeForm.invalid) {
      this.mfaCodeForm.markAllAsTouched();
      return;
    }

    this.mfaBusy.set(true);
    this.authService.confirmMfa({ otp_code: this.mfaCodeForm.getRawValue().otpCode }).subscribe({
      next: () => {
        this.mfaSetupData.set(null);
        this.mfaCodeForm.reset({ otpCode: '' });
        this.authService.loadProfile().subscribe();
        this.mfaBusy.set(false);
        this.snackBar.open('Autenticação em duas etapas ativada.', 'Fechar', { duration: 4000 });
      },
      error: (error: unknown) => {
        this.mfaBusy.set(false);
        this.showMfaError(error);
      },
    });
  }

  protected disableMfa(): void {
    if (this.mfaCodeForm.invalid) {
      this.mfaCodeForm.markAllAsTouched();
      return;
    }

    this.mfaBusy.set(true);
    this.authService.disableMfa({ otp_code: this.mfaCodeForm.getRawValue().otpCode }).subscribe({
      next: () => {
        this.mfaCodeForm.reset({ otpCode: '' });
        this.authService.loadProfile().subscribe();
        this.mfaBusy.set(false);
        this.snackBar.open('Autenticação em duas etapas desativada.', 'Fechar', { duration: 4000 });
      },
      error: (error: unknown) => {
        this.mfaBusy.set(false);
        this.showMfaError(error);
      },
    });
  }

  protected logoutAllDevices(): void {
    this.dialog
      .open(ConfirmDialog, {
        data: {
          title: 'Sair de todos os dispositivos',
          message:
            'Isso encerra sua sessão em qualquer navegador ou dispositivo onde você esteja logado, inclusive este. Você vai precisar entrar de novo. Confirma?',
          confirmLabel: 'Sair de todos',
          destructive: true,
        },
      })
      .afterClosed()
      .subscribe((confirmed: boolean | undefined) => {
        if (!confirmed) {
          return;
        }
        this.loggingOutAll.set(true);
        this.authService.logoutAll().subscribe({
          next: () => this.router.navigateByUrl('/auth/login'),
          // Mesmo se a chamada ao backend falhar, a sessão local já foi limpa
          // dentro de AuthService.logoutAll() — não deixa o usuário preso na tela.
          error: () => this.router.navigateByUrl('/auth/login'),
        });
      });
  }

  private showMfaError(error: unknown): void {
    const message =
      error instanceof HttpErrorResponse && (error.error as ErrorResponse | null)?.message
        ? (error.error as ErrorResponse).message
        : 'Não foi possível completar a operação. Tente novamente.';
    this.snackBar.open(message, 'Fechar', { duration: 5000 });
  }
}
