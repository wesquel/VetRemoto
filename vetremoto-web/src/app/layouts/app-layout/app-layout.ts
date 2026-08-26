import { Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';

/**
 * Shell com sidenav + header — usado por todas as rotas autenticadas
 * (cidadão, veterinário, admin municipal, admin plataforma).
 *
 * <p>Os itens de navegação reais (dependentes do papel do usuário logado)
 * entram na Fase 2/3, junto com o AuthStore e o HasRoleDirective.</p>
 */
@Component({
  imports: [RouterLink, RouterOutlet, MatToolbarModule, MatSidenavModule, MatListModule, MatIconModule],
  selector: 'app-app-layout',
  styleUrl: './app-layout.scss',
  templateUrl: './app-layout.html',
})
export class AppLayout {}
