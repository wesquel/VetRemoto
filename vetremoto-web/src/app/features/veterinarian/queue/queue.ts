import { Component, computed, inject, OnDestroy, signal } from '@angular/core';
import { Router } from '@angular/router';
import { forkJoin, Subscription, switchMap, timer } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AppointmentService } from '../../citizen/appointments/appointment.service';
import { PetService } from '../../citizen/pets/pet.service';
import { AppointmentResponse } from '../../../shared/models/appointment.model';
import { ErrorResponse } from '../../../shared/models/api-response.model';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { StatusBadge } from '../../../shared/components/status-badge/status-badge';
import { DsButton } from '../../../shared/ui/button/ds-button';
import { DateBrPipe } from '../../../shared/pipes/date-br.pipe';

const POLL_INTERVAL_MS = 5000;

/**
 * `GET /appointments` já vem filtrado pelo backend pra veterinário: fila
 * `queued` sem `vet_id` + os próprios atendimentos já atribuídos, em qualquer
 * status. Atualiza sozinha por polling (mesmo padrão do resto do app —
 * `timer` + `switchMap`, sem SSE/WebSocket).
 *
 * A fila de demanda (`on_demand`, FIFO por `created_at`) é puxada só pelo botão
 * **"Chamar próximo"** (`POST /appointments/queue/call-next`), que sempre pega o
 * primeiro — não há mais "Assumir" por card aqui. Agendados (`scheduled`) ficam
 * numa seção à parte e mantêm o "Assumir".
 */
@Component({
  imports: [MatProgressBarModule, PageHeader, EmptyState, StatusBadge, DsButton, DateBrPipe],
  selector: 'app-queue',
  styleUrl: './queue.scss',
  templateUrl: './queue.html',
})
export class Queue implements OnDestroy {
  private readonly appointmentService = inject(AppointmentService);
  private readonly petService = inject(PetService);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly appointments = signal<AppointmentResponse[]>([]);
  protected readonly petNamesById = signal<Record<string, string>>({});
  protected readonly loading = signal(true);
  protected readonly claimingId = signal<string | null>(null);
  protected readonly callingNext = signal(false);
  protected readonly announcement = signal('');

  /** Fila de demanda, FIFO por chegada — só leitura, puxada pelo "Chamar próximo". */
  protected readonly demandQueue = computed(() =>
    this.appointments()
      .filter((a) => !a.vet_id && a.status === 'queued' && a.appointment_type === 'on_demand')
      .sort((a, b) => a.created_at.localeCompare(b.created_at)),
  );

  /** Agendados aguardando um veterinário — mantêm o fluxo antigo ("Assumir"). */
  protected readonly scheduledWaiting = computed(() =>
    this.appointments().filter((a) => !a.vet_id && a.appointment_type === 'scheduled'),
  );

  protected readonly mine = computed(() => this.appointments().filter((a) => a.vet_id));

  /** Um vet só chama o próximo quando não tem nenhum atendimento em aberto. */
  protected readonly hasActiveCall = computed(() =>
    this.mine().some((a) => a.status === 'awaiting_citizen' || a.status === 'in_progress'),
  );

  protected readonly canCallNext = computed(
    () => this.demandQueue().length > 0 && !this.hasActiveCall() && !this.callingNext(),
  );

  private pollSubscription: Subscription | null = null;

  constructor() {
    this.startPolling();
  }

  ngOnDestroy(): void {
    this.pollSubscription?.unsubscribe();
  }

  protected petName(petId: string): string {
    return this.petNamesById()[petId] ?? 'Pet';
  }

  protected callNext(): void {
    if (!this.canCallNext()) {
      return;
    }
    this.callingNext.set(true);
    this.appointmentService.callNext().subscribe({
      next: (called) => {
        this.callingNext.set(false);
        this.announcement.set(`Chamando ${this.petName(called.pet_id)}.`);
        this.router.navigate(['/veterinario/atendimentos', called.id]);
      },
      error: (error: unknown) => {
        this.callingNext.set(false);
        const message =
          error instanceof HttpErrorResponse && (error.error as ErrorResponse | null)?.message
            ? (error.error as ErrorResponse).message
            : 'Não foi possível chamar o próximo. Tente novamente.';
        this.snackBar.open(message, 'Fechar', { duration: 5000 });
        this.load();
      },
    });
  }

  protected claim(appointment: AppointmentResponse): void {
    this.claimingId.set(appointment.id);
    this.appointmentService.assign(appointment.id).subscribe({
      next: (updated) => {
        this.claimingId.set(null);
        this.appointments.update((list) => list.map((item) => (item.id === updated.id ? updated : item)));
        this.announcement.set(`Atendimento de ${this.petName(updated.pet_id)} assumido.`);
      },
      error: () => {
        this.claimingId.set(null);
        this.snackBar.open(
          'Não foi possível assumir — outro veterinário pode já ter pego este atendimento.',
          'Fechar',
          { duration: 5000 },
        );
        this.load();
      },
    });
  }

  protected openConsultation(appointment: AppointmentResponse): void {
    this.router.navigate(['/veterinario/atendimentos', appointment.id]);
  }

  private startPolling(): void {
    this.pollSubscription = timer(0, POLL_INTERVAL_MS)
      .pipe(switchMap(() => this.appointmentService.list(0, 50)))
      .subscribe({
        next: (page) => {
          this.appointments.set(page.data);
          this.loadPetNames(page.data);
          this.loading.set(false);
          this.announcement.set(`Fila: ${this.demandQueue().length} aguardando.`);
        },
        error: () => this.loading.set(false),
      });
  }

  private load(): void {
    this.appointmentService.list(0, 50).subscribe({
      next: (page) => {
        this.appointments.set(page.data);
        this.loadPetNames(page.data);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  private loadPetNames(appointments: AppointmentResponse[]): void {
    const uniquePetIds = [...new Set(appointments.map((appointment) => appointment.pet_id))];
    if (uniquePetIds.length === 0) {
      return;
    }
    forkJoin(uniquePetIds.map((petId) => this.petService.get(petId))).subscribe({
      next: (pets) => {
        this.petNamesById.set(Object.fromEntries(pets.map((pet) => [pet.id, pet.name])));
      },
    });
  }
}
