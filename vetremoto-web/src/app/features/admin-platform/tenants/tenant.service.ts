import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../shared/models/api-response.model';
import {
  CreateTenantRequest,
  TenantResponse,
  TenantSummaryResponse,
  UpdateTenantRequest,
} from '../../../shared/models/tenant.model';

/** `/api/v1/tenants` — cadastro de municípios, só `platform_admin`. */
@Injectable({ providedIn: 'root' })
export class TenantService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/tenants`;

  list(): Observable<TenantSummaryResponse[]> {
    return this.http.get<ApiResponse<TenantSummaryResponse[]>>(this.baseUrl).pipe(map((res) => res.data));
  }

  getById(id: string): Observable<TenantResponse> {
    return this.http.get<ApiResponse<TenantResponse>>(`${this.baseUrl}/${id}`).pipe(map((res) => res.data));
  }

  create(request: CreateTenantRequest): Observable<TenantResponse> {
    return this.http.post<ApiResponse<TenantResponse>>(this.baseUrl, request).pipe(map((res) => res.data));
  }

  update(id: string, request: UpdateTenantRequest): Observable<TenantResponse> {
    return this.http
      .patch<ApiResponse<TenantResponse>>(`${this.baseUrl}/${id}`, request)
      .pipe(map((res) => res.data));
  }
}
