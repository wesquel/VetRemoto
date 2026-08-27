import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { MedicalRecordTimeline } from './medical-record-timeline';
import { MedicalRecordService } from '../medical-record.service';
import { PetService } from '../../pets/pet.service';
import { MedicalRecordSummary } from '../../../../shared/models/medical-record.model';
import { PageResponse } from '../../../../shared/models/api-response.model';
import { PetResponse } from '../../../../shared/models/pet.model';

describe('MedicalRecordTimeline', () => {
  it('shows the empty state when the pet has no medical records yet', async () => {
    const pet: PetResponse = {
      id: 'p1',
      tutor_id: 't1',
      name: 'Rex',
      species: 'dog',
      status: 'active',
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
    };
    const page: PageResponse<MedicalRecordSummary> = {
      data: [],
      meta: { page: 0, size: 10, total_elements: 0, total_pages: 0 },
    };

    await TestBed.configureTestingModule({
      imports: [MedicalRecordTimeline],
      providers: [
        provideRouter([]),
        { provide: MedicalRecordService, useValue: { timeline: () => of(page) } },
        { provide: PetService, useValue: { get: () => of(pet) } },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ petId: 'p1' }) } } },
      ],
    }).compileComponents();

    const fixture: ComponentFixture<MedicalRecordTimeline> = TestBed.createComponent(MedicalRecordTimeline);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Nenhum atendimento registrado ainda');
  });
});
