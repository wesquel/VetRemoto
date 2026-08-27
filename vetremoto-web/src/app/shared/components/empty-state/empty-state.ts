import { Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

/**
 * Estado vazio padrão para listagens sem resultado (ex.: "nenhum pet
 * cadastrado ainda", "nenhuma solicitação pendente"). Ação opcional via
 * `<ng-content select="[emptyStateAction]">` (ex.: botão "Cadastrar pet").
 */
@Component({
  imports: [MatIconModule],
  selector: 'app-empty-state',
  styleUrl: './empty-state.scss',
  templateUrl: './empty-state.html',
})
export class EmptyState {
  readonly icon = input('inbox');
  readonly title = input.required<string>();
  readonly message = input<string>();
}
