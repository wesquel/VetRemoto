import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BrandMark } from '../../shared/components/brand-mark/brand-mark';
import { DsButton } from '../../shared/ui/button/ds-button';

/**
 * Segunda landing pública, em `/landing-page-2` — variação de teste focada no
 * tutor do pet em vez da prefeitura: a plataforma é B2G nos bastidores (é a
 * prefeitura que contrata), mas quem usa o produto todo dia é o cidadão, e é
 * esse alguém apaixonado por animais que essa versão tenta conquistar
 * visualmente. Mesmos tokens do Design System da landing original (`/`),
 * mas com paleta mais quente (âmbar em destaque, não só teal), formas mais
 * orgânicas e menos texto institucional. Sem dependência de autenticação nem
 * do `AppLayout`/`AuthLayout`, igual à landing original.
 */
@Component({
  imports: [RouterLink, BrandMark, DsButton],
  selector: 'app-landing-page-2',
  styleUrl: './landing-page-2.scss',
  templateUrl: './landing-page-2.html',
})
export class LandingPage2 {}
