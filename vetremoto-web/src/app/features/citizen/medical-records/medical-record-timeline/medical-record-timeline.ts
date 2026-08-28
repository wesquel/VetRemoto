import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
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
  imports: [MatPaginatorModule, MatProgressBarModule, PageHeader, EmptyState, DateBrPipe],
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

  /**
   * Navega para `/{seção}/prontuarios/:id` — a seção (`cidadao`/`veterinario`) é
   * lida da URL atual em vez de fixa, porque este componente é reaproveitado sob
   * as rotas de ambos os papéis (ver `veterinarian.routes.ts`), cada um com sua
   * própria rota irmã `prontuarios/:id`.
   */
  protected openDetail(record: MedicalRecordSummary): void {
    const section = this.router.url.split('/').filter(Boolean)[0];
    this.router.navigate([`/${section}/prontuarios`, record.id]);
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
