import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { BrandMark } from '../../shared/components/brand-mark/brand-mark';

/** Shell sem sidenav — usado pelas rotas de /auth (login, MFA). */
@Component({
  imports: [RouterOutlet, BrandMark],
  selector: 'app-auth-layout',
  styleUrl: './auth-layout.scss',
  templateUrl: './auth-layout.html',
})
export class AuthLayout {}
