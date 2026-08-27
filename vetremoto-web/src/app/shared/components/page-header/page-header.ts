import { Component, input } from '@angular/core';

/**
 * Cabeçalho padrão do conteúdo de uma tela (título + subtítulo opcional +
 * ações à direita). Reusado por toda tela de listagem/detalhe das Fases 4A–4D
 * para manter a mesma estrutura visual em vez de cada uma inventar a própria.
 * Ações vão via `<ng-content select="[pageHeaderActions]">` (ex.: botão
 * "Novo pet").
 */
@Component({
  imports: [],
  selector: 'app-page-header',
  styleUrl: './page-header.scss',
  templateUrl: './page-header.html',
})
export class PageHeader {
  readonly title = input.required<string>();
  readonly subtitle = input<string>();
}
