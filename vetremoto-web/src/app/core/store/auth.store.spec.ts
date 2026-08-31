import { TestBed } from '@angular/core/testing';
import { AuthStore } from './auth.store';
import { UserProfileDto } from '../../shared/models/auth.model';

describe('AuthStore', () => {
  function makeUser(roles: string[]): UserProfileDto {
    return {
      id: 'u1',
      full_name: 'Fulano de Tal',
      email: 'fulano@example.com',
      roles,
      mfa_enabled: false,
    };
  }

  beforeEach(() => {
    TestBed.configureTestingModule({});
  });

  it('starts with a clean, unauthenticated state', () => {
    const store = TestBed.inject(AuthStore);

    expect(store.user()).toBeNull();
    expect(store.isAuthenticated()).toBe(false);
    expect(store.isLoading()).toBe(false);
    expect(store.error()).toBeNull();
    expect(store.roles()).toEqual([]);
  });

  it('setLoading toggles isLoading without touching other state', () => {
    const store = TestBed.inject(AuthStore);

    store.setLoading(true);
    expect(store.isLoading()).toBe(true);

    store.setLoading(false);
    expect(store.isLoading()).toBe(false);
  });

  it('setError sets the error message and forces isLoading to false', () => {
    const store = TestBed.inject(AuthStore);
    store.setLoading(true);

    store.setError('Credenciais inválidas.');

    expect(store.error()).toBe('Credenciais inválidas.');
    expect(store.isLoading()).toBe(false);
  });

  it('setError(null) clears a previous error', () => {
    const store = TestBed.inject(AuthStore);
    store.setError('algum erro');

    store.setError(null);

    expect(store.error()).toBeNull();
  });

  it('setAuthenticatedUser marks the session as authenticated and clears loading/error', () => {
    const store = TestBed.inject(AuthStore);
    store.setLoading(true);
    store.setError('erro anterior');
    const user = makeUser(['citizen']);

    store.setAuthenticatedUser(user);

    expect(store.user()).toBe(user);
    expect(store.isAuthenticated()).toBe(true);
    expect(store.isLoading()).toBe(false);
    expect(store.error()).toBeNull();
  });

  it('roles() reflects the current user roles', () => {
    const store = TestBed.inject(AuthStore);

    store.setAuthenticatedUser(makeUser(['veterinarian', 'citizen']));

    expect(store.roles()).toEqual(['veterinarian', 'citizen']);
  });

  it('roles() is empty when there is no user', () => {
    const store = TestBed.inject(AuthStore);

    expect(store.roles()).toEqual([]);
  });

  it('logout resets the store back to its initial state', () => {
    const store = TestBed.inject(AuthStore);
    store.setAuthenticatedUser(makeUser(['citizen']));

    store.logout();

    expect(store.user()).toBeNull();
    expect(store.isAuthenticated()).toBe(false);
    expect(store.isLoading()).toBe(false);
    expect(store.error()).toBeNull();
    expect(store.roles()).toEqual([]);
  });
});
