import { Component, computed, inject, OnDestroy, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Subscription, switchMap, timer } from 'rxjs';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { ConfirmDialog } from '../../../../shared/components/confirm-dialog/confirm-dialog';
import { StatusLabelPipe } from '../../../../shared/pipes/status-label.pipe';
import { DateBrPipe } from '../../../../shared/pipes/date-br.pipe';
import { AppointmentService } from '../appointment.service';
import { PetService } from '../../pets/pet.service';
import { AppointmentResponse, AppointmentStatus } from '../../../../shared/models/appointment.model';
import { PetResponse } from '../../../../shared/models/pet.model';

const POLL_INTERVAL_MS = 8000;
const TERMINAL_STATUSES: AppointmentStatus[] = ['completed', 'cancelled', 'no_show'];

/**
 * Fila/aguardando + estado de consulta. Sem SSE/WebSocket no backend ainda —
 * a atualização é por polling simples em `GET /appointments/{id}`, que para
 * assim que o status chega num estado terminal. Não existe endpoint de
 * teleconsulta acessível ao cidadão (`POST /consultations/*` é
 * exclusivo do veterinário), então o estado "em atendimento" aqui é só uma
 * mensagem — nenhum link de vídeo/chat real para mostrar nesta fase.
 */
@Component({
  imports: [
    RouterLink,
    MatCardModule,
    MatIconModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    PageHeader,
    StatusLabelPipe,
    DateBrPipe,
  ],
  selector: 'app-appointment-detail',
  styleUrl: './appointment-detail.scss',
  templateUrl: './appointment-detail.html',
})
export class AppointmentDetail implements OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly appointmentService = inject(AppointmentService);
  private readonly petService = inject(PetService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly appointment = signal<AppointmentResponse | null>(null);
  protected readonly pet = signal<PetResponse | null>(null);
  protected readonly loading = signal(true);
  protected readonly cancelling = signal(false);
  protected readonly notFound = signal(false);

  protected readonly showEmergencyBanner = computed(() => {
    const appointment = this.appointment();
    return appointment?.triage_classification === 'emergency_redirect' && !TERMINAL_STATUSES.includes(appointment.status);
  });

  private pollSubscription: Subscription | null = null;

  constructor() {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.startPolling(id);
    }
  }

  ngOnDestroy(): void {
    this.pollSubscription?.unsubscribe();
  }

  protected cancel(): void {
    const appointment = this.appointment();
    if (!appointment) {
      return;
    }

    this.dialog
      .open(ConfirmDialog, {
        data: {
          title: 'Cancelar solicitação',
          message: 'Tem certeza que deseja cancelar este atendimento?',
          confirmLabel: 'Cancelar atendimento',
          destructive: true,
        },
      })
      .afterClosed()
      .subscribe((confirmed: boolean | undefined) => {
        if (!confirmed) {
          return;
        }
        this.cancelling.set(true);
        this.appointmentService.cancel(appointment.id).subscribe({
          next: (updated) => {
            this.pollSubscription?.unsubscribe();
            this.appointment.set(updated);
            this.cancelling.set(false);
          },
          error: () => {
            this.cancelling.set(false);
            this.snackBar.open('Não foi possível cancelar. Tente novamente.', 'Fechar', {
              duration: 5000,
            });
          },
        });
      });
  }

  private startPolling(id: string): void {
    this.pollSubscription = timer(0, POLL_INTERVAL_MS)
      .pipe(switchMap(() => this.appointmentService.get(id)))
      .subscribe({
        next: (appointment) => {
          const isFirstLoad = !this.appointment();
          this.loading.set(false);
          this.appointment.set(appointment);
          if (isFirstLoad) {
            this.petService.get(appointment.pet_id).subscribe({ next: (pet) => this.pet.set(pet) });
          }
          if (TERMINAL_STATUSES.includes(appointment.status)) {
            this.pollSubscription?.unsubscribe();
          }
        },
        error: () => {
          this.loading.set(false);
          this.notFound.set(true);
          this.pollSubscription?.unsubscribe();
        },
      });
  }
}
