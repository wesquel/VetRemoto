import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import axe from 'axe-core';
import { PetList } from './pet-list';
import { PetService } from '../pet.service';
import { PetResponse } from '../../../../shared/models/pet.model';
import { PageResponse } from '../../../../shared/models/api-response.model';

describe('PetList', () => {
  let fixture: ComponentFixture<PetList>;

  function makePage(pets: PetResponse[]): PageResponse<PetResponse> {
    return { data: pets, meta: { page: 0, size: 20, total_elements: pets.length, total_pages: 1 } };
  }

  it('shows the empty state when there are no pets', async () => {
    const petServiceStub = { list: () => of(makePage([])) };

    await TestBed.configureTestingModule({
      imports: [PetList],
      providers: [provideRouter([]), { provide: PetService, useValue: petServiceStub }],
    }).compileComponents();

    fixture = TestBed.createComponent(PetList);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Nenhum pet cadastrado ainda');
  });

  it('renders a card per pet when there are results', async () => {
    const pet: PetResponse = {
      id: '1',
      tutor_id: 't1',
      name: 'Rex',
      species: 'dog',
      status: 'active',
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
    };
    const petServiceStub = { list: () => of(makePage([pet])) };

    await TestBed.configureTestingModule({
      imports: [PetList],
      providers: [provideRouter([]), { provide: PetService, useValue: petServiceStub }],
    }).compileComponents();

    fixture = TestBed.createComponent(PetList);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Rex');
  });

  it('has no automatically detectable accessibility violations (axe-core)', async () => {
    const pet: PetResponse = {
      id: '1',
      tutor_id: 't1',
      name: 'Rex',
      species: 'dog',
      status: 'active',
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
    };
    const petServiceStub = { list: () => of(makePage([pet])) };

    await TestBed.configureTestingModule({
      imports: [PetList],
      providers: [provideRouter([]), { provide: PetService, useValue: petServiceStub }],
    }).compileComponents();

    fixture = TestBed.createComponent(PetList);
    fixture.detectChanges();

    const results = await axe.run(fixture.nativeElement);
    expect(results.violations).toEqual([]);
  });
});
