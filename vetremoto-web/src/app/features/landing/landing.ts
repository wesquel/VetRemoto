import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BrandMark } from '../../shared/components/brand-mark/brand-mark';
import { StatusBadge } from '../../shared/components/status-badge/status-badge';
import { DsButton } from '../../shared/ui/button/ds-button';

/**
 * Landing page pública em `/` — primeiro contato com o produto, antes do
 * login. Sem dependência de autenticação nem do `AppLayout`/`AuthLayout`:
 * cabeçalho e rodapé próprios, no padrão do `ui_kits/marketing-site` do
 * Design System. O CTA de acesso sempre aponta pra `/auth/login`, sem
 * nenhuma mudança na lógica de autenticação existente.
 */
@Component({
  imports: [RouterLink, BrandMark, StatusBadge, DsButton],
  selector: 'app-landing',
  styleUrl: './landing.scss',
  templateUrl: './landing.html',
})
export class Landing {}
