import { signalStore, withState, withMethods, withComputed, patchState } from '@ngrx/signals';
import { computed } from '@angular/core';
import { UserProfileDto, UserRole } from '../../shared/models/auth.model';

interface AuthState {
  user: UserProfileDto | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

const initialState: AuthState = {
  user: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,
};

/**
 * Estado global de autenticação. Alimentado pelo `AuthService` após
 * login/refresh/me bem-sucedidos — não faz chamadas HTTP por conta própria.
 */
export const AuthStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed(({ user }) => ({
    roles: computed<UserRole[]>(() => (user()?.roles as UserRole[] | undefined) ?? []),
  })),
  withMethods((store) => ({
    setLoading(isLoading: boolean): void {
      patchState(store, { isLoading });
    },
    setError(error: string | null): void {
      patchState(store, { error, isLoading: false });
    },
    setAuthenticatedUser(user: UserProfileDto): void {
      patchState(store, { user, isAuthenticated: true, isLoading: false, error: null });
    },
    logout(): void {
      patchState(store, initialState);
    },
  })),
);
