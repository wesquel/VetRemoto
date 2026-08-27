import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { DuplicatePetDialog } from './duplicate-pet-dialog';
import { PetDuplicateSuspectedResponse } from '../../models/pet.model';

describe('DuplicatePetDialog', () => {
  let fixture: ComponentFixture<DuplicatePetDialog>;

  beforeEach(async () => {
    const data: PetDuplicateSuspectedResponse = {
      message: 'Já existe um pet parecido cadastrado.',
      candidates: [
        {
          id: '1',
          tutor_id: 't1',
          name: 'Rex',
          species: 'dog',
          status: 'active',
          created_at: '2026-01-01T00:00:00Z',
          updated_at: '2026-01-01T00:00:00Z',
        },
      ],
    };

    await TestBed.configureTestingModule({
      imports: [DuplicatePetDialog],
      providers: [
        { provide: MatDialogRef, useValue: {} },
        { provide: MAT_DIALOG_DATA, useValue: data },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(DuplicatePetDialog);
    fixture.detectChanges();
  });

  it('should create and render the candidate name', () => {
    expect(fixture.nativeElement.textContent).toContain('Rex');
  });
});
