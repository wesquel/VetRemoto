import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MedicalRecordService } from '../medical-record.service';
import { MedicalRecordResponse, PrescriptionResponse } from '../../../../shared/models/medical-record.model';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { DateBrPipe } from '../../../../shared/pipes/date-br.pipe';

/**
 * Ambiente local usa `LocalFileStorageService`, que devolve URLs no esquema
 * `local-dev://...` — nunca abrível pelo navegador (ver
 * `debitos-tecnicos.md`). Em vez de simplesmente deixar o link quebrado,
 * chamamos a API normalmente (que já funciona de verdade) e só avisamos o
 * motivo quando a URL resultante não é utilizável neste ambiente.
 */
@Component({
  imports: [MatCardModule, MatButtonModule, MatIconModule, MatProgressBarModule, PageHeader, DateBrPipe],
  selector: 'app-medical-record-detail',
  styleUrl: './medical-record-detail.scss',
  templateUrl: './medical-record-detail.html',
})
export class MedicalRecordDetail {
  private readonly route = inject(ActivatedRoute);
  private readonly medicalRecordService = inject(MedicalRecordService);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly record = signal<MedicalRecordResponse | null>(null);
  protected readonly prescriptions = signal<PrescriptionResponse[]>([]);
  protected readonly loading = signal(true);
  protected readonly downloadingId = signal<string | null>(null);

  constructor() {
    const id = this.route.snapshot.paramMap.get('id') ?? '';

    this.medicalRecordService.get(id).subscribe({
      next: (record) => {
        this.record.set(record);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });

    this.medicalRecordService.listPrescriptions(id).subscribe({
      next: (prescriptions) => this.prescriptions.set(prescriptions),
    });
  }

  protected downloadPrescription(prescription: PrescriptionResponse): void {
    this.downloadingId.set(prescription.id);
    this.medicalRecordService.getPrescriptionPdf(prescription.id).subscribe({
      next: (pdf) => {
        this.downloadingId.set(null);
        if (pdf.file_url.startsWith('local-dev://')) {
          this.snackBar.open(
            'Download de PDF só funciona em produção — este ambiente ainda usa armazenamento local de teste.',
            'Fechar',
            { duration: 6000 },
          );
          return;
        }
        window.open(pdf.file_url, '_blank');
      },
      error: () => {
        this.downloadingId.set(null);
        this.snackBar.open('Não foi possível gerar o PDF da receita.', 'Fechar', { duration: 5000 });
      },
    });
  }
}
