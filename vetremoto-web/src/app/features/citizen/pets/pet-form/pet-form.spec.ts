import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, ActivatedRoute, convertToParamMap } from '@angular/router';
import { of } from 'rxjs';
import { PetForm } from './pet-form';
import { PetService } from '../pet.service';
import { PetResponse } from '../../../../shared/models/pet.model';

describe('PetForm', () => {
  it('renders the "new pet" title when there is no id in the route', async () => {
    await TestBed.configureTestingModule({
      imports: [PetForm],
      providers: [provideRouter([]), { provide: PetService, useValue: {} }],
    }).compileComponents();

    const fixture: ComponentFixture<PetForm> = TestBed.createComponent(PetForm);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Novo pet');
  });

  it('loads and pre-fills the pet when editing an existing one', async () => {
    const pet: PetResponse = {
      id: '123',
      tutor_id: 't1',
      name: 'Rex',
      species: 'dog',
      status: 'active',
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
    };
    const paramMap = convertToParamMap({ id: '123' });

    await TestBed.configureTestingModule({
      imports: [PetForm],
      providers: [
        provideRouter([]),
        { provide: PetService, useValue: { get: () => of(pet) } },
        {
          provide: ActivatedRoute,
          useValue: { paramMap: of(paramMap), snapshot: { paramMap } },
        },
      ],
    }).compileComponents();

    const fixture: ComponentFixture<PetForm> = TestBed.createComponent(PetForm);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Editar pet');
    const nameInput: HTMLInputElement = fixture.nativeElement.querySelector('input[formcontrolname="name"]');
    expect(nameInput.value).toBe('Rex');
  });
});
