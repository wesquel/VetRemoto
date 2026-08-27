import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { ApiResponse, PageResponse } from '../../shared/models/api-response.model';
import {
  ConsentResponse,
  CreateConsentRequest,
  CreateDataSubjectRequestRequest,
  DataSubjectRequestResponse,
  UpdateDataSubjectRequestRequest,
} from '../../shared/models/lgpd.model';

/**
 * Chamadas HTTP de `/api/v1/consents` e `/api/v1/data-subject-requests`.
 * `listDataSubjectRequests`/`resolve` são consumidos tanto pelo cidadão
 * (lista só as próprias) quanto pelo `municipal_admin` (lista o tenant
 * inteiro e resolve) — o backend decide o escopo pelo papel do token, o
 * cliente só chama o mesmo endpoint. Fica em `core/` porque o gate de
 * consentimento obrigatório (Fase 6) o usa pra qualquer perfil autenticado,
 * não só o cidadão.
 */
@Injectable({ providedIn: 'root' })
export class LgpdService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  listConsents(): Observable<ConsentResponse[]> {
    return this.http
      .get<ApiResponse<ConsentResponse[]>>(`${this.baseUrl}/consents`)
      .pipe(map((res) => res.data));
  }

  createConsent(request: CreateConsentRequest): Observable<ConsentResponse> {
    return this.http
      .post<ApiResponse<ConsentResponse>>(`${this.baseUrl}/consents`, request)
      .pipe(map((res) => res.data));
  }

  listDataSubjectRequests(page = 0, size = 20): Observable<PageResponse<DataSubjectRequestResponse>> {
    return this.http.get<PageResponse<DataSubjectRequestResponse>>(
      `${this.baseUrl}/data-subject-requests`,
      { params: { page: String(page), size: String(size) } },
    );
  }

  createDataSubjectRequest(request: CreateDataSubjectRequestRequest): Observable<DataSubjectRequestResponse> {
    return this.http
      .post<ApiResponse<DataSubjectRequestResponse>>(`${this.baseUrl}/data-subject-requests`, request)
      .pipe(map((res) => res.data));
  }

  /** `PATCH /data-subject-requests/{id}/resolve` — só `municipal_admin`/`platform_admin`. */
  resolveDataSubjectRequest(
    id: string,
    request: UpdateDataSubjectRequestRequest,
  ): Observable<DataSubjectRequestResponse> {
    return this.http
      .patch<ApiResponse<DataSubjectRequestResponse>>(`${this.baseUrl}/data-subject-requests/${id}/resolve`, request)
      .pipe(map((res) => res.data));
  }
}
