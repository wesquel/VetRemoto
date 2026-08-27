import { Directive, effect, inject, input, TemplateRef, ViewContainerRef } from '@angular/core';
import { TokenService } from '../../core/auth/token.service';
import { UserRole } from '../models/auth.model';

/**
 * `*appHasRole="['citizen']"` — mostra o conteúdo só se o usuário tiver
 * algum dos papéis listados. Lê direto do JWT via `TokenService` (não do
 * `AuthStore`) para não depender do `/auth/me` já ter sido carregado. É só
 * UX — a autorização real é sempre o `@PreAuthorize` do backend.
 */
@Directive({
  selector: '[appHasRole]',
})
export class HasRoleDirective {
  private readonly templateRef = inject(TemplateRef<unknown>);
  private readonly viewContainer = inject(ViewContainerRef);
  private readonly tokenService = inject(TokenService);

  readonly appHasRole = input<UserRole[]>([]);

  private hasView = false;

  constructor() {
    effect(() => {
      const requiredRoles = this.appHasRole();
      const userRoles = this.tokenService.getRoles();
      const shouldShow =
        requiredRoles.length === 0 || requiredRoles.some((role) => userRoles.includes(role));

      if (shouldShow && !this.hasView) {
        this.viewContainer.createEmbeddedView(this.templateRef);
        this.hasView = true;
      } else if (!shouldShow && this.hasView) {
        this.viewContainer.clear();
        this.hasView = false;
      }
    });
  }
}
