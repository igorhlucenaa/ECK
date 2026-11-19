import { Component, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  Validators,
  ReactiveFormsModule,
  AbstractControl,
  ValidatorFn,
} from '@angular/forms';
import {
  Firestore,
  collection,
  addDoc,
  getDocs,
  query,
  where,
} from '@angular/fire/firestore';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatOptionModule } from '@angular/material/core';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from 'src/app/services/apps/authentication/auth.service';
import { MatIconModule } from '@angular/material/icon';
import { AppPageHeaderComponent } from 'src/app/components/page-header/page-header.component';

@Component({
  selector: 'app-new-credit-order',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatSnackBarModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatOptionModule,
    MatCardModule,
    MatButtonModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatIconModule,
    RouterModule,
    AppPageHeaderComponent,
    TranslateModule,
  ],
  templateUrl: './new-credit-order.component.html',
  styleUrls: ['./new-credit-order.component.scss'],
})
export class NewCreditOrderComponent implements OnInit {
  orderForm!: FormGroup;
  clients: Array<{ id: string; name: string }> = [];
  /** Evita sobrescrever a validade após o usuário escolher outra data manualmente. */
  private validityManuallyEdited = false;

  constructor(
    private fb: FormBuilder,
    private firestore: Firestore,
    private snackBar: MatSnackBar,
    private router: Router,
    private authService: AuthService,
    private translate: TranslateService
  ) {}

  ngOnInit(): void {
    this.initializeForm();
    this.loadClients();
  }

  private initializeForm(): void {
    this.orderForm = this.fb.group({
      clientId: ['', Validators.required],
      credits: [null, [Validators.required, Validators.min(1)]],
      startDate: [null, Validators.required],
      validityDate: [null, Validators.required],
      notes: [''],
    });

    this.orderForm.get('validityDate')?.valueChanges.subscribe(() => {
      const normalized = this.coerceDateValue(this.orderForm.get('validityDate')?.value);
      if (normalized) {
        this.validityManuallyEdited = true;
      }
    });

    // Sugestão: início + 1 ano (somente enquanto o usuário não alterar a validade)
    this.orderForm.get('startDate')?.valueChanges.subscribe((startDate) => {
      const validityControl = this.orderForm.get('validityDate');
      const normalizedStartDate = this.coerceDateValue(startDate);

      if (normalizedStartDate && validityControl) {
        if (!this.validityManuallyEdited) {
          const autoValidity = new Date(normalizedStartDate);
          autoValidity.setFullYear(autoValidity.getFullYear() + 1);
          validityControl.setValue(autoValidity, { emitEvent: false });
        }
        validityControl.setValidators([
          Validators.required,
          this.minDateValidator(normalizedStartDate),
        ]);
      } else {
        validityControl?.setValidators([Validators.required]);
      }

      validityControl?.updateValueAndValidity({ emitEvent: false });
    });
  }

  normalizeDateControl(controlName: 'startDate' | 'validityDate'): void {
    const control = this.orderForm.get(controlName);
    if (!control) return;

    const normalizedDate = this.coerceDateValue(control.value);
    if (!normalizedDate) return;

    control.setValue(normalizedDate);
  }

  getMinimumValidityDate(): Date | null {
    return this.coerceDateValue(this.orderForm.get('startDate')?.value);
  }

  private coerceDateValue(value: unknown): Date | null {
    if (value instanceof Date && !Number.isNaN(value.getTime())) {
      const normalized = new Date(value);
      normalized.setHours(0, 0, 0, 0);
      return normalized;
    }

    if (typeof value !== 'string') {
      return null;
    }

    const trimmedValue = value.trim();
    if (!trimmedValue) {
      return null;
    }

    const brMatch = trimmedValue.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (brMatch) {
      const [, day, month, year] = brMatch;
      const parsedDate = new Date(Number(year), Number(month) - 1, Number(day));

      if (
        parsedDate.getFullYear() === Number(year) &&
        parsedDate.getMonth() === Number(month) - 1 &&
        parsedDate.getDate() === Number(day)
      ) {
        parsedDate.setHours(0, 0, 0, 0);
        return parsedDate;
      }

      return null;
    }

    const parsedDate = new Date(trimmedValue);
    if (Number.isNaN(parsedDate.getTime())) {
      return null;
    }

    parsedDate.setHours(0, 0, 0, 0);
    return parsedDate;
  }

  private minDateValidator(minDate: Date): ValidatorFn {
    return (control: AbstractControl): { [key: string]: any } | null => {
      const date = this.coerceDateValue(control.value);
      if (!date) return null;

      return date >= minDate ? null : { minDate: true };
    };
  }

  private async loadClients(): Promise<void> {
    try {
      const userRole = await this.authService.getCurrentUserRole();
      const clientId = await this.authService.getCurrentClientId();

            
      const clientsCollection = collection(this.firestore, 'clients');
      let clientsSnapshot;

      if (userRole === 'admin_client' && clientId) {
                // Filtra pelo ID do documento
        clientsSnapshot = await getDocs(
          query(clientsCollection, where('__name__', '==', clientId))
        );
      } else if (userRole === 'admin_master') {
                clientsSnapshot = await getDocs(clientsCollection);
      } else {
        console.warn('Usuário não tem permissão para acessar clientes.');
        this.clients = [];
        return;
      }

      
      // Mapeia os clientes para o formulário
      this.clients = clientsSnapshot.docs.map((doc) => ({
        id: doc.id,
        name: doc.data()['companyName'] || 'Cliente sem nome',
      }));

          } catch (error) {
      console.error('Erro ao carregar clientes:', error);
      this.snackBar.open(this.translate.instant('Erro ao carregar clientes.'), this.translate.instant('Fechar'), {
        duration: 3000,
      });
    }
  }

  async createOrder(): Promise<void> {
    this.normalizeDateControl('startDate');
    this.normalizeDateControl('validityDate');

    if (this.orderForm.invalid) {
      this.snackBar.open(
        this.translate.instant('Preencha os campos obrigatórios corretamente.'),
        this.translate.instant('Fechar'),
        { duration: 3000 }
      );
      return;
    }

    const { clientId, credits, startDate, validityDate, notes } =
      this.orderForm.getRawValue();

    const normalizedStartDate = this.coerceDateValue(startDate);
    const normalizedValidityDate = this.coerceDateValue(validityDate);

    if (!normalizedStartDate || !normalizedValidityDate) {
      this.snackBar.open(
        this.translate.instant('Informe datas válidas no formato dd/mm/aaaa.'),
        this.translate.instant('Fechar'),
        { duration: 3000 }
      );
      return;
    }

    try {
      const ordersCollection = collection(this.firestore, 'creditOrders');
      await addDoc(ordersCollection, {
        clientId,
        credits,
        remainingCredits: credits, // Define os créditos remanescentes inicialmente
        startDate: normalizedStartDate,
        validityDate: normalizedValidityDate,
        notes: notes || '',
        status: 'Pendente',
        createdAt: new Date(),
      });

      this.snackBar.open(this.translate.instant('Pedido criado com sucesso!'), this.translate.instant('Fechar'), {
        duration: 3000,
      });
      this.router.navigate(['/orders']);
    } catch (error) {
      console.error('Erro ao criar pedido:', error);
      this.snackBar.open(this.translate.instant('Erro ao criar pedido.'), this.translate.instant('Fechar'), { duration: 3000 });
    }
  }

  cancel(): void {
    this.router.navigate(['/orders']);
  }
}
