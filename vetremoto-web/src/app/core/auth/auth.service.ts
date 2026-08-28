import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { finalize, Observable, of, tap } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../../shared/models/api-response.model';
import {
  LoginRequest,
  LoginResponse,
  MfaConfirmRequest,
  MfaDisableRequest,
  MfaSetupResponse,
  MfaVerifyRequest,
  UserProfileDto,
} from '../../shared/models/auth.model';
import { TokenService } from './token.service';
import { AuthStore } from '../store/auth.store';

/**
 * Chamadas HTTP de `/api/v1/auth/*`. Orquestra `TokenService` (armazenamento)
 * e `AuthStore` (estado global) — os interceptors (`AuthInterceptor`,
 * `RefreshInterceptor`) usam este serviço em vez de duplicar a lógica de
 * salvar tokens.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly tokenService = inject(TokenService);
  private readonly authStore = inject(AuthStore);

  private readonly baseUrl = `${environment.apiUrl}/auth`;

  login(request: LoginRequest): Observable<LoginResponse> {
    this.authStore.setLoading(true);
    return this.http.post<ApiResponse<LoginResponse>>(`${this.baseUrl}/login`, request).pipe(
      map((res) => res.data),
      tap((data) => this.persistTokensIfPresent(data)),
    );
  }

  verifyMfa(request: MfaVerifyRequest): Observable<LoginResponse> {
    this.authStore.setLoading(true);
    return this.http.post<ApiResponse<LoginResponse>>(`${this.baseUrl}/mfa/verify`, request).pipe(
      map((res) => res.data),
      tap((data) => this.persistTokensIfPresent(data)),
    );
  }

  /** Inicia a ativação de MFA — gera segredo TOTP + QR code (mfa_enabled ainda false). */
  setupMfa(): Observable<MfaSetupResponse> {
    return this.http
      .post<ApiResponse<MfaSetupResponse>>(`${this.baseUrl}/mfa/setup`, {})
      .pipe(map((res) => res.data));
  }

  /** Confirma a ativação de MFA com o primeiro código válido. */
  confirmMfa(request: MfaConfirmRequest): Observable<void> {
    return this.http
      .post<ApiResponse<void>>(`${this.baseUrl}/mfa/confirm`, request)
      .pipe(map(() => undefined));
  }

  /** Desativa o MFA da própria conta — exige um código válido. */
  disableMfa(request: MfaDisableRequest): Observable<void> {
    return this.http
      .post<ApiResponse<void>>(`${this.baseUrl}/mfa/disable`, request)
      .pipe(map(() => undefined));
  }

  /**
   * Usado pelo `RefreshInterceptor` — não mexe em `isLoading` do store (é uma
   * operação de fundo, silenciosa; não deve piscar spinner de tela nenhuma).
   */
  refresh(): Observable<LoginResponse> {
    const refreshToken = this.tokenService.getRefreshToken();
    if (!refreshToken) {
      throw new Error('Sem refresh token disponível.');
    }
    return this.http
      .post<ApiResponse<LoginResponse>>(`${this.baseUrl}/refresh`, { refresh_token: refreshToken })
      .pipe(
        map((res) => res.data),
        tap((data) => this.persistTokensIfPresent(data)),
      );
  }

  /**
   * Limpa a sessão local via `finalize` (não `tap`) de propósito — precisa
   * rodar mesmo se `POST /auth/logout` falhar (rede, token já revogado
   * etc.); sem isso o usuário ficaria preso numa sessão "logada" no
   * navegador mesmo tendo pedido pra sair.
   */
  logout(): Observable<void> {
    const refreshToken = this.tokenService.getRefreshToken();
    const request$: Observable<unknown> = refreshToken
      ? this.http.post(`${this.baseUrl}/logout`, { refresh_token: refreshToken })
      : of(null);

    return request$.pipe(
      map(() => undefined),
      finalize(() => this.clearLocalSession()),
    );
  }

  /**
   * Encerra TODAS as sessões do usuário (qualquer dispositivo), não só a atual —
   * mesmo padrão de `logout()` (limpa a sessão local via `finalize`, mesmo se a
   * chamada ao backend falhar). Não precisa do refresh token no corpo: o backend
   * revoga por `userId` do próprio access token.
   */
  logoutAll(): Observable<void> {
    return this.http.post(`${this.baseUrl}/logout-all`, {}).pipe(
      map(() => undefined),
      finalize(() => this.clearLocalSession()),
    );
  }

  /** Limpa a sessão local sem chamar o backend — usado quando o refresh já falhou (sessão morta). */
  clearLocalSession(): void {
    this.tokenService.clearTokens();
    this.authStore.logout();
  }

  loadProfile(): Observable<UserProfileDto> {
    return this.http.get<ApiResponse<UserProfileDto>>(`${this.baseUrl}/me`).pipe(
      map((res) => res.data),
      tap((user) => this.authStore.setAuthenticatedUser(user)),
    );
  }

  private persistTokensIfPresent(data: LoginResponse): void {
    if (data.access_token && data.refresh_token) {
      this.tokenService.saveTokens(data.access_token, data.refresh_token);
    }
    this.authStore.setLoading(false);
  }
}
