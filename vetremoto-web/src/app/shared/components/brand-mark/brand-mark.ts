import { Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

/**
 * Marca do produto (ícone + wordmark "VetRemoto") — reusada no cabeçalho das
 * telas autenticadas (`AppLayout`) e na tela de login (`AuthLayout`) para dar
 * identidade visual única e consistente em todas as fases. `inverted` troca
 * para as cores de "on-primary" quando o fundo atrás já é a cor primária
 * (ex.: dentro do `mat-toolbar`); `large` é usado no momento de maior
 * destaque da marca (topo da tela de login).
 */
@Component({
  imports: [MatIconModule],
  selector: 'app-brand-mark',
  styleUrl: './brand-mark.scss',
  templateUrl: './brand-mark.html',
})
export class BrandMark {
  readonly inverted = input(false);
  readonly large = input(false);
}
