import { computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { patchState, signalStore, watchState, withComputed, withHooks, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { EMPTY, Observable, catchError, exhaustMap, finalize, map, pipe, shareReplay, tap, throwError } from 'rxjs';
import { toErrorMessage } from '../core/http-error';
import { AuthTokens, LoginRequest } from '../models/auth.model';
import { AuthService } from '../services/auth.service';

const STORAGE_KEY = 'kitchen.auth';

interface AuthState {
  email: string | null;
  accessToken: string | null;
  refreshToken: string | null;
  loading: boolean;
  error: string | null;
}

const emptyState: AuthState = {
  email: null,
  accessToken: null,
  refreshToken: null,
  loading: false,
  error: null,
};

function restoreState(): AuthState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      return {
        ...emptyState,
        email: saved.email ?? null,
        accessToken: saved.accessToken ?? null,
        refreshToken: saved.refreshToken ?? null,
      };
    }
  } catch {
    localStorage.removeItem(STORAGE_KEY);
  }
  return emptyState;
}

export const AuthStore = signalStore(
  { providedIn: 'root' },
  withState<AuthState>(restoreState()),
  withComputed(({ accessToken }) => ({
    isAuthenticated: computed(() => !!accessToken()),
  })),
  withMethods((store, api = inject(AuthService), router = inject(Router)) => {
    let refreshing$: Observable<string> | null = null;

    const applyTokens = (tokens: AuthTokens, email?: string) =>
      patchState(store, {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        loading: false,
        error: null,
        ...(email ? { email } : {}),
      });

    const clearSession = () => {
      patchState(store, emptyState);
      router.navigateByUrl('/login');
    };

    return {
      login: rxMethod<LoginRequest>(
        pipe(
          tap(() => patchState(store, { loading: true, error: null })),
          exhaustMap((credentials) =>
            api.login(credentials).pipe(
              tap((tokens) => {
                applyTokens(tokens, credentials.email);
                router.navigateByUrl('/orders');
              }),
              catchError((e) => {
                patchState(store, { loading: false, error: toErrorMessage(e) });
                return EMPTY;
              }),
            ),
          ),
        ),
      ),

      refresh(): Observable<string> {
        const token = store.refreshToken();
        if (!token) return throwError(() => new Error('refresh token არ არსებობს'));
        if (!refreshing$) {
          refreshing$ = api.refresh(token).pipe(
            tap((tokens) => applyTokens(tokens)),
            map((tokens) => tokens.accessToken),
            finalize(() => (refreshing$ = null)),
            shareReplay({ bufferSize: 1, refCount: false }),
          );
        }
        return refreshing$;
      },

      logout(): void {
        const token = store.refreshToken();
        if (!token) {
          clearSession();
          return;
        }
        api
          .logout(token)
          .pipe(
            catchError(() => EMPTY),
            finalize(clearSession),
          )
          .subscribe();
      },
    };
  }),
  withHooks({
    onInit(store) {
      watchState(store, (state) => {
        try {
          if (state.refreshToken) {
            localStorage.setItem(
              STORAGE_KEY,
              JSON.stringify({
                email: state.email,
                accessToken: state.accessToken,
                refreshToken: state.refreshToken,
              }),
            );
          } else {
            localStorage.removeItem(STORAGE_KEY);
          }
        } catch {
          return;
        }
      });
    },
  }),
);
