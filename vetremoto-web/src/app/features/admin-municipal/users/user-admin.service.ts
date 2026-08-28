import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import { ApiResponse, PageResponse } from '../../../shared/models/api-response.model';
import {
  CreateUserRequest,
  GrantRoleRequest,
  RoleResponse,
  UpdateUserStatusRequest,
  UserAdminResponse,
} from '../../../shared/models/user-admin.model';

/**
 * Chamadas HTTP de `/api/v1/users` e `/api/v1/roles`. Mesmo endpoint serve tanto
 * a tela da prefeitura (`municipal_admin`/`municipal_manager`, sempre escopado
 * ao próprio tenant) quanto a da plataforma (`platform_admin`, passa `tenantId`
 * pra ver um município ou omite pra ver só staff de escopo global).
 */
@Injectable({ providedIn: 'root' })
export class UserAdminService {
  private readonly http = inject(HttpClient);
  private readonly usersUrl = `${environment.apiUrl}/users`;
  private readonly rolesUrl = `${environment.apiUrl}/roles`;

  list(page = 0, size = 50, tenantId?: string, sort?: string): Observable<PageResponse<UserAdminResponse>> {
    const params: Record<string, string> = { page: String(page), size: String(size) };
    if (tenantId) params['tenantId'] = tenantId;
    if (sort) params['sort'] = sort;
    return this.http.get<PageResponse<UserAdminResponse>>(this.usersUrl, { params });
  }

  get(id: string): Observable<UserAdminResponse> {
    return this.http.get<ApiResponse<UserAdminResponse>>(`${this.usersUrl}/${id}`).pipe(map((res) => res.data));
  }

  /** Requer header Idempotency-Key (gerado automaticamente pelo interceptor). */
  create(request: CreateUserRequest): Observable<UserAdminResponse> {
    return this.http.post<ApiResponse<UserAdminResponse>>(this.usersUrl, request).pipe(map((res) => res.data));
  }

  updateStatus(id: string, request: UpdateUserStatusRequest): Observable<UserAdminResponse> {
    return this.http
      .patch<ApiResponse<UserAdminResponse>>(`${this.usersUrl}/${id}/status`, request)
      .pipe(map((res) => res.data));
  }

  grantRole(id: string, request: GrantRoleRequest): Observable<UserAdminResponse> {
    return this.http
      .post<ApiResponse<UserAdminResponse>>(`${this.usersUrl}/${id}/roles`, request)
      .pipe(map((res) => res.data));
  }

  revokeRole(id: string, roleId: string): Observable<UserAdminResponse> {
    return this.http
      .delete<ApiResponse<UserAdminResponse>>(`${this.usersUrl}/${id}/roles/${roleId}`)
      .pipe(map((res) => res.data));
  }

  listRoles(): Observable<RoleResponse[]> {
    return this.http.get<ApiResponse<RoleResponse[]>>(this.rolesUrl).pipe(map((res) => res.data));
  }
}
