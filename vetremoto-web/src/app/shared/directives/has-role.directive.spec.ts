import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HasRoleDirective } from './has-role.directive';
import { TokenService } from '../../core/auth/token.service';
import { UserRole } from '../models/auth.model';

@Component({
  standalone: true,
  imports: [HasRoleDirective],
  template: `<div *appHasRole="requiredRoles">protected content</div>`,
})
class HostComponent {
  requiredRoles: UserRole[] = [];
}

describe('HasRoleDirective', () => {
  let fixture: ComponentFixture<HostComponent>;

  function setup(userRoles: UserRole[]) {
    TestBed.configureTestingModule({
      imports: [HostComponent],
      providers: [{ provide: TokenService, useValue: { getRoles: () => userRoles } }],
    });
    fixture = TestBed.createComponent(HostComponent);
  }

  it('shows the content when the user has one of the required roles', () => {
    setup(['veterinarian']);
    fixture.componentInstance.requiredRoles = ['veterinarian', 'municipal_admin'];

    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('protected content');
  });

  it('hides the content when the user has none of the required roles', () => {
    setup(['citizen']);
    fixture.componentInstance.requiredRoles = ['platform_admin'];

    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).not.toContain('protected content');
  });

  it('shows the content when requiredRoles is empty (no restriction)', () => {
    setup([]);
    fixture.componentInstance.requiredRoles = [];

    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('protected content');
  });

  it('shows the content when the user has only some, but at least one, of the required roles', () => {
    setup(['citizen', 'veterinarian']);
    fixture.componentInstance.requiredRoles = ['platform_admin', 'veterinarian'];

    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('protected content');
  });
});
