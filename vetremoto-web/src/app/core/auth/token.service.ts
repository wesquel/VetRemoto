import { Injectable } from '@angular/core';
import { JwtPayload, UserRole } from '../../shared/models/auth.model';

const ACCESS_TOKEN_KEY = 'vetremoto.access_token';
const REFRESH_TOKEN_KEY = 'vetremoto.refresh_token';

/**
 * Armazenamento e leitura de claims do JWT. `sessionStorage` para os dois
 * tokens (limpo ao fechar a aba) — o backend devolve o refresh token no corpo
 * JSON, não em cookie HttpOnly, então não há como usar cookie aqui neste MVP.
 *
 * O payload do JWT é decodificado localmente (base64), SEM verificar
 * assinatura — usado só para UX/roteamento no cliente. A validação real
 * acontece sempre no backend (`@PreAuthorize`).
 */
@Injectable({ providedIn: 'root' })
export class TokenService {
  saveTokens(accessToken: string, refreshToken: string): void {
    sessionStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
    sessionStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  }

  getAccessToken(): string | null {
    return sessionStorage.getItem(ACCESS_TOKEN_KEY);
  }

  getRefreshToken(): string | null {
    return sessionStorage.getItem(REFRESH_TOKEN_KEY);
  }

  clearTokens(): void {
    sessionStorage.removeItem(ACCESS_TOKEN_KEY);
    sessionStorage.removeItem(REFRESH_TOKEN_KEY);
  }

  getDecodedToken(): JwtPayload | null {
    const token = this.getAccessToken();
    if (!token) {
      return null;
    }
    try {
      const payloadSegment = token.split('.')[1];
      const normalized = payloadSegment.replace(/-/g, '+').replace(/_/g, '/');
      const json = decodeURIComponent(
        atob(normalized)
          .split('')
          .map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0'))
          .join(''),
      );
      return JSON.parse(json) as JwtPayload;
    } catch {
      return null;
    }
  }

  getUserId(): string | null {
    return this.getDecodedToken()?.sub ?? null;
  }

  getTenantId(): string | null {
    return this.getDecodedToken()?.tenant_id ?? null;
  }

  /** Claim `roles` — nunca `cognito:groups` (espelho só para compatibilidade futura com Cognito). */
  getRoles(): UserRole[] {
    return (this.getDecodedToken()?.roles as UserRole[] | undefined) ?? [];
  }

  isGlobalScope(): boolean {
    return this.getDecodedToken()?.is_global_scope ?? false;
  }

  isTokenExpired(): boolean {
    const payload = this.getDecodedToken();
    if (!payload) {
      return true;
    }
    return Date.now() >= payload.exp * 1000;
  }
}
