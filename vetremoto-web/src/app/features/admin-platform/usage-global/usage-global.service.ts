import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../shared/models/api-response.model';
import { GlobalUsageResponse } from '../../../shared/models/billing.model';

/** `GET /api/v1/usage/global` — só `platform_admin`. */
@Injectable({ providedIn: 'root' })
export class UsageGlobalService {
  private readonly http = inject(HttpClient);

  get(): Observable<GlobalUsageResponse> {
    return this.http
      .get<ApiResponse<GlobalUsageResponse>>(`${environment.apiUrl}/usage/global`)
      .pipe(map((res) => res.data));
  }
}
