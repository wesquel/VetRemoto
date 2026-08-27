import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Profile } from './profile';
import { AuthStore } from '../../../core/store/auth.store';
import { UserProfileDto } from '../../../shared/models/auth.model';

describe('Profile', () => {
  it('renders the user name, email and translated role', async () => {
    const user: UserProfileDto = {
      id: 'u1',
      full_name: 'Maria Cidadã',
      email: 'cidadao@joaopessoa.dev.local',
      tenant_slug: 'joaopessoa',
      roles: ['citizen'],
      mfa_enabled: false,
    };
    const authStore = TestBed.configureTestingModule({}).inject(AuthStore);
    authStore.setAuthenticatedUser(user);

    const fixture: ComponentFixture<Profile> = TestBed.createComponent(Profile);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Maria Cidadã');
    expect(fixture.nativeElement.textContent).toContain('cidadao@joaopessoa.dev.local');
    expect(fixture.nativeElement.textContent).toContain('Cidadão');
  });
});
