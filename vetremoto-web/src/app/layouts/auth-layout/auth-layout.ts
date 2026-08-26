import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

/** Shell sem sidenav — usado pelas rotas de /auth (login, MFA). */
@Component({
  imports: [RouterOutlet],
  selector: 'app-auth-layout',
  styleUrl: './auth-layout.scss',
  templateUrl: './auth-layout.html',
})
export class AuthLayout {}
