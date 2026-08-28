import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import { ApiResponse, PageResponse } from '../../../shared/models/api-response.model';
import { CreatePetRequest, PetResponse, UpdatePetRequest } from '../../../shared/models/pet.model';

/**
 * Chamadas HTTP de `/api/v1/pets`. `GET /pets` devolve `PageResponse<T>` sem
 * envelope `ApiResponse` (confirmado contra o backend real) — os demais
 * endpoints devolvem `ApiResponse<T>` normalmente.
 */
@Injectable({ providedIn: 'root' })
export class PetService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/pets`;

  list(page = 0, size = 20, sort?: string): Observable<PageResponse<PetResponse>> {
    const params: Record<string, string> = { page: String(page), size: String(size) };
    if (sort) params['sort'] = sort;
    return this.http.get<PageResponse<PetResponse>>(this.baseUrl, { params });
  }

  get(id: string): Observable<PetResponse> {
    return this.http
      .get<ApiResponse<PetResponse>>(`${this.baseUrl}/${id}`)
      .pipe(map((res) => res.data));
  }

  create(request: CreatePetRequest): Observable<PetResponse> {
    return this.http
      .post<ApiResponse<PetResponse>>(this.baseUrl, request)
      .pipe(map((res) => res.data));
  }

  update(id: string, request: UpdatePetRequest): Observable<PetResponse> {
    return this.http
      .patch<ApiResponse<PetResponse>>(`${this.baseUrl}/${id}`, request)
      .pipe(map((res) => res.data));
  }

  deactivate(id: string): Observable<void> {
    return this.http
      .delete<ApiResponse<void>>(`${this.baseUrl}/${id}`)
      .pipe(map(() => undefined));
  }

  uploadPhoto(id: string, file: File): Observable<PetResponse> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http
      .post<ApiResponse<PetResponse>>(`${this.baseUrl}/${id}/photo`, formData)
      .pipe(map((res) => res.data));
  }
}
