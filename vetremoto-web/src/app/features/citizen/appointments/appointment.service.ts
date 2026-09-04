import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import { ApiResponse, PageResponse } from '../../../shared/models/api-response.model';
import {
  AppointmentResponse,
  AttachmentResponse,
  CreateAppointmentRequest,
  PatientSummary,
  QueueStatusResponse,
} from '../../../shared/models/appointment.model';

/**
 * Chamadas HTTP de `/api/v1/appointments`. `GET /appointments` já vem
 * escopado pelo backend conforme o papel do token (cidadão só vê os
 * próprios) — não existe (nem pode existir) filtro de "meus" no cliente.
 */
@Injectable({ providedIn: 'root' })
export class AppointmentService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/appointments`;

  list(page = 0, size = 20, sort?: string): Observable<PageResponse<AppointmentResponse>> {
    const params: Record<string, string> = { page: String(page), size: String(size) };
    if (sort) params['sort'] = sort;
    return this.http.get<PageResponse<AppointmentResponse>>(this.baseUrl, { params });
  }

  get(id: string): Observable<AppointmentResponse> {
    return this.http
      .get<ApiResponse<AppointmentResponse>>(`${this.baseUrl}/${id}`)
      .pipe(map((res) => res.data));
  }

  create(request: CreateAppointmentRequest): Observable<AppointmentResponse> {
    return this.http
      .post<ApiResponse<AppointmentResponse>>(this.baseUrl, request)
      .pipe(map((res) => res.data));
  }

  cancel(id: string, cancellationReason?: string): Observable<AppointmentResponse> {
    return this.http
      .patch<ApiResponse<AppointmentResponse>>(`${this.baseUrl}/${id}/status`, {
        status: 'cancelled',
        cancellation_reason: cancellationReason,
      })
      .pipe(map((res) => res.data));
  }

  /** `POST /appointments/{id}/assign` — só `veterinarian`, reivindica um item da fila. */
  assign(id: string): Observable<AppointmentResponse> {
    return this.http
      .post<ApiResponse<AppointmentResponse>>(`${this.baseUrl}/${id}/assign`, {})
      .pipe(map((res) => res.data));
  }

  /** `POST /appointments/queue/call-next` — só `veterinarian`. Chama o próximo da fila (FIFO on-demand). */
  callNext(): Observable<AppointmentResponse> {
    return this.http
      .post<ApiResponse<AppointmentResponse>>(`${this.baseUrl}/queue/call-next`, {})
      .pipe(map((res) => res.data));
  }

  /** `POST /appointments/{id}/join` — só `citizen` dono, e só depois de chamado (`awaiting_citizen`). */
  joinCall(id: string): Observable<AppointmentResponse> {
    return this.http
      .post<ApiResponse<AppointmentResponse>>(`${this.baseUrl}/${id}/join`, {})
      .pipe(map((res) => res.data));
  }

  /** `GET /appointments/{id}/queue-status` — posição, pessoas à frente, ETA, vets disponíveis. */
  queueStatus(id: string): Observable<QueueStatusResponse> {
    return this.http
      .get<ApiResponse<QueueStatusResponse>>(`${this.baseUrl}/${id}/queue-status`)
      .pipe(map((res) => res.data));
  }

  /** `POST /appointments/{id}/attachments` — só `citizen`, dono do atendimento. JPEG/PNG/PDF, até 5MB. */
  uploadAttachment(appointmentId: string, file: File): Observable<AttachmentResponse> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http
      .post<ApiResponse<AttachmentResponse>>(`${this.baseUrl}/${appointmentId}/attachments`, formData)
      .pipe(map((res) => res.data));
  }

  /** `GET /appointments/{id}/attachments` — cidadão dono, vet atribuído, ou staff do tenant. */
  listAttachments(appointmentId: string): Observable<AttachmentResponse[]> {
    return this.http
      .get<ApiResponse<AttachmentResponse[]>>(`${this.baseUrl}/${appointmentId}/attachments`)
      .pipe(map((res) => res.data));
  }

  /** `GET /appointments/me/patients` — só `veterinarian`. Pets distintos com atendimento assumido por ele. */
  listMyPatients(): Observable<PatientSummary[]> {
    return this.http
      .get<ApiResponse<PatientSummary[]>>(`${this.baseUrl}/me/patients`)
      .pipe(map((res) => res.data));
  }
}
