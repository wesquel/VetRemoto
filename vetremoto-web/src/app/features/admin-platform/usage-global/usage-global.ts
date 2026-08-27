import { Component, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { UsageGlobalService } from './usage-global.service';
import { GlobalUsageResponse } from '../../../shared/models/billing.model';
import { PageHeader } from '../../../shared/components/page-header/page-header';

/** `history` do backend é sempre array vazio nesta versão — sem série histórica real, não monta gráfico de tendência. */
@Component({
  imports: [DecimalPipe, MatCardModule, MatProgressBarModule, PageHeader],
  selector: 'app-usage-global',
  styleUrl: './usage-global.scss',
  templateUrl: './usage-global.html',
})
export class UsageGlobal {
  private readonly usageGlobalService = inject(UsageGlobalService);

  protected readonly usage = signal<GlobalUsageResponse | null>(null);
  protected readonly loading = signal(true);

  constructor() {
    this.usageGlobalService.get().subscribe({
      next: (usage) => {
        this.usage.set(usage);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
