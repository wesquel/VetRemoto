import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';

/**
 * Placeholder reutilizado por todas as rotas de feature ainda não implementadas
 * (Fases 2+ do roadmap). O título vem de `data.title` na definição da rota.
 */
@Component({
  imports: [],
  selector: 'app-coming-soon',
  styleUrl: './coming-soon.scss',
  templateUrl: './coming-soon.html',
})
export class ComingSoon {
  private readonly route = inject(ActivatedRoute);

  protected readonly title = toSignal(
    this.route.data.pipe(map((data) => (data['title'] as string) ?? 'Página')),
    { initialValue: 'Página' },
  );
}
