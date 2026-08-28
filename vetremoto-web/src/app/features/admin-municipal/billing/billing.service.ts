import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import { ApiResponse, PageResponse } from '../../../shared/models/api-response.model';
import {
  ConsumptionReportResponse,
  ContractResponse,
  CreateConsumptionReportRequest,
  CreateContractRequest,
  InvoiceResponse,
  InvoiceStatus,
  UsageSnapshotResponse,
} from '../../../shared/models/billing.model';

/**
 * Chamadas HTTP de `/api/v1/tenants/{tenantId}/*`. `municipal_admin` só lê
 * (contratos, uso, faturas) — `createContract`/`changeCurrentContract`/
 * `updateInvoiceStatus`/`createConsumptionReport` são exclusivos de
 * `platform_admin` (Fase 4D), consumidos pelo mesmo serviço em vez de uma
 * cópia por perfil.
 */
@Injectable({ providedIn: 'root' })
export class BillingService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/tenants`;

  /** `422` "Nenhum snapshot para o periodo informado" se o job diário ainda não rodou no ambiente. */
  currentUsage(tenantId: string): Observable<UsageSnapshotResponse> {
    return this.http
      .get<ApiResponse<UsageSnapshotResponse>>(`${this.baseUrl}/${tenantId}/usage`)
      .pipe(map((res) => res.data));
  }

  usageHistory(tenantId: string): Observable<UsageSnapshotResponse[]> {
    return this.http
      .get<ApiResponse<UsageSnapshotResponse[]>>(`${this.baseUrl}/${tenantId}/usage/history`)
      .pipe(map((res) => res.data));
  }

  invoices(tenantId: string, page = 0, size = 20, sort?: string): Observable<PageResponse<InvoiceResponse>> {
    const params: Record<string, string> = { page: String(page), size: String(size) };
    if (sort) params['sort'] = sort;
    return this.http.get<PageResponse<InvoiceResponse>>(`${this.baseUrl}/${tenantId}/invoices`, { params });
  }

  contracts(tenantId: string): Observable<ContractResponse[]> {
    return this.http
      .get<ApiResponse<ContractResponse[]>>(`${this.baseUrl}/${tenantId}/contracts`)
      .pipe(map((res) => res.data));
  }

  /** `POST /tenants/{tenantId}/contracts` — só `platform_admin`, requer `Idempotency-Key`. */
  createContract(tenantId: string, request: CreateContractRequest): Observable<ContractResponse> {
    return this.http
      .post<ApiResponse<ContractResponse>>(`${this.baseUrl}/${tenantId}/contracts`, request)
      .pipe(map((res) => res.data));
  }

  /** `PATCH /tenants/{tenantId}/contracts/current` — só `platform_admin` (upgrade/downgrade). */
  changeCurrentContract(tenantId: string, request: CreateContractRequest): Observable<ContractResponse> {
    return this.http
      .patch<ApiResponse<ContractResponse>>(`${this.baseUrl}/${tenantId}/contracts/current`, request)
      .pipe(map((res) => res.data));
  }

  /** `PATCH /tenants/{tenantId}/invoices/{invoiceId}/status` — só `platform_admin`. */
  updateInvoiceStatus(tenantId: string, invoiceId: string, status: InvoiceStatus): Observable<InvoiceResponse> {
    return this.http
      .patch<ApiResponse<InvoiceResponse>>(`${this.baseUrl}/${tenantId}/invoices/${invoiceId}/status`, { status })
      .pipe(map((res) => res.data));
  }

  /** `POST /tenants/{tenantId}/consumption-reports` — só `platform_admin`. Devolve uma lista (1 item, este tenant). */
  createConsumptionReport(
    tenantId: string,
    request: CreateConsumptionReportRequest,
  ): Observable<ConsumptionReportResponse[]> {
    return this.http
      .post<ApiResponse<ConsumptionReportResponse[]>>(`${this.baseUrl}/${tenantId}/consumption-reports`, request)
      .pipe(map((res) => res.data));
  }
}
