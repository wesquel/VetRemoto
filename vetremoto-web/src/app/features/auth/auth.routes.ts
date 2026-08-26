import { Routes } from '@angular/router';
import { Login } from './login/login';
import { Mfa } from './mfa/mfa';

export const AUTH_ROUTES: Routes = [
  { path: 'login', component: Login },
  { path: 'mfa', component: Mfa },
  { path: '', pathMatch: 'full', redirectTo: 'login' },
];
