import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../shared/models/api-response.model';
import {
  AuditAction,
  AuditExportResponse,
  AuditLogCursorPage,
  AuditLogDetailResponse,
  CreateAuditExportRequest,
} from '../../../shared/models/audit.model';

export interface AuditLogFilters {
  tenantId?: string;
  actorId?: string;
  action?: AuditAction;
  resourceType?: string;
  resourceId?: string;
  dateFrom?: string;
  dateTo?: string;
}

/**
 * Chamadas HTTP de `/api/v1/audit-logs` — só `auditor`/`platform_admin`.
 * Paginação por **cursor**, não `page`/`size` — cada página devolve
 * `next_cursor`, que o cliente manda de volta pra pedir a próxima.
 */
@Injectable({ providedIn: 'root' })
export class AuditLogService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/audit-logs`;

  list(filters: AuditLogFilters, cursor?: string): Observable<AuditLogCursorPage> {
    let params = new HttpParams();
    if (filters.tenantId) params = params.set('tenantId', filters.tenantId);
    if (filters.actorId) params = params.set('actorId', filters.actorId);
    if (filters.action) params = params.set('action', filters.action);
    if (filters.resourceType) params = params.set('resourceType', filters.resourceType);
    if (filters.resourceId) params = params.set('resourceId', filters.resourceId);
    if (filters.dateFrom) params = params.set('dateFrom', filters.dateFrom);
    if (filters.dateTo) params = params.set('dateTo', filters.dateTo);
    if (cursor) params = params.set('cursor', cursor);

    return this.http.get<AuditLogCursorPage>(this.baseUrl, { params });
  }

  getById(id: string): Observable<AuditLogDetailResponse> {
    return this.http
      .get<ApiResponse<AuditLogDetailResponse>>(`${this.baseUrl}/${id}`)
      .pipe(map((res) => res.data));
  }

  export(request: CreateAuditExportRequest): Observable<AuditExportResponse> {
    return this.http
      .post<ApiResponse<AuditExportResponse>>(`${this.baseUrl}/exports`, request)
      .pipe(map((res) => res.data));
  }

  getExportStatus(id: string): Observable<AuditExportResponse> {
    return this.http
      .get<ApiResponse<AuditExportResponse>>(`${this.baseUrl}/exports/${id}`)
      .pipe(map((res) => res.data));
  }
}
