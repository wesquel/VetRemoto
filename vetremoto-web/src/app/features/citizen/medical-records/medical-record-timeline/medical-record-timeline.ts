import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MedicalRecordService } from '../medical-record.service';
import { PetService } from '../../pets/pet.service';
import { MedicalRecordSummary } from '../../../../shared/models/medical-record.model';
import { PetResponse } from '../../../../shared/models/pet.model';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { EmptyState } from '../../../../shared/components/empty-state/empty-state';
import { DateBrPipe } from '../../../../shared/pipes/date-br.pipe';

@Component({
  imports: [
    MatCardModule,
    MatPaginatorModule,
    MatProgressBarModule,
    PageHeader,
    EmptyState,
    DateBrPipe,
  ],
  selector: 'app-medical-record-timeline',
  styleUrl: './medical-record-timeline.scss',
  templateUrl: './medical-record-timeline.html',
})
export class MedicalRecordTimeline {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly medicalRecordService = inject(MedicalRecordService);
  private readonly petService = inject(PetService);

  private readonly petId = this.route.snapshot.paramMap.get('petId') ?? '';

  protected readonly pet = signal<PetResponse | null>(null);
  protected readonly records = signal<MedicalRecordSummary[]>([]);
  protected readonly loading = signal(true);
  protected readonly pageIndex = signal(0);
  protected readonly pageSize = signal(10);
  protected readonly totalElements = signal(0);

  constructor() {
    this.petService.get(this.petId).subscribe({ next: (pet) => this.pet.set(pet) });
    this.loadTimeline();
  }

  protected onPageChange(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
    this.loadTimeline();
  }

  protected openDetail(record: MedicalRecordSummary): void {
    this.router.navigate(['/cidadao/prontuarios', record.id]);
  }

  private loadTimeline(): void {
    this.loading.set(true);
    this.medicalRecordService.timeline(this.petId, this.pageIndex(), this.pageSize()).subscribe({
      next: (page) => {
        this.records.set(page.data);
        this.totalElements.set(page.meta.total_elements);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
