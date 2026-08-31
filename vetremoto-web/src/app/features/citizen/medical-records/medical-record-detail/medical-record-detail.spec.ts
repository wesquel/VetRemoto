import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { of } from 'rxjs';
import { MedicalRecordDetail } from './medical-record-detail';
import { MedicalRecordService } from '../medical-record.service';
import { MedicalRecordResponse, PrescriptionResponse } from '../../../../shared/models/medical-record.model';

describe('MedicalRecordDetail', () => {
  it('renders the record fields and its prescriptions', async () => {
    const record: MedicalRecordResponse = {
      id: 'mr1',
      tenant_id: 't1',
      pet_id: 'p1',
      consultation_id: 'c1',
      vet_id: 'v1',
      queixa: 'Claudicação',
      conduta: 'Repouso',
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
    };
    const prescription: PrescriptionResponse = {
      id: 'rx1',
      medical_record_id: 'mr1',
      issued_by: 'v1',
      items: [{ id: 'i1', medication: 'Meloxicam', sort_order: 0 }],
      notes: null,
      pdf_status: 'ready',
      created_at: '2026-01-01T00:00:00Z',
    };

    await TestBed.configureTestingModule({
      imports: [MedicalRecordDetail],
      providers: [
        {
          provide: MedicalRecordService,
          useValue: { get: () => of(record), listPrescriptions: () => of([prescription]) },
        },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: 'mr1' }) } } },
      ],
    }).compileComponents();

    const fixture: ComponentFixture<MedicalRecordDetail> = TestBed.createComponent(MedicalRecordDetail);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Claudicação');
    expect(fixture.nativeElement.textContent).toContain('Meloxicam');
  });
});
