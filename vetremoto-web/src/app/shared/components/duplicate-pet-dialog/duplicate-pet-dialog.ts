import { Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { PetAvatar } from '../pet-avatar/pet-avatar';
import { PetSpeciesPipe } from '../../pipes/pet-species.pipe';
import { PetDuplicateSuspectedResponse } from '../../models/pet.model';

/**
 * Exibida quando `POST /pets` responde `409` com
 * `PetDuplicateSuspectedResponse{message, candidates: PetResponse[]}`. Não
 * existe forma de forçar a criação a partir daqui — o backend não tem
 * `?confirm_duplicate=true` nem equivalente; o tutor precisa fechar o
 * diálogo e mudar algo no formulário (nome, data de nascimento) antes de
 * tentar de novo.
 */
@Component({
  imports: [MatDialogModule, MatButtonModule, PetAvatar, PetSpeciesPipe],
  selector: 'app-duplicate-pet-dialog',
  styleUrl: './duplicate-pet-dialog.scss',
  templateUrl: './duplicate-pet-dialog.html',
})
export class DuplicatePetDialog {
  protected readonly data = inject<PetDuplicateSuspectedResponse>(MAT_DIALOG_DATA);
}
