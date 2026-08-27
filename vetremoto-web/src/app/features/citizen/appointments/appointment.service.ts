import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import { ApiResponse, PageResponse } from '../../../shared/models/api-response.model';
import {
  AppointmentResponse,
  CreateAppointmentRequest,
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

  list(page = 0, size = 20): Observable<PageResponse<AppointmentResponse>> {
    return this.http.get<PageResponse<AppointmentResponse>>(this.baseUrl, {
      params: { page: String(page), size: String(size) },
    });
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
}
