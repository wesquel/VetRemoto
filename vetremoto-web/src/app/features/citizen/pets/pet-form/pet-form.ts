import { Component, effect, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs/operators';
import { HttpErrorResponse } from '@angular/common/http';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { PetService } from '../pet.service';
import {
  PetDuplicateSuspectedResponse,
  PetResponse,
  PetSex,
  PetSize,
  PetSpecies,
} from '../../../../shared/models/pet.model';
import { ErrorResponse } from '../../../../shared/models/api-response.model';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { PetAvatar } from '../../../../shared/components/pet-avatar/pet-avatar';
import { DuplicatePetDialog } from '../../../../shared/components/duplicate-pet-dialog/duplicate-pet-dialog';
import { DsInput } from '../../../../shared/ui/input/ds-input';
import { DsSelect, DsSelectOption } from '../../../../shared/ui/select/ds-select';
import { DsButton } from '../../../../shared/ui/button/ds-button';

const SPECIES_OPTIONS: DsSelectOption[] = [
  { value: 'dog', label: 'Cachorro' },
  { value: 'cat', label: 'Gato' },
];

const SEX_OPTIONS: DsSelectOption[] = [
  { value: '', label: 'Não informado' },
  { value: 'male', label: 'Macho' },
  { value: 'female', label: 'Fêmea' },
  { value: 'unknown', label: 'Não sei' },
];

const SIZE_OPTIONS: DsSelectOption[] = [
  { value: '', label: 'Não informado' },
  { value: 'pequeno', label: 'Pequeno' },
  { value: 'medio', label: 'Médio' },
  { value: 'grande', label: 'Grande' },
];

@Component({
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatProgressBarModule,
    PageHeader,
    PetAvatar,
    DsInput,
    DsSelect,
    DsButton,
  ],
  selector: 'app-pet-form',
  styleUrl: './pet-form.scss',
  templateUrl: './pet-form.html',
})
export class PetForm {
  private readonly fb = inject(FormBuilder);
  private readonly petService = inject(PetService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly speciesOptions = SPECIES_OPTIONS;
  protected readonly sexOptions = SEX_OPTIONS;
  protected readonly sizeOptions = SIZE_OPTIONS;

  protected readonly petId = toSignal(
    this.route.paramMap.pipe(map((params) => params.get('id'))),
    { initialValue: this.route.snapshot.paramMap.get('id') },
  );

  protected readonly currentPet = signal<PetResponse | null>(null);
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly uploadingPhoto = signal(false);

  protected readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
    species: ['dog' as PetSpecies, [Validators.required]],
    breed: ['', [Validators.maxLength(100)]],
    sex: ['' as PetSex | '', []],
    birthDateApprox: [''],
    weightKg: [null as number | null, [Validators.min(0), Validators.max(120)]],
    size: ['' as PetSize | '', []],
    microchip: ['', [Validators.maxLength(40)]],
  });

  constructor() {
    effect(() => {
      const id = this.petId();
      if (id) {
        this.loadPet(id);
      }
    });
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    const raw = this.form.getRawValue();
    const id = this.petId();

    const commonFields = {
      name: raw.name,
      breed: raw.breed || undefined,
      sex: raw.sex || undefined,
      birth_date_approx: raw.birthDateApprox || undefined,
      weight_kg: raw.weightKg ?? undefined,
      size: raw.size || undefined,
      microchip: raw.microchip || undefined,
    };

    const request$ = id
      ? this.petService.update(id, commonFields)
      : this.petService.create({ ...commonFields, species: raw.species });

    request$.subscribe({
      next: () => {
        this.saving.set(false);
        this.snackBar.open(id ? 'Pet atualizado.' : 'Pet cadastrado.', 'Fechar', { duration: 4000 });
        this.router.navigateByUrl('/cidadao/pets');
      },
      error: (error: unknown) => {
        this.saving.set(false);
        if (!id && error instanceof HttpErrorResponse && error.status === 409) {
          this.dialog.open(DuplicatePetDialog, { data: error.error as PetDuplicateSuspectedResponse });
          return;
        }
        this.showError(error);
      },
    });
  }

  protected onPhotoSelected(event: Event): void {
    const id = this.petId();
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!id || !file) {
      return;
    }

    this.uploadingPhoto.set(true);
    this.petService.uploadPhoto(id, file).subscribe({
      next: (pet) => {
        this.currentPet.set(pet);
        this.uploadingPhoto.set(false);
        this.snackBar.open('Foto atualizada.', 'Fechar', { duration: 3000 });
      },
      error: (error: unknown) => {
        this.uploadingPhoto.set(false);
        this.showError(error);
      },
    });
  }

  private loadPet(id: string): void {
    this.loading.set(true);
    this.petService.get(id).subscribe({
      next: (pet) => {
        this.currentPet.set(pet);
        this.form.patchValue({
          name: pet.name,
          species: pet.species,
          breed: pet.breed ?? '',
          sex: (pet.sex as PetSex) ?? '',
          birthDateApprox: pet.birth_date_approx ?? '',
          weightKg: pet.weight_kg ?? null,
          size: (pet.size as PetSize) ?? '',
          microchip: pet.microchip ?? '',
        });
        this.form.controls.species.disable();
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.showError(error);
      },
    });
  }

  private showError(error: unknown): void {
    const message =
      error instanceof HttpErrorResponse && (error.error as ErrorResponse | null)?.message
        ? (error.error as ErrorResponse).message
        : 'Não foi possível completar a ação. Tente novamente.';
    this.snackBar.open(message, 'Fechar', { duration: 5000 });
  }
}
