import { Component, OnInit, ViewChild } from '@angular/core';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import {
  Firestore,
  collection,
  getDocs,
  doc,
  updateDoc,
  deleteDoc,
  deleteField,
  getDoc,
  query,
  orderBy,
  where,
  writeBatch,
} from '@angular/fire/firestore';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatOptionModule } from '@angular/material/core';
import { FormsModule, ReactiveFormsModule, FormControl } from '@angular/forms';
import { AuthService } from 'src/app/services/apps/authentication/auth.service';
import {
  computeDaysRemaining,
  isCreditOrderExpired,
} from 'src/app/utils/credit-validity.util';
import { calculateCreditOrderBalance } from 'src/app/utils/client-credit-aggregate.util';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { AppPageHeaderComponent } from 'src/app/components/page-header/page-header.component';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { DependencyCheckService } from 'src/app/services/dependency-check.service';
import { DependencyBlockDialogComponent } from 'src/app/shared/dependency-block-dialog/dependency-block-dialog.component';

export interface Order {
  id: string;
  clientName: string;
  openingBalance: number; // Créditos iniciais
  usedBalance: number; // Créditos utilizados
  reservedBalance: number; // Reservados no cliente (snapshot)
  remainingBalance: number; // Créditos restantes
  daysRemaining: number | null; // Dias até expiração
  status: 'Pendente' | 'Aprovado' | 'Rejeitado' | 'Expirado';
  createdAt: Date;
  expirationDate: Date; // Data de expiração
}

@Component({
  selector: 'app-credit-orders',
  standalone: true,
  imports: [
    CommonModule,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatSnackBarModule,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatOptionModule,
    RouterModule,
    FormsModule,
    ReactiveFormsModule,
    TranslateModule,
    AppPageHeaderComponent,
    MatDialogModule,
  ],
  templateUrl: './credit-orders.component.html',
  styleUrls: ['./credit-orders.component.scss'],
})
export class CreditOrdersComponent implements OnInit {
  displayedColumns: string[] = [
    'clientName',
    'status',
    'openingBalance',
    'usedBalance',
    'reservedBalance',
    'remainingBalance',
    'expirationDate',
    'daysRemaining',
    'createdAt',
    'actions',
  ];

  userRole: any;
  dataSource = new MatTableDataSource<Order>();

  startDate: Date | null = null;
  endDate: Date | null = null;
  selectedStatus: string = '';
  originalData: Order[] = [];
  clientsList: { id: string; name: string }[] = [];
  clientsFiltered: { id: string; name: string }[] = [];
  clientSearchCtrl = new FormControl('');
  selectedClient: string = '';

  editingExpirationId: string | null = null;
  editingExpirationDate: Date | null = null;
  editingExpirationDateStr: string = '';

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  constructor(
    private firestore: Firestore,
    private snackBar: MatSnackBar,
    private router: Router,
    private authService: AuthService,
    private dialog: MatDialog,
    private dependencyCheck: DependencyCheckService,
    private translate: TranslateService,
    private route: ActivatedRoute
  ) {}

  async ngOnInit(): Promise<void> {
    const clientIdFromUrl = this.route.snapshot.queryParamMap.get('clientId');
    await this.loadOrders();
    if (clientIdFromUrl && this.clientsList.some((c) => c.id === clientIdFromUrl)) {
      this.selectedClient = clientIdFromUrl;
      this.applyFilter();
    }
  }

  private getStatusPriority(status: string): number {
    // Define a prioridade para cada status
    switch (status) {
      case 'Pendente':
        return 1;
      case 'Aprovado':
        return 2;
      case 'Rejeitado':
        return 3;
      case 'Expirado':
        return 4;
      default:
        return 5; // Prioridade mais baixa para status desconhecidos
    }
  }

  private async loadOrders(): Promise<void> {
    try {
      this.userRole = await this.authService.getCurrentUserRole();
      const userClientIds = await this.authService.getCurrentUserClientIds();
      const clientId = userClientIds.length > 0 ? userClientIds[0] : null;

      const clientsCollection = collection(this.firestore, 'clients');
      let clientsSnapshot;

      if (this.userRole === 'admin_master') {
        // Admin_master vê todos os clientes
        clientsSnapshot = await getDocs(clientsCollection);
      } else if (userClientIds.length > 0) {
        // Admin_client vê apenas seus clientes vinculados
        clientsSnapshot = await getDocs(query(clientsCollection, where('__name__', 'in', userClientIds)));
      } else {
        clientsSnapshot = await getDocs(query(clientsCollection, where('__name__', '==', 'nonexistent')));
      }

      const reservedByClient: Record<string, number> = {};
      this.clientsList = clientsSnapshot.docs.map((doc) => {
        const data = doc.data();
        reservedByClient[doc.id] = data['reservedCredits'] ?? 0;
        return {
          id: doc.id,
          name: data['companyName'] || 'Não identificado',
        };
      });
      this.clientsFiltered = [...this.clientsList];
      this.clientSearchCtrl.valueChanges.subscribe(s => {
        const q = (s || '').toLowerCase();
        this.clientsFiltered = this.clientsList.filter(c => c.name.toLowerCase().includes(q));
      });

      if (this.userRole === 'admin_master') {
        await this.expireOrders();
        await this.sincronizarCreditosClientes();
      }

      const ordersCollection = collection(this.firestore, 'creditOrders');
      let ordersSnapshot;

      if (this.userRole === 'admin_client' && userClientIds.length > 0) {
        ordersSnapshot = await getDocs(
          query(ordersCollection, where('clientId', 'in', userClientIds))
        );
      } else if (this.userRole === 'admin_master') {
        ordersSnapshot = await getDocs(query(ordersCollection));
      } else {
        ordersSnapshot = { docs: [] };
      }

      const clientsMap: Record<string, string> = this.clientsList.reduce(
        (acc: any, client) => {
          acc[client.id] = client.name;
          return acc;
        },
        {}
      );

      const orders = ordersSnapshot.docs.map((doc) => {
        const data = doc.data();
        const validityDate = data['validityDate']?.toDate?.() ?? null;
        const now = new Date();
        const daysRemaining = computeDaysRemaining(validityDate, now);
        const balance = calculateCreditOrderBalance(data, now);
        const status =
          data['status'] === 'Aprovado' && isCreditOrderExpired(validityDate, now)
            ? 'Expirado'
            : data['status'];

        return {
          id: doc.id,
          clientId: data['clientId'],
          clientName: clientsMap[data['clientId']] || 'Não identificado',
          openingBalance: balance.creditsPurchased,
          usedBalance: balance.creditsUsed,
          reservedBalance: reservedByClient[data['clientId']] ?? 0,
          remainingBalance: balance.creditsAvailable,
          daysRemaining,
          expirationDate: validityDate,
          status,
          createdAt: data['createdAt']?.toDate(),
        } as Order;
      });

      this.originalData = orders;
      this.dataSource.data = orders;
      this.dataSource.paginator = this.paginator;
      this.dataSource.sort = this.sort;
    } catch (error) {
      console.error('Erro ao carregar pedidos:', error);
      this.snackBar.open(this.translate.instant('Erro ao carregar pedidos.'), this.translate.instant('Fechar'), {
        duration: 3000,
      });
    }
  }

  resetClientSearch(): void {
    this.clientSearchCtrl.setValue('', { emitEvent: false });
    this.clientsFiltered = [...this.clientsList];
  }

  applyFilter(): void {
    if (this.startDate && this.endDate && this.startDate > this.endDate) {
      this.snackBar.open(
        this.translate.instant('A data inicial não pode ser maior que a data final.'),
        this.translate.instant('Fechar'),
        { duration: 3000 }
      );
      return;
    }

    const filteredData = this.originalData.filter((order: any) => {
      const matchesStatus =
        !this.selectedStatus || order.status === this.selectedStatus;
      const matchesClient =
        !this.selectedClient || order.clientId === this.selectedClient;
      const matchesDate =
        (!this.startDate || order.createdAt >= this.startDate) &&
        (!this.endDate || order.createdAt <= this.endDate);

      return matchesStatus && matchesClient && matchesDate;
    });

    this.dataSource.data = filteredData;
    this.dataSource.paginator?.firstPage();
  }

  applyTextFilter(event: Event): void {
    const filterValue = (event.target as HTMLInputElement).value
      .trim()
      .toLowerCase();
    this.dataSource.filter = filterValue;
  }

  resetFilters(): void {
    this.startDate = null;
    this.endDate = null;
    this.selectedStatus = '';
    this.selectedClient = '';

    this.loadOrders();
    this.dataSource.paginator?.firstPage();
  }

  private coerceFirestoreDate(value: unknown): Date | null {
    if (!value) return null;
    if (value instanceof Date && !Number.isNaN(value.getTime())) {
      return value;
    }
    if (typeof value === 'object' && value !== null && 'toDate' in value) {
      const candidate = value as { toDate?: () => Date };
      if (typeof candidate.toDate === 'function') {
        const parsed = candidate.toDate();
        if (parsed instanceof Date && !Number.isNaN(parsed.getTime())) {
          return parsed;
        }
      }
    }
    return null;
  }

  private formatDatePtBr(date: Date): string {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
  }

  async approveOrder(orderId: string): Promise<void> {
    try {
      const orderDoc = doc(this.firestore, `creditOrders/${orderId}`);
      const orderSnapshot = await getDoc(orderDoc);
      const orderData = orderSnapshot.data();

      if (!orderData) throw new Error('Pedido não encontrado.');

      const clientId = orderData['clientId'];
      const creditsToAdd: number = orderData['credits'];

      const now = new Date();
      const startDate = this.coerceFirestoreDate(orderData['startDate']);
      const validityFromOrder = this.coerceFirestoreDate(orderData['validityDate']);

      let validityDate: Date;
      if (validityFromOrder) {
        validityDate = validityFromOrder;
      } else {
        const base = startDate && startDate > now ? startDate : now;
        validityDate = new Date(base);
        validityDate.setFullYear(validityDate.getFullYear() + 1);
      }

      await updateDoc(orderDoc, {
        status: 'Aprovado',
        remainingCredits: creditsToAdd,
        approvedAt: now,
        validityDate,
        ...(startDate ? { startDate } : {}),
      });

      // Recalcula saldo do cliente a partir dos pedidos aprovados válidos
      await this.sincronizarCreditosCliente(clientId);

      const validadeLabel = this.formatDatePtBr(validityDate);
      this.snackBar.open(
        this.translate.instant('Pedido aprovado! Créditos adicionados. Validade: {{validade}}.', {
          validade: validadeLabel,
        }),
        this.translate.instant('Fechar'),
        { duration: 4000 }
      );
      await this.loadOrders();
    } catch (error) {
      console.error('Erro ao aprovar pedido:', error);
        this.snackBar.open(this.translate.instant('Erro ao aprovar pedido.'), this.translate.instant('Fechar'), { duration: 3000 });
    }
  }

  async rejectOrder(orderId: string): Promise<void> {
    try {
      const orderDoc = doc(this.firestore, `creditOrders/${orderId}`);

      // Atualiza o status do pedido para "Rejeitado"
      await updateDoc(orderDoc, { status: 'Rejeitado' });

        this.snackBar.open(this.translate.instant('Pedido rejeitado com sucesso!'), this.translate.instant('Fechar'), {
        duration: 3000,
      });

      await this.loadOrders();
    } catch (error) {
      console.error('Erro ao rejeitar pedido:', error);
        this.snackBar.open(this.translate.instant('Erro ao rejeitar pedido.'), this.translate.instant('Fechar'), {
        duration: 3000,
      });
    }
  }

  async deleteOrder(orderId: string): Promise<void> {
    // Verificação prévia: pedido com créditos já usados não pode ser excluído
    const depResult = await this.dependencyCheck.checkCreditOrder(orderId);
    if (!depResult.canDelete) {
      this.dialog.open(DependencyBlockDialogComponent, {
        width: '560px',
        data: { entityLabel: depResult.entityLabel, blockers: depResult.blockers },
      });
      return;
    }

    try {
      const orderDoc = doc(this.firestore, `creditOrders/${orderId}`);
      const orderSnapshot = await getDoc(orderDoc);
      const orderData = orderSnapshot.data();

      if (!orderData) {
        throw new Error('Pedido não encontrado.');
      }

      const clientId: string = orderData['clientId'];

      // Exclui o pedido
      await deleteDoc(orderDoc);

      // Atualiza a tabela localmente
      this.dataSource.data = this.dataSource.data.filter(
        (order) => order.id !== orderId
      );

      // Recalcula credits/creditsUsed/reservedCredits a partir dos dados reais
      // (inclui FIFO + reservas ativas) — não usa o valor bruto do pedido excluído
      await this.sincronizarCreditosCliente(clientId);

      this.snackBar.open(
        this.translate.instant('Pedido excluído e créditos atualizados com sucesso!'),
        this.translate.instant('Fechar'),
        { duration: 3000 }
      );
    } catch (error) {
      console.error('Erro ao excluir pedido:', error);
        this.snackBar.open(this.translate.instant('Erro ao excluir pedido.'), this.translate.instant('Fechar'), {
        duration: 3000,
      });
    }
  }

  /**
   * Sincroniza créditos de UM único cliente a partir das fontes de verdade.
   * Confia nos remainingCredits dos pedidos (mantidos por transações individuais)
   * e nos campos creditReserved/creditConsumed dos participantes.
   */
  private async sincronizarCreditosCliente(clientId: string): Promise<void> {
    try {
      const now = new Date();

      // 1. Saldo disponível = soma dos remainingCredits dos pedidos válidos
      const ordersSnap = await getDocs(
        query(
          collection(this.firestore, 'creditOrders'),
          where('clientId', '==', clientId),
          where('status', '==', 'Aprovado')
        )
      );
      const available = ordersSnap.docs
        .filter(d => {
          const v = d.data()['validityDate']?.toDate();
          return !isCreditOrderExpired(v, now);
        })
        .reduce((s, d) => {
          const orderData = d.data();
          const remaining =
            typeof orderData['remainingCredits'] === 'number'
              ? orderData['remainingCredits']
              : (orderData['credits'] as number) || 0;
          return s + Math.max(0, remaining);
        }, 0);

      // 2. Reservados = avaliados com creditReserved:true e creditConsumed:false
      const reservedSnap = await getDocs(
        query(
          collection(this.firestore, 'participants'),
          where('clientId', '==', clientId),
          where('creditReserved', '==', true),
          where('creditConsumed', '==', false)
        )
      );
      const reserved = reservedSnap.size;

      // 3. Consumidos = avaliados com creditConsumed:true
      const consumedSnap = await getDocs(
        query(
          collection(this.firestore, 'participants'),
          where('clientId', '==', clientId),
          where('creditConsumed', '==', true)
        )
      );
      const consumed = consumedSnap.size;

      await updateDoc(doc(this.firestore, `clients/${clientId}`), {
        credits: available,
        reservedCredits: reserved,
        consumedCredits: consumed,
      });
    } catch (error) {
      console.error(`Erro ao sincronizar créditos do cliente ${clientId}:`, error);
    }
  }

  private async expireOrders(): Promise<void> {
    try {
      const ordersCollection = collection(this.firestore, 'creditOrders');
      const ordersSnapshot = await getDocs(ordersCollection);

      const now = new Date();
      const expiredOrders: { orderId: string; clientId: string }[] = [];

      ordersSnapshot.docs.forEach((d) => {
        const orderData = d.data();
        const validityDate = orderData['validityDate']?.toDate();
        if (
          orderData['status'] === 'Aprovado' &&
          isCreditOrderExpired(validityDate, now)
        ) {
          expiredOrders.push({ orderId: d.id, clientId: orderData['clientId'] });
        }
      });

      if (expiredOrders.length === 0) return;

      // ── Batch 1: marca pedidos como Expirado ────────────────────────────
      const orderBatch = writeBatch(this.firestore);
      for (const { orderId } of expiredOrders) {
        const orderData = ordersSnapshot.docs.find((d) => d.id === orderId)?.data();
        const rawRemaining = orderData?.['remainingCredits'];
        const remainingAtExpiry =
          typeof rawRemaining === 'number'
            ? Math.max(0, rawRemaining)
            : Math.max(0, (orderData?.['credits'] as number) || 0);
        orderBatch.update(doc(this.firestore, `creditOrders/${orderId}`), {
          status: 'Expirado',
          expiredUnusedCredits: remainingAtExpiry,
          remainingCredits: 0,
        });
      }
      await orderBatch.commit();

      // Recalcula saldo de cada cliente afetado pela expiração
      const affectedClientIds = new Set(
        expiredOrders.map(o => o.clientId).filter(Boolean)
      );
      for (const clientId of affectedClientIds) {
        await this.sincronizarCreditosCliente(clientId);
      }
    } catch (error) {
      console.error('Erro ao processar pedidos expirados:', error);
    }
  }

  openNewOrderForm(): void {
    this.router.navigate(['/orders/new']);
  }

  startEditExpiration(orderId: string, currentDate: Date): void {
    this.editingExpirationId = orderId;
    const d = currentDate ? new Date(currentDate) : new Date();
    this.editingExpirationDate = d;
    this.editingExpirationDateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  setEditingDate(value: string): void {
    this.editingExpirationDateStr = value;
    this.editingExpirationDate = value ? new Date(value + 'T12:00:00') : null;
  }

  cancelEditExpiration(): void {
    this.editingExpirationId = null;
    this.editingExpirationDate = null;
  }

  async saveExpirationDate(orderId: string): Promise<void> {
    if (!this.editingExpirationDate) return;
    try {
      const orderRef = doc(this.firestore, `creditOrders/${orderId}`);
      const orderSnap = await getDoc(orderRef);
      if (!orderSnap.exists()) return;

      const orderData = orderSnap.data();
      const currentStatus: string = orderData['status'];
      const now = new Date();
      const newDate = this.editingExpirationDate;

      const update: Record<string, any> = { validityDate: newDate };

      // Reativa somente os créditos não utilizados antes do vencimento.
      if (currentStatus === 'Expirado' && !isCreditOrderExpired(newDate, now)) {
        update['status'] = 'Aprovado';
        update['remainingCredits'] =
          typeof orderData['expiredUnusedCredits'] === 'number'
            ? orderData['expiredUnusedCredits']
            : orderData['credits'] || 0;
        update['expiredUnusedCredits'] = deleteField();
      }
      // Ao expirar manualmente, guarda o saldo disponível antes de zerá-lo.
      else if (
        currentStatus === 'Aprovado' &&
        isCreditOrderExpired(newDate, now)
      ) {
        update['status'] = 'Expirado';
        update['expiredUnusedCredits'] =
          typeof orderData['remainingCredits'] === 'number'
            ? orderData['remainingCredits']
            : orderData['credits'] || 0;
        update['remainingCredits'] = 0;
      }
      // Pendente / Rejeitado → apenas atualiza a data, sem alterar status

      await updateDoc(orderRef, update);
      this.cancelEditExpiration();
        this.snackBar.open(this.translate.instant('Data de expiração atualizada!'), this.translate.instant('Fechar'), { duration: 3000 });
      await this.loadOrders(); // executa expireOrders + sincronizarCreditosClientes
    } catch (error) {
      console.error('Erro ao atualizar data de expiração:', error);
        this.snackBar.open(this.translate.instant('Erro ao atualizar data de expiração.'), this.translate.instant('Fechar'), { duration: 3000 });
    }
  }

  private async sincronizarCreditosClientes(): Promise<void> {
    try {
      // Delega para o método por cliente, coletando todos os clientIds afetados
      const ordersSnap = await getDocs(
        query(collection(this.firestore, 'creditOrders'), where('status', '==', 'Aprovado'))
      );
      const clientIds = new Set<string>(
        ordersSnap.docs.map(d => d.data()['clientId']).filter(Boolean)
      );
      for (const clientId of clientIds) {
        await this.sincronizarCreditosCliente(clientId);
      }
    } catch (error) {
      console.error('Erro ao sincronizar créditos:', error);
    }
  }
}
