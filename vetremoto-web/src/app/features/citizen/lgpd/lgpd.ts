import { Component, inject, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { LgpdService } from './lgpd.service';
import { ConfirmDialog } from '../../../shared/components/confirm-dialog/confirm-dialog';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { StatusLabelPipe } from '../../../shared/pipes/status-label.pipe';
import { DateBrPipe } from '../../../shared/pipes/date-br.pipe';
import { ConsentResponse, ConsentType, DataSubjectRequestResponse, DsrRequestType } from '../../../shared/models/lgpd.model';

/**
 * Versão "atual" de cada tipo de consentimento — não existe endpoint pra
 * descobrir isso no backend (a versão é uma string livre em
 * `CreateConsentRequest`), então o frontend precisa saber qual é a vigente,
 * como qualquer app real faria com seus próprios termos/política.
 */
const CURRENT_CONSENT_VERSION = '2026-01';

const CONSENT_TYPES: { type: ConsentType; label: string }[] = [
  { type: 'terms_of_use', label: 'Termos de uso' },
  { type: 'privacy_policy', label: 'Política de privacidade' },
  { type: 'video_recording', label: 'Gravação de vídeo nas teleconsultas' },
  { type: 'whatsapp_contact', label: 'Contato via WhatsApp' },
];

const DSR_TYPES: { type: DsrRequestType; label: string; description: string }[] = [
  { type: 'access', label: 'Acessar meus dados', description: 'Receber uma cópia dos seus dados armazenados.' },
  { type: 'correction', label: 'Corrigir meus dados', description: 'Solicitar correção de uma informação incorreta.' },
  { type: 'portability', label: 'Portabilidade', description: 'Exportar seus dados para outro serviço.' },
  { type: 'elimination', label: 'Eliminar meus dados', description: 'Solicitar a exclusão dos seus dados (irreversível).' },
];

@Component({
  imports: [
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatListModule,
    MatProgressBarModule,
    PageHeader,
    StatusLabelPipe,
    DateBrPipe,
  ],
  selector: 'app-lgpd',
  styleUrl: './lgpd.scss',
  templateUrl: './lgpd.html',
})
export class Lgpd {
  private readonly lgpdService = inject(LgpdService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly consentTypes = CONSENT_TYPES;
  protected readonly dsrTypes = DSR_TYPES;
  protected readonly currentVersion = CURRENT_CONSENT_VERSION;

  protected readonly consents = signal<ConsentResponse[]>([]);
  protected readonly dataSubjectRequests = signal<DataSubjectRequestResponse[]>([]);
  protected readonly loading = signal(true);
  protected readonly savingConsent = signal<ConsentType | null>(null);
  protected readonly savingDsr = signal<DsrRequestType | null>(null);

  constructor() {
    this.lgpdService.listConsents().subscribe({
      next: (consents) => {
        this.consents.set(consents);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
    this.lgpdService.listDataSubjectRequests().subscribe({
      next: (page) => this.dataSubjectRequests.set(page.data),
    });
  }

  protected dsrTypeLabel(type: string): string {
    return this.dsrTypes.find((dsrType) => dsrType.type === type)?.label ?? type;
  }

  protected hasAcceptedCurrentVersion(type: ConsentType): boolean {
    return this.consents().some(
      (consent) => consent.consent_type === type && consent.version === this.currentVersion,
    );
  }

  protected acceptConsent(type: ConsentType): void {
    this.savingConsent.set(type);
    this.lgpdService.createConsent({ consent_type: type, version: this.currentVersion }).subscribe({
      next: (consent) => {
        this.consents.update((list) => [...list, consent]);
        this.savingConsent.set(null);
      },
      error: () => {
        this.savingConsent.set(null);
        this.snackBar.open('Não foi possível registrar o consentimento.', 'Fechar', { duration: 5000 });
      },
    });
  }

  protected requestDsr(type: DsrRequestType): void {
    const isDestructive = type === 'elimination';

    const proceed = () => {
      this.savingDsr.set(type);
      this.lgpdService.createDataSubjectRequest({ request_type: type }).subscribe({
        next: (dsr) => {
          this.dataSubjectRequests.update((list) => [dsr, ...list]);
          this.savingDsr.set(null);
          this.snackBar.open('Solicitação registrada.', 'Fechar', { duration: 4000 });
        },
        error: () => {
          this.savingDsr.set(null);
          this.snackBar.open('Não foi possível registrar a solicitação.', 'Fechar', { duration: 5000 });
        },
      });
    };

    if (!isDestructive) {
      proceed();
      return;
    }

    this.dialog
      .open(ConfirmDialog, {
        data: {
          title: 'Eliminar meus dados',
          message:
            'Esta solicitação é irreversível depois de resolvida pela equipe do município. Tem certeza que deseja continuar?',
          confirmLabel: 'Solicitar eliminação',
          destructive: true,
        },
      })
      .afterClosed()
      .subscribe((confirmed: boolean | undefined) => {
        if (confirmed) {
          proceed();
        }
      });
  }
}
