import { Component, Inject, inject } from '@angular/core';
import {
  FormGroup,
  FormControl,
  Validators,
  ReactiveFormsModule,
} from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { Firestore, doc, setDoc } from '@angular/fire/firestore';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MaterialModule } from 'src/app/material.module';
import { CommonModule } from '@angular/common';
import { FirebaseApp } from '@angular/fire/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import { initializeApp, deleteApp } from 'firebase/app';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { UserAdminService } from 'src/app/services/user-admin.service';

@Component({
  selector: 'app-add-user-dialog',
  standalone: true,
  imports: [ReactiveFormsModule, MaterialModule, CommonModule, TranslateModule],
  templateUrl: './add-user-dialog.component.html',
  styleUrls: ['./add-user-dialog.component.scss'],
})
export class AddUserDialogComponent {
  private readonly firebaseApp = inject(FirebaseApp);

  form = new FormGroup({
    name: new FormControl('', [Validators.required]),
    email: new FormControl('', [Validators.required, Validators.email]),
    role: new FormControl('admin_client', [Validators.required]),
  });

  isSubmitting = false;

  constructor(
    private dialogRef: MatDialogRef<AddUserDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { clientId: string },
    private firestore: Firestore,
    private snackBar: MatSnackBar,
    private translate: TranslateService,
    private userAdminService: UserAdminService
  ) {}

  async submit() {
    if (this.form.invalid) return;

    this.isSubmitting = true;

    const name = (this.form.value.name || '').trim();
    const email = (this.form.value.email || '').trim();
    const role = this.form.value.role || 'admin_client';
    const emailLower = email.toLowerCase();
    const clientId = this.data.clientId;

    try {
      if (!clientId) {
        throw new Error('Cliente não informado.');
      }

      const welcome = await this.createAuthWithoutAffectingSession(email);

      const uid = welcome.uid;
      if (!uid) {
        throw Object.assign(new Error('Este e-mail já possui conta na plataforma.'), {
          code: 'auth/email-already-in-use',
        });
      }

      const userDocRef = doc(this.firestore, `users/${uid}`);
      await setDoc(userDocRef, {
        uid,
        name,
        email,
        emailLower,
        role,
        client: clientId,
        clients: [clientId],
        clientId,
        status: 'active',
        createdAt: new Date(),
      });

      try {
        await this.userAdminService.sendBrandedPasswordResetEmail(email);
        this.snackBar.open(
          this.translate.instant(
            'Usuário criado! Enviamos um e-mail de primeiro acesso para {{email}}.'
          ).replace('{{email}}', email),
          this.translate.instant('Fechar'),
          { duration: 6000 }
        );
      } catch (mailErr) {
        console.error('E-mail de primeiro acesso:', mailErr);
        this.snackBar.open(
          this.translate.instant(
            'Usuário criado, mas o e-mail de acesso não foi enviado. Use "Enviar link" na listagem.'
          ),
          this.translate.instant('Fechar'),
          { duration: 8000 }
        );
      }

      this.dialogRef.close(true);
    } catch (error: unknown) {
      console.error('Erro ao adicionar usuário:', error);
      const err = error as { code?: string; message?: string };
      const msg =
        err?.code === 'auth/email-already-in-use'
          ? 'Este e-mail já possui conta na plataforma.'
          : err?.message || 'Erro ao adicionar usuário. Tente novamente mais tarde.';
      this.snackBar.open(this.translate.instant(msg), this.translate.instant('Fechar'), {
        duration: 5000,
      });
    } finally {
      this.isSubmitting = false;
    }
  }

  /** Cria usuário Auth em app secundário — não troca a sessão do admin logado. */
  private async createAuthWithoutAffectingSession(
    email: string
  ): Promise<{ uid: string | null }> {
    const appName = `client_user_${Date.now()}`;
    const secondaryApp = initializeApp((this.firebaseApp as FirebaseApp).options, appName);
    const secondaryAuth = getAuth(secondaryApp);
    try {
      const tempPassword =
        Math.random().toString(36).slice(2) +
        Math.random().toString(36).toUpperCase().slice(2) +
        '!8';
      const cred = await createUserWithEmailAndPassword(secondaryAuth, email, tempPassword);
      await firebaseSignOut(secondaryAuth);
      return { uid: cred.user.uid };
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/email-already-in-use') {
        return { uid: null };
      }
      throw err;
    } finally {
      try {
        await deleteApp(secondaryApp);
      } catch {
        /* ignore */
      }
    }
  }

  close() {
    this.dialogRef.close(false);
  }
}