import { Injectable } from '@angular/core';
import { CanActivate, ActivatedRouteSnapshot, Router } from '@angular/router';
import { Firestore, doc, getDoc } from '@angular/fire/firestore';
import { AuthService } from '../services/apps/authentication/auth.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { TranslateService } from '@ngx-translate/core';

/**
 * Bloqueia admin_client/viewer de abrir edição de projeto de outro cliente
 * (ex.: URL direta /projects/{id}/edit).
 */
@Injectable({ providedIn: 'root' })
export class ProjectClientGuard implements CanActivate {
  constructor(
    private firestore: Firestore,
    private authService: AuthService,
    private router: Router,
    private snackBar: MatSnackBar,
    private translate: TranslateService
  ) {}

  async canActivate(route: ActivatedRouteSnapshot): Promise<boolean> {
    const projectId = route.paramMap.get('id');
    if (!projectId) {
      return true;
    }

    const role = await this.authService.getCurrentUserRole();
    if (role === 'admin_master') {
      return true;
    }

    if (role !== 'admin_client' && role !== 'viewer') {
      this.router.navigate(['/nao-autorizado']);
      return false;
    }

    const allowedClientIds = await this.authService.getCurrentUserClientIds();
  if (allowedClientIds.length === 0) {
    this.deny();
    return false;
  }

    try {
      const snap = await getDoc(doc(this.firestore, 'projects', projectId));
      if (!snap.exists()) {
        this.deny(this.translate.instant('Projeto não encontrado!'));
        return false;
      }
      const clientId = String(snap.data()['clientId'] || '');
      if (!clientId || !allowedClientIds.includes(clientId)) {
        this.deny();
        return false;
      }

      const isEditRoute = route.routeConfig?.path?.includes('edit');
      const status = String(snap.data()['status'] || '');
      if (
        isEditRoute &&
        role === 'admin_client' &&
        (status === 'Concluído' || status === 'concluido')
      ) {
        this.deny(this.translate.instant('Projetos concluídos não podem ser editados.'));
        return false;
      }
    } catch {
      this.deny();
      return false;
    }

    return true;
  }

  private deny(message?: string): void {
    this.snackBar.open(
      message || this.translate.instant('Você não tem permissão para acessar este projeto.'),
      this.translate.instant('Fechar'),
      { duration: 4000 }
    );
    this.router.navigate(['/projects']);
  }
}