import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../auth/auth.service';

export const authGuard: CanActivateFn = async (route, state) => {
  const router = inject(Router);
  const authService = inject(AuthService);

  if (await authService.haySesionActiva()) {
    return true;
  }

  return router.createUrlTree(['/login'], {
      queryParams: route.routeConfig?.path === 'lista-espera' ? { volver: state.url } : {},
  });
};
