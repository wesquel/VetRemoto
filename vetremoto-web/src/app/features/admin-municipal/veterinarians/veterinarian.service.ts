import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import { ApiResponse, PageResponse } from '../../../shared/models/api-response.model';
import {
  CreateVeterinarianRequest,
  UpdateVeterinarianByAdminRequest,
  UpdateVeterinarianSelfRequest,
  VeterinarianAdminResponse,
  VeterinarianSelfResponse,
} from '../../../shared/models/veterinarian.model';

/**
 * Chamadas HTTP de `/api/v1/veterinarians`. `create`/`list`/`get`/`updateByAdmin`
 * são só `municipal_admin`/`municipal_manager` (cadastro do médico pela prefeitura);
 * `getSelf`/`updateSelf` são só `veterinarian` (auto-edição limitada no próprio
 * perfil) — consumido pela tela de Perfil (`citizen/profile`), reusada pelo vet.
 */
@Injectable({ providedIn: 'root' })
export class VeterinarianService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/veterinarians`;

  list(page = 0, size = 50, sort?: string): Observable<PageResponse<VeterinarianAdminResponse>> {
    const params: Record<string, string> = { page: String(page), size: String(size) };
    if (sort) params['sort'] = sort;
    return this.http.get<PageResponse<VeterinarianAdminResponse>>(this.baseUrl, { params });
  }

  get(id: string): Observable<VeterinarianAdminResponse> {
    return this.http
      .get<ApiResponse<VeterinarianAdminResponse>>(`${this.baseUrl}/${id}`)
      .pipe(map((res) => res.data));
  }

  /** Requer header Idempotency-Key (gerado automaticamente pelo interceptor). */
  create(request: CreateVeterinarianRequest): Observable<VeterinarianAdminResponse> {
    return this.http
      .post<ApiResponse<VeterinarianAdminResponse>>(this.baseUrl, request)
      .pipe(map((res) => res.data));
  }

  updateByAdmin(id: string, request: UpdateVeterinarianByAdminRequest): Observable<VeterinarianAdminResponse> {
    return this.http
      .patch<ApiResponse<VeterinarianAdminResponse>>(`${this.baseUrl}/${id}`, request)
      .pipe(map((res) => res.data));
  }

  getSelf(): Observable<VeterinarianSelfResponse> {
    return this.http
      .get<ApiResponse<VeterinarianSelfResponse>>(`${this.baseUrl}/me`)
      .pipe(map((res) => res.data));
  }

  updateSelf(request: UpdateVeterinarianSelfRequest): Observable<VeterinarianSelfResponse> {
    return this.http
      .patch<ApiResponse<VeterinarianSelfResponse>>(`${this.baseUrl}/me`, request)
      .pipe(map((res) => res.data));
  }
}
