import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

/**
 * Marca do produto (ícone + wordmark "VetRemoto") — reusada no cabeçalho das
 * telas autenticadas (`AppLayout`) e na tela de login (`AuthLayout`) para dar
 * identidade visual única e consistente em todas as fases. `inverted` troca
 * para branco/teal-300 quando o fundo atrás já é escuro (ex.: sidenav);
 * `large` é usado no momento de maior destaque da marca (topo da tela de login).
 * Sempre um link pra `/` — clicar na marca volta pra home, convenção padrão.
 */
@Component({
  imports: [RouterLink],
  selector: 'app-brand-mark',
  styleUrl: './brand-mark.scss',
  templateUrl: './brand-mark.html',
})
export class BrandMark {
  readonly inverted = input(false);
  readonly large = input(false);
}
