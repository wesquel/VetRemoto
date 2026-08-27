import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../shared/models/api-response.model';
import { ConsultationResponse } from '../../../shared/models/consultation.model';

/**
 * `POST /consultations/{appointmentId}/start` e `/end` — só `veterinarian`.
 * `{appointmentId}` é o ID do appointment, não de uma consultation
 * pré-existente (ela é criada na própria chamada de start).
 */
@Injectable({ providedIn: 'root' })
export class ConsultationService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/consultations`;

  start(appointmentId: string): Observable<ConsultationResponse> {
    return this.http
      .post<ApiResponse<ConsultationResponse>>(`${this.baseUrl}/${appointmentId}/start`, {})
      .pipe(map((res) => res.data));
  }

  end(appointmentId: string): Observable<ConsultationResponse> {
    return this.http
      .post<ApiResponse<ConsultationResponse>>(`${this.baseUrl}/${appointmentId}/end`, {})
      .pipe(map((res) => res.data));
  }
}
