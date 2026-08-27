import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../shared/models/api-response.model';
import { TenantSummaryResponse } from '../../../shared/models/tenant.model';

/** `GET /api/v1/tenants` — só `platform_admin`. */
@Injectable({ providedIn: 'root' })
export class TenantService {
  private readonly http = inject(HttpClient);

  list(): Observable<TenantSummaryResponse[]> {
    return this.http
      .get<ApiResponse<TenantSummaryResponse[]>>(`${environment.apiUrl}/tenants`)
      .pipe(map((res) => res.data));
  }
}
