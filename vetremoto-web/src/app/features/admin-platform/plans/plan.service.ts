import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../shared/models/api-response.model';
import { CreatePlanRequest, PlanResponse, UpdatePlanRequest } from '../../../shared/models/billing.model';

/**
 * Chamadas HTTP de `/api/v1/plans`. `GET` devolve tudo pro `platform_admin`
 * (`available` + `legacy`) — outros papéis só veem `available` (o backend já
 * filtra, o cliente não precisa fazer nada a mais).
 */
@Injectable({ providedIn: 'root' })
export class PlanService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/plans`;

  list(): Observable<PlanResponse[]> {
    return this.http.get<ApiResponse<PlanResponse[]>>(this.baseUrl).pipe(map((res) => res.data));
  }

  create(request: CreatePlanRequest): Observable<PlanResponse> {
    return this.http
      .post<ApiResponse<PlanResponse>>(this.baseUrl, request)
      .pipe(map((res) => res.data));
  }

  update(id: string, request: UpdatePlanRequest): Observable<PlanResponse> {
    return this.http
      .patch<ApiResponse<PlanResponse>>(`${this.baseUrl}/${id}`, request)
      .pipe(map((res) => res.data));
  }
}
