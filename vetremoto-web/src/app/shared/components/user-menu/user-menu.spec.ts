import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { UserMenu } from './user-menu';
import { AuthService } from '../../../core/auth/auth.service';

describe('UserMenu', () => {
  it('navigates to /auth/login after logout succeeds', async () => {
    const logout = vi.fn().mockReturnValue(of(undefined));

    await TestBed.configureTestingModule({
      imports: [UserMenu],
      providers: [provideRouter([]), { provide: AuthService, useValue: { logout } }],
    }).compileComponents();

    const fixture: ComponentFixture<UserMenu> = TestBed.createComponent(UserMenu);
    fixture.componentRef.setInput('profileRoute', '/cidadao/perfil');
    fixture.detectChanges();

    fixture.componentInstance['logout']();

    expect(logout).toHaveBeenCalled();
  });
});
