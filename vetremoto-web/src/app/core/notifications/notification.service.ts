import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { ApiResponse, PageResponse } from '../../shared/models/api-response.model';
import { NotificationResponse } from '../../shared/models/notification.model';

/**
 * Chamadas HTTP de `/api/v1/notifications` — acessível a qualquer papel
 * autenticado (sem `@PreAuthorize` no backend). Fica em `core/` (não numa
 * pasta de feature) porque é consumido de forma transversal: pela lista de
 * notificações de cada perfil e pelo badge global do `AppLayout` (Fase 5).
 */
@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/notifications`;

  list(page = 0, size = 20): Observable<PageResponse<NotificationResponse>> {
    return this.http.get<PageResponse<NotificationResponse>>(this.baseUrl, {
      params: { page: String(page), size: String(size) },
    });
  }

  markRead(id: string): Observable<NotificationResponse> {
    return this.http
      .patch<ApiResponse<NotificationResponse>>(`${this.baseUrl}/${id}/read`, {})
      .pipe(map((res) => res.data));
  }
}
