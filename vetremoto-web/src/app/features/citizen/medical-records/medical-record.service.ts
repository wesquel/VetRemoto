import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import { ApiResponse, PageResponse } from '../../../shared/models/api-response.model';
import {
  CreateMedicalRecordRequest,
  CreatePrescriptionRequest,
  MedicalRecordResponse,
  MedicalRecordSummary,
  PrescriptionPdfResponse,
  PrescriptionResponse,
  UpdateMedicalRecordRequest,
} from '../../../shared/models/medical-record.model';

/**
 * Chamadas HTTP de `/api/v1/pets/{petId}/medical-records`,
 * `/api/v1/medical-records/{id}` e `/api/v1/prescriptions/{id}/pdf`.
 * Consumido tanto pelo cidadão (só leitura) quanto pelo veterinário
 * (`create`/`update`/`createPrescription`, Fase 4B) — mesmo recurso de
 * backend, sem necessidade de duas cópias do serviço.
 */
@Injectable({ providedIn: 'root' })
export class MedicalRecordService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  timeline(petId: string, page = 0, size = 20): Observable<PageResponse<MedicalRecordSummary>> {
    return this.http.get<PageResponse<MedicalRecordSummary>>(
      `${this.baseUrl}/pets/${petId}/medical-records`,
      { params: { page: String(page), size: String(size) } },
    );
  }

  get(id: string): Observable<MedicalRecordResponse> {
    return this.http
      .get<ApiResponse<MedicalRecordResponse>>(`${this.baseUrl}/medical-records/${id}`)
      .pipe(map((res) => res.data));
  }

  /** `GET /medical-records/by-consultation/{id}` — recupera o prontuário depois de um F5 no meio do atendimento. */
  getByConsultation(consultationId: string): Observable<MedicalRecordResponse> {
    return this.http
      .get<ApiResponse<MedicalRecordResponse>>(`${this.baseUrl}/medical-records/by-consultation/${consultationId}`)
      .pipe(map((res) => res.data));
  }

  listPrescriptions(medicalRecordId: string): Observable<PrescriptionResponse[]> {
    return this.http
      .get<ApiResponse<PrescriptionResponse[]>>(`${this.baseUrl}/medical-records/${medicalRecordId}/prescriptions`)
      .pipe(map((res) => res.data));
  }

  getPrescriptionPdf(prescriptionId: string): Observable<PrescriptionPdfResponse> {
    return this.http
      .get<ApiResponse<PrescriptionPdfResponse>>(`${this.baseUrl}/prescriptions/${prescriptionId}/pdf`)
      .pipe(map((res) => res.data));
  }

  /** `POST /medical-records` — só `veterinarian`. `409` se já existe prontuário para a `consultation_id`. */
  create(request: CreateMedicalRecordRequest): Observable<MedicalRecordResponse> {
    return this.http
      .post<ApiResponse<MedicalRecordResponse>>(`${this.baseUrl}/medical-records`, request)
      .pipe(map((res) => res.data));
  }

  /** `PATCH /medical-records/{id}` — só `veterinarian`. `422` se a consultation já foi encerrada. */
  update(id: string, request: UpdateMedicalRecordRequest): Observable<MedicalRecordResponse> {
    return this.http
      .patch<ApiResponse<MedicalRecordResponse>>(`${this.baseUrl}/medical-records/${id}`, request)
      .pipe(map((res) => res.data));
  }

  /** `POST /medical-records/{id}/prescriptions` — só `veterinarian`, requer `Idempotency-Key`. */
  createPrescription(medicalRecordId: string, request: CreatePrescriptionRequest): Observable<PrescriptionResponse> {
    return this.http
      .post<ApiResponse<PrescriptionResponse>>(
        `${this.baseUrl}/medical-records/${medicalRecordId}/prescriptions`,
        request,
      )
      .pipe(map((res) => res.data));
  }
}
