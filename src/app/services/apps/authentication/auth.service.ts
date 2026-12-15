import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import {
  Auth,
  signInWithEmailAndPassword,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  sendPasswordResetEmail,
  signOut,
  reload,
  User,
  user,
} from '@angular/fire/auth';
import {
  collection,
  doc,
  Firestore,
  getDoc,
  getDocs,
  query,
  updateDoc,
  where,
} from '@angular/fire/firestore';
import { firstValueFrom } from 'rxjs';
import { UserAdminService } from '../../user-admin.service';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private _roleCache: string | null | undefined = undefined;

  constructor(
    private auth: Auth,
    private firestore: Firestore,
    private router: Router,
    private userAdminService: UserAdminService
  ) {}

  async login(
    email: string,
    password: string,
    rememberMe: boolean
  ): Promise<void> {
    try {
      const persistence = rememberMe
        ? browserLocalPersistence
        : browserSessionPersistence;

      await this.auth.setPersistence(persistence).then(async () => {
        this._roleCache = undefined;
        await signInWithEmailAndPassword(this.auth, email, password);

        // Verificar se o usuário está bloqueado antes de prosseguir
        const usersCollection = collection(this.firestore, 'users');
        const emailQuery = query(usersCollection, where('email', '==', email));
        const snap = await getDocs(emailQuery);

        if (!snap.empty && snap.docs[0].data()['blocked'] === true) {
          await signOut(this.auth);
          throw new Error('Seu acesso foi suspenso. Entre em contato com o administrador.');
        }

        // Registrar acesso: atualiza notificationStatus e lastLoginAt
        if (!snap.empty) {
          try {
            await updateDoc(doc(this.firestore, `users/${snap.docs[0].id}`), {
              notificationStatus: 'Acessou',
              lastLoginAt: new Date(),
            });
          } catch {
            // não bloqueia o login em caso de falha
          }
        }

        await this.syncUserAccessAfterAuth();

        // Obter o papel do usuário após login
        const userRole = await this.getCurrentUserRole();

        const returnUrl = localStorage.getItem('returnUrl');
        localStorage.removeItem('returnUrl');

        if (userRole === 'admin_master') {
          const target = (returnUrl && returnUrl !== '/authentication/login') ? returnUrl : '/dashboard';
          this.router.navigate([target]);
        } else if (userRole === 'admin_client') {
          this.router.navigate(['/projects']);
        } else {
          this.router.navigate(['/dashboard']);
        }
      });
    } catch (error: any) {
      console.error('Erro no login:', error);
      throw new Error(error.message || 'Falha ao realizar login. Verifique suas credenciais.');
    }
  }

  async loginCreateUsers(
    email: string,
    password: string,
    rememberMe: boolean
  ): Promise<void> {
    try {
      const persistence = rememberMe
        ? browserLocalPersistence
        : browserSessionPersistence;

      await this.auth.setPersistence(persistence).then(async () => {
        this._roleCache = undefined;
        await signInWithEmailAndPassword(this.auth, email, password);
        await this.syncUserAccessAfterAuth();

        const userRole = await this.getCurrentUserRole();
        if (userRole === 'admin_master') {
          location.assign('/dashboard');
        } else if (userRole === 'admin_client') {
          location.assign('/projects');
        } else {
          location.assign('/dashboard');
        }
      });
    } catch (error) {
      console.error('Erro no login:', error);
      throw new Error('Falha ao realizar login. Verifique suas credenciais.');
    }
  }

  async resetPassword(email: string): Promise<void> {
    const continueUrl = `${window.location.origin}/authentication/login`;
    try {
      await this.userAdminService.sendBrandedPasswordResetEmail(email, continueUrl);
    } catch (brandedError) {
      console.warn('E-mail branded indisponível, usando Firebase:', brandedError);
      try {
        await sendPasswordResetEmail(this.auth, email, {
          url: continueUrl,
          handleCodeInApp: false,
        });
      } catch (error: unknown) {
        console.error('Erro ao redefinir senha:', error);
        throw new Error('Erro ao enviar o e-mail de redefinição.');
      }
    }
  }

  async logout(): Promise<void> {
    try {
      this._roleCache = undefined;
      await this.auth.setPersistence(browserSessionPersistence); // Redefine persistência
      await signOut(this.auth); // Realiza logout
    } catch (error) {
      console.error('Erro no logout:', error);
      throw error;
    }
  }

  async getCurrentUserRole(): Promise<string | null> {
    if (this._roleCache !== undefined) return this._roleCache as string | null;

    try {
      const user = this.auth.currentUser;

      if (!user || !user.email) {
        console.warn('Usuário não autenticado ou email não encontrado.');
        return null;
      }

      // Busca o usuário pelo email no Firestore
      const usersCollection = collection(this.firestore, 'users');
      const emailQuery = query(
        usersCollection,
        where('email', '==', user.email)
      );
      const querySnapshot = await getDocs(emailQuery);

      if (querySnapshot.empty) {
        console.warn(
          `Nenhum documento encontrado para o e-mail ${user.email}.`
        );
        this._roleCache = null;
        return null;
      }

      const docSnap = querySnapshot.docs[0];
      const data = docSnap.data();

      this._roleCache = data?.['role'] || null;
      return this._roleCache as string | null;
    } catch (error) {
      console.error('Erro ao obter papel do usuário:', error);
      return null;
    }
  }

  async getCurrentUserClientId(): Promise<string | null> {
    const ids = await this.getCurrentUserClientIds();
    return ids.length > 0 ? ids[0] : null;
  }

  async getCurrentUserName(): Promise<string | null> {
    try {
      const user = this.auth.currentUser;

      if (!user || !user.email) {
        console.warn('Usuário não autenticado ou email não encontrado.');
        return null;
      }

      // Busca o documento do usuário pelo email
      const usersCollection = collection(this.firestore, 'users');
      const emailQuery = query(
        usersCollection,
        where('email', '==', user.email)
      );
      const querySnapshot = await getDocs(emailQuery);

      if (querySnapshot.empty) {
        console.warn(
          `Nenhum documento encontrado para o e-mail ${user.email}.`
        );
        return null;
      }

      const docSnap = querySnapshot.docs[0];
      return docSnap.data()?.['name'] || null;
    } catch (error) {
      console.error('Erro ao obter nome do usuário:', error);
      return null;
    }
  }

  async getCurrentUserEmail(): Promise<string | null> {
    try {
      const user = this.auth.currentUser;
      if (user) {
        return user.email;
      }
      return null;
    } catch (error) {
      console.error('Erro ao obter o e-mail do usuário:', error);
      return null;
    }
  }

  getCurrentUserClientIdSync(): string | null {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    return user?.clientId || null;
  }

  async applyUserTheme(): Promise<void> {
    try {
      const user = this.auth.currentUser;
      if (!user) {
        throw new Error('Usuário não autenticado.');
      }

      const clientIds = await this.getCurrentUserClientIds();
      const clientId = clientIds[0] || null;
      if (clientId) {
          const clientDocRef = doc(this.firestore, `clients/${clientId}`);
          const clientDocSnap = await getDoc(clientDocRef);

          if (clientDocSnap.exists()) {
            const themeColor = clientDocSnap.data()['themeColor'] || '#000000';

            // Aplica as cores ao tema dinâmico
            document.documentElement.style.setProperty(
              '--primary-color',
              themeColor
            );
            document.documentElement.style.setProperty(
              '--primary-color-light',
              this.lightenColor(themeColor, 40)
            );
            document.documentElement.style.setProperty(
              '--primary-color-dark',
              this.darkenColor(themeColor, 20)
            );
          }
      }
    } catch (error) {
      console.error('Erro ao aplicar tema do usuário:', error);
    }
  }

  // Adicione as funções auxiliares de manipulação de cor:
  private lightenColor(color: string, percent: number): string {
    const num = parseInt(color.replace('#', ''), 16);
    const amt = Math.round(2.55 * percent);
    const R = (num >> 16) + amt;
    const G = ((num >> 8) & 0x00ff) + amt;
    const B = (num & 0x0000ff) + amt;
    return `#${(
      0x1000000 +
      (R < 255 ? (R < 1 ? 0 : R) : 255) * 0x10000 +
      (G < 255 ? (G < 1 ? 0 : G) : 255) * 0x100 +
      (B < 255 ? (B < 1 ? 0 : B) : 255)
    )
      .toString(16)
      .slice(1)}`;
  }

  private darkenColor(color: string, percent: number): string {
    const num = parseInt(color.replace('#', ''), 16);
    const amt = Math.round(2.55 * percent);
    const R = (num >> 16) - amt;
    const G = ((num >> 8) & 0x00ff) - amt;
    const B = (num & 0x0000ff) - amt;
    return `#${(
      0x1000000 +
      (R < 255 ? (R < 1 ? 0 : R) : 255) * 0x10000 +
      (G < 255 ? (G < 1 ? 0 : G) : 255) * 0x100 +
      (B < 255 ? (B < 1 ? 0 : B) : 255)
    )
      .toString(16)
      .slice(1)}`;
  }

  async getCurrentUser(): Promise<{
    uid: string;
    name: string;
    email: string;
    role: string;
    clientId: string;
  } | null> {
    try {
      const user = this.auth.currentUser;

      if (!user || !user.email) {
        console.warn('Usuário não autenticado ou email não encontrado.');
        return null;
      }

      // Busca o documento do usuário pelo email
      const usersCollection = collection(this.firestore, 'users');
      const emailQuery = query(
        usersCollection,
        where('email', '==', user.email)
      );
      const querySnapshot = await getDocs(emailQuery);

      if (querySnapshot.empty) {
        console.warn(
          `Nenhum documento encontrado para o e-mail ${user.email}.`
        );
        return null;
      }

      const docSnap = querySnapshot.docs[0];
      const data = docSnap.data();

      return {
        uid: user.uid,
        name: data?.['name'] || 'Usuário Desconhecido',
        email: user.email,
        role: data?.['role'] || 'Role não informado',
        clientId: data?.['clientId'] || 'clientId não informado',
      };
    } catch (error) {
      console.error('Erro ao obter informações do usuário:', error);
      return null;
    }
  }

  private async getUserByEmail(email: string): Promise<any> {
    const usersCollection = collection(this.firestore, 'users');
    const emailQuery = query(usersCollection, where('email', '==', email));
    const querySnapshot = await getDocs(emailQuery);

    if (!querySnapshot.empty) {
      return querySnapshot.docs[0].data();
    }

    return null;
  }

  /** Retorna clientIds alinhados ao userAccess (regras Firestore) + fallback no doc users. */
  async getCurrentUserClientIds(): Promise<string[]> {
    try {
      const user = this.auth.currentUser;
      if (!user) return [];

      const ids = new Set<string>();

      if (user.uid) {
        const accessSnap = await getDoc(doc(this.firestore, 'userAccess', user.uid));
        if (accessSnap.exists()) {
          const accessClients = accessSnap.data()['clients'];
          if (Array.isArray(accessClients)) {
            accessClients
              .filter((id: unknown) => typeof id === 'string' && id)
              .forEach((id: string) => ids.add(id));
          }
        }
      }

      if (user.email) {
        const usersCollection = collection(this.firestore, 'users');
        const snap = await getDocs(query(usersCollection, where('email', '==', user.email)));
        if (!snap.empty) {
          const data = snap.docs[0].data();
          if (Array.isArray(data['clients'])) {
            data['clients']
              .filter((id: unknown) => typeof id === 'string' && id)
              .forEach((id: string) => ids.add(id));
          }
          if (typeof data['client'] === 'string' && data['client']) {
            ids.add(data['client']);
          }
          if (typeof data['clientId'] === 'string' && data['clientId']) {
            ids.add(data['clientId']);
          }
        }
      }

      return [...ids];
    } catch {
      return [];
    }
  }

  /** Sincroniza userAccess para as Security Rules (não bloqueia sessão se falhar). */
  async syncUserAccessAfterAuth(): Promise<void> {
    try {
      await this.userAdminService.syncUserAccess();
    } catch (error) {
      console.warn('syncUserAccess indisponível ou falhou:', error);
    }
  }

  async getCurrentClientId(): Promise<string | null> {
    try {
      const user = this.auth.currentUser;

      if (!user || !user.email) {
        console.warn('Usuário não autenticado ou email não encontrado.');
        return null;
      }

      // Busca o documento do usuário pelo email no Firestore
      const usersCollection = collection(this.firestore, 'users');
      const emailQuery = query(
        usersCollection,
        where('email', '==', user.email)
      );
      const querySnapshot = await getDocs(emailQuery);

      if (querySnapshot.empty) {
        console.warn(
          `Nenhum documento encontrado para o e-mail ${user.email}.`
        );
        return null;
      }

      // Obter o primeiro documento correspondente
      const docSnap = querySnapshot.docs[0];
      const data = docSnap.data();

      if (data && data['client']) {
        // Alterado de 'clientId' para 'client'
                return data['client']; // Alterado de 'clientId' para 'client'
      } else {
        console.warn('Campo "client" ausente no documento do usuário.');
        return null;
      }
    } catch (error) {
      console.error('Erro ao obter clientId do usuário:', error);
      return null;
    }
  }
}
