import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../shared/models/api-response.model';
import {
  ConsultationResponse,
  CreateMessageRequest,
  MessageResponse,
  VideoCredentialsResponse,
} from '../../../shared/models/consultation.model';
import { AttachmentResponse } from '../../../shared/models/appointment.model';

/**
 * `POST /consultations/{appointmentId}/start` e `/end` — só `veterinarian`.
 * `{appointmentId}` é o ID do appointment, não de uma consultation
 * pré-existente (ela é criada na própria chamada de start). O restante
 * (chat/anexos) é acessível a cidadão dono, vet atribuído ou staff.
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

  /** Único jeito do cidadão (ou qualquer ator com posse do appointment) achar a própria consultation. */
  getByAppointment(appointmentId: string): Observable<ConsultationResponse> {
    return this.http
      .get<ApiResponse<ConsultationResponse>>(`${this.baseUrl}/by-appointment/${appointmentId}`)
      .pipe(map((res) => res.data));
  }

  /**
   * Credenciais de entrada na sala de vídeo (Chime SDK) — vet designado ou
   * cidadão dono, só com a consulta em andamento. Retorna `null` quando o
   * ambiente não tem provedor de vídeo (perfil local do backend).
   */
  videoCredentials(appointmentId: string): Observable<VideoCredentialsResponse | null> {
    return this.http
      .get<ApiResponse<VideoCredentialsResponse | null>>(`${this.baseUrl}/${appointmentId}/video-credentials`)
      .pipe(map((res) => res.data));
  }

  listMessages(consultationId: string): Observable<MessageResponse[]> {
    return this.http
      .get<ApiResponse<MessageResponse[]>>(`${this.baseUrl}/${consultationId}/messages`)
      .pipe(map((res) => res.data));
  }

  sendMessage(consultationId: string, request: CreateMessageRequest): Observable<MessageResponse> {
    return this.http
      .post<ApiResponse<MessageResponse>>(`${this.baseUrl}/${consultationId}/messages`, request)
      .pipe(map((res) => res.data));
  }

  listAttachments(consultationId: string): Observable<AttachmentResponse[]> {
    return this.http
      .get<ApiResponse<AttachmentResponse[]>>(`${this.baseUrl}/${consultationId}/attachments`)
      .pipe(map((res) => res.data));
  }

  uploadAttachment(consultationId: string, file: File): Observable<AttachmentResponse> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http
      .post<ApiResponse<AttachmentResponse>>(`${this.baseUrl}/${consultationId}/attachments`, formData)
      .pipe(map((res) => res.data));
  }
}
