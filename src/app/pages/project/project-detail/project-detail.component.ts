import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import {
  Firestore,
  doc,
  setDoc,
  getDoc,
  collection,
  getDocs,
  addDoc,
  updateDoc,
  query,
  where,
} from '@angular/fire/firestore';
import {
  FormGroup,
  FormControl,
  Validators,
  ReactiveFormsModule,
} from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { CommonModule, Location } from '@angular/common';
import { MaterialModule } from 'src/app/material.module';
import { AuthService } from 'src/app/services/apps/authentication/auth.service';
import { loadClientListForScope } from 'src/app/utils/client-scope.util';
import { MatSelectSearchModule } from 'mat-select-search';
import { MatSelectModule } from '@angular/material/select';
import { AppPageHeaderComponent } from 'src/app/components/page-header/page-header.component';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { fetchAssessmentsForClientScope } from 'src/app/utils/assessment-templates.util';
import {
  fetchReportTemplatesForClientScope,
  formatReportTemplateOptionLabel,
  ensureReportTemplateInList,
  ReportTemplateListItem,
} from 'src/app/utils/report-templates.util';
import {
  friendlyMailTypeKey,
  isInviteMailType,
  isReminderMailType,
  mailTemplateVisibleForClient,
} from 'src/app/utils/mail-templates.util';
import { MatDialog } from '@angular/material/dialog';

interface ProjectMailTemplateSummaryRow {
  kind: 'invite' | 'reminder';
  templateId: string;
  name: string;
  typeLabel: string;
  /** Texto opcional (escopo, estatística de vínculos etc.). */
  meta?: string;
}
import { UsersComponent } from '../../users/users.component';
import { ProjectService } from 'src/app/services/project.service';
import { ConfirmDialogComponent } from '../../clients/clients-list/confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'app-project-detail',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    CommonModule,
    MaterialModule,
    MatSelectSearchModule,
    MatSelectModule,
    AppPageHeaderComponent,
    TranslateModule,
    ConfirmDialogComponent,
  ],
  templateUrl: './project-detail.component.html',
  styleUrls: ['./project-detail.component.scss'],
})
export class ProjectDetailComponent implements OnInit {
  form: FormGroup = new FormGroup({
    name: new FormControl('', Validators.required),
    deadline: new FormControl('', Validators.required),
    status: new FormControl('Em andamento', Validators.required),
    assessmentId: new FormControl(''),
    reportTemplateId: new FormControl('', Validators.required),
    responsible: new FormControl(''),
    clientId: new FormControl('', Validators.required),
    groupIds: new FormControl([], Validators.required),
  });

  readonly today: Date = (() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  })();

  filterDates = (date: Date | null): boolean => {
    return date ? date >= this.today : false;
  };

  isEditMode = false;
  projectId: string | null = null;
  clientId: string | null = null;
  /** Rota interna para voltar (ex.: /assessments/participants). */
  returnToUrl: string | null = null;
  clients: { id: string; name: string }[] = [];
  groups: { id: string; name: string }[] = [];
  assessments: { id: string; name: string; isGlobalTemplate?: boolean }[] = [];
  reportTemplates: ReportTemplateListItem[] = [];
  /** Convites e lembretes vinculados ao projeto (modelos de e-mail). */
  projectMailTemplateSummary: ProjectMailTemplateSummaryRow[] = [];
  usersInGroups: { id: string; name: string; groupNames: string[] }[] = [];
  isLoading = false;
  isConcluding = false;
  projectStatus: string = '';
  currentUserRole: string = '';
  currentUserId: string = '';
  /** NOVO-82: créditos reservados/consumidos neste projeto (avaliados). */
  projectCreditsReserved = 0;
  projectCreditsConsumed = 0;

  /** Nome do formulário (avaliação) para exibição quando o campo está travado na edição. */
  lockedAssessmentName = '';

  get canConfigureReminders(): boolean {
    return ['admin_master', 'admin_client', 'viewer'].includes(this.currentUserRole);
  }

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private firestore: Firestore,
    private snackBar: MatSnackBar,
    private location: Location,
    private authService: AuthService,
    private dialog: MatDialog,
    private projectService: ProjectService,
    private translate: TranslateService,
  ) {}

  ngOnInit(): void {
    this.projectId = this.route.snapshot.paramMap.get('id');

    // Recarrega formulários sempre que o cliente mudar
    this.form.get('clientId')?.valueChanges.subscribe(async (clientId) => {
      this.assessments = [];
      this.reportTemplates = [];
      this.form.patchValue({ groupIds: [] }, { emitEvent: false });
      this.usersInGroups = [];
      if (clientId) {
        await Promise.all([
          this.loadAssessments(clientId),
          this.loadReportTemplates(clientId),
          this.loadUserGroups(clientId),
        ]);
      } else {
        this.groups = [];
      }
    });

    this.route.queryParamMap.subscribe(async (params) => {
      this.clientId = params.get('clientId');
      const returnTo = params.get('returnTo');
      this.returnToUrl =
        returnTo && returnTo.startsWith('/') && !returnTo.startsWith('//')
          ? returnTo
          : null;

      const currentUser = await this.authService.getCurrentUser();

      if (!currentUser) {
        this.snackBar.open(this.translate.instant('Erro ao obter dados do usuário.'), this.translate.instant('Fechar'), {
          duration: 3000,
        });
        return;
      }

      this.currentUserRole = currentUser.role || '';
      this.currentUserId = currentUser.uid || '';

      if (currentUser.role === 'admin_master') {
        await this.loadClients();
      } else if (currentUser.role === 'admin_client') {
        const allowedIds = await this.authService.getCurrentUserClientIds();
        const effectiveClientId = this.clientId || allowedIds[0] || null;
        if (!effectiveClientId || !allowedIds.includes(effectiveClientId)) {
          this.snackBar.open(
            this.translate.instant('Cliente não identificado. Redirecionando...'),
            this.translate.instant('Fechar'),
            { duration: 3000 }
          );
          this.router.navigate(['/projects']);
          return;
        }
        this.clientId = effectiveClientId;
        this.form.get('clientId')?.setValue(effectiveClientId);
        this.form.get('clientId')?.disable();
        // NOTA: o valueChanges do clientId já disparou com setValue acima
        // e fará o carregamento de assessments, reportTemplates e userGroups
      } else {
        this.snackBar.open(
          this.translate.instant('Cliente não identificado. Redirecionando...'),
          this.translate.instant('Fechar'),
          { duration: 3000 }
        );
        this.router.navigate(['/projects']);
        return;
      }

      if (this.projectId) {
        this.isEditMode = true;
        this.loadProjectDetails(this.projectId);
      }
    });
  }

  async loadClients(): Promise<void> {
    try {
      const role = this.currentUserRole;
      const clientIds = await this.authService.getCurrentUserClientIds();
      this.clients = await loadClientListForScope(
        this.firestore,
        role === 'admin_master',
        clientIds
      ).then((list) =>
        list.map((c) => ({ id: c.id, name: c.name || 'Sem Nome' }))
      );
    } catch (error) {
      console.error('Erro ao carregar clientes:', error);
      this.snackBar.open(this.translate.instant('Erro ao carregar clientes.'), this.translate.instant('Fechar'), {
        duration: 3000,
      });
    }
  }

  async loadAssessments(clientId: string): Promise<void> {
    try {
      this.assessments = await fetchAssessmentsForClientScope(
        this.firestore,
        clientId
      );
    } catch (error) {
      console.error('Erro ao carregar formulários:', error);
    }
  }

  reportTemplateLabel(t: ReportTemplateListItem): string {
    return formatReportTemplateOptionLabel(t, {
      global: this.translate.instant('reportTemplates.scope.global'),
      otherClientPrefix: this.translate.instant('reportTemplates.scope.otherClient'),
    });
  }

  async loadReportTemplates(clientId: string): Promise<void> {
    try {
      const includeAllClients = this.currentUserRole === 'admin_master';
      const clientNames =
        this.clients.length > 0 ? new Map(this.clients.map((c) => [c.id, c.name])) : undefined;
      let list = await fetchReportTemplatesForClientScope(this.firestore, clientId, {
        includeAllClients,
        clientNames,
      });
      const linkedId = this.form.get('reportTemplateId')?.value as string | undefined;
      list = await ensureReportTemplateInList(
        this.firestore,
        list,
        linkedId,
        clientId,
        clientNames
      );
      this.reportTemplates = list;
    } catch (error) {
      console.error('Erro ao carregar templates de relatório:', error);
    }
  }

  async loadProjectMailTemplateSummary(clientId: string, projectId: string): Promise<void> {
    this.projectMailTemplateSummary = [];
    const rowKey = (kind: 'invite' | 'reminder', templateId: string) => `${kind}:${templateId}`;
    const seen = new Set<string>();
    const pushRow = (row: ProjectMailTemplateSummaryRow): void => {
      const k = rowKey(row.kind, row.templateId);
      if (seen.has(k)) return;
      seen.add(k);
      this.projectMailTemplateSummary.push(row);
    };

    try {
      const snapshot = await getDocs(
        query(
          collection(this.firestore, 'mailTemplates'),
          where('projectId', '==', projectId)
        )
      );
      const byProject = snapshot.docs
        .map((d) => ({ id: d.id, data: d.data() as Record<string, unknown> }))
        .filter(({ data }) => String(data['projectId'] || '') === projectId)
        .filter(({ data }) => mailTemplateVisibleForClient(data, clientId));

      for (const { id, data } of byProject) {
        const emailType = String(data['emailType'] || '');
        const name = String(data['name'] || 'Sem nome');
        const typeLabel = friendlyMailTypeKey(emailType);
        const scopeMeta = this.translate.instant('projects.emails.scopeProjectModel');
        if (isInviteMailType(emailType)) {
          pushRow({
            kind: 'invite',
            templateId: id,
            name,
            typeLabel,
            meta: scopeMeta,
          });
        } else if (isReminderMailType(emailType)) {
          pushRow({
            kind: 'reminder',
            templateId: id,
            name,
            typeLabel,
            meta: scopeMeta,
          });
        }
      }

      const settingsDoc = await getDoc(
        doc(this.firestore, 'reminderSettings', `${clientId}_${projectId}`)
      );
      if (settingsDoc.exists()) {
        const data = settingsDoc.data() || {};
        const ids = [
          data['templateId'],
          data['templateIdAvaliado'],
          data['templateIdAvaliador'],
        ].filter((id): id is string => typeof id === 'string' && !!id);
        const uniqueIds = [...new Set(ids)];
        for (const templateId of uniqueIds) {
          if (byProject.some((t) => t.id === templateId)) {
            continue;
          }
          const tDoc = await getDoc(doc(this.firestore, 'mailTemplates', templateId));
          if (!tDoc.exists()) continue;
          const tData = tDoc.data() as Record<string, unknown>;
          if (!mailTemplateVisibleForClient(tData, clientId)) continue;
          const emailType = String(tData['emailType'] || '');
          if (!isReminderMailType(emailType)) continue;
          pushRow({
            kind: 'reminder',
            templateId,
            name: String(tData['name'] || 'Sem nome'),
            typeLabel: friendlyMailTypeKey(emailType),
            meta: this.translate.instant('projects.emails.scopeReminderSettings'),
          });
        }
      }

      const linksSnap = await getDocs(
        query(
          collection(this.firestore, 'assessmentLinks'),
          where('projectId', '==', projectId)
        )
      );

      const linkCountByTemplate = new Map<string, number>();
      const templateIdsFromLinks = new Set<string>();
      for (const linkDoc of linksSnap.docs) {
        const d = linkDoc.data() as Record<string, unknown>;
        const tid = String(d['emailTemplate'] || '').trim();
        if (!tid) continue;
        templateIdsFromLinks.add(tid);
        linkCountByTemplate.set(tid, (linkCountByTemplate.get(tid) || 0) + 1);
      }

      for (const templateId of templateIdsFromLinks) {
        if (byProject.some((t) => t.id === templateId)) {
          continue;
        }
        const tDoc = await getDoc(doc(this.firestore, 'mailTemplates', templateId));
        if (!tDoc.exists()) continue;
        const tData = tDoc.data() as Record<string, unknown>;
        if (!mailTemplateVisibleForClient(tData, clientId)) continue;
        const emailType = String(tData['emailType'] || '');
        if (!isInviteMailType(emailType)) continue;
        const n = linkCountByTemplate.get(templateId) || 0;
        pushRow({
          kind: 'invite',
          templateId,
          name: String(tData['name'] || 'Sem nome'),
          typeLabel: friendlyMailTypeKey(emailType),
          meta:
            n > 0
              ? this.translate.instant('projects.emails.inviteLinksMeta', { count: String(n) })
              : this.translate.instant('projects.emails.scopeInviteDispatch'),
        });
      }
    } catch (error) {
      console.error('Erro ao carregar modelos de e-mail do projeto:', error);
    }
  }

  private async loadProjectCreditSummary(projectId: string): Promise<void> {
    try {
      const participantsRef = collection(this.firestore, 'participants');
      const snap = await getDocs(
        query(participantsRef, where('projectId', '==', projectId), where('type', '==', 'avaliado'))
      );
      let reserved = 0;
      let consumed = 0;
      snap.docs.forEach((d) => {
        const data = d.data();
        if (data['creditConsumed'] === true) {
          consumed += 1;
        } else if (data['creditReserved'] === true) {
          reserved += 1;
        }
      });
      this.projectCreditsReserved = reserved;
      this.projectCreditsConsumed = consumed;
    } catch (error) {
      console.error('Erro ao carregar créditos do projeto:', error);
      this.projectCreditsReserved = 0;
      this.projectCreditsConsumed = 0;
    }
  }

  async loadUserGroups(clientId?: string | null): Promise<void> {
    try {
      const effectiveClientId =
        clientId ?? this.form.get('clientId')?.value ?? this.clientId ?? null;

      const groupsCollection = collection(this.firestore, 'userGroups');
      let snapshot;

      if (this.currentUserRole === 'admin_client') {
        const clientIds = await this.authService.getCurrentUserClientIds();
        if (clientIds.length === 0) {
          this.groups = [];
          return;
        }
        snapshot = await getDocs(
          query(groupsCollection, where('clientId', 'in', clientIds))
        );
      } else if (this.currentUserRole === 'admin_master') {
        if (!effectiveClientId) {
          this.groups = [];
          return;
        }
        snapshot = await getDocs(
          query(groupsCollection, where('clientId', '==', effectiveClientId))
        );
      } else {
        this.groups = [];
        return;
      }

      this.groups = snapshot.docs
        .map((docSnap) => ({
          id: docSnap.id,
          name: docSnap.data()['name'] as string,
        }))
        .sort((a, b) => (a.name || '').localeCompare(b.name || '', 'pt-BR'));
    } catch (error) {
      console.error('Erro ao carregar grupos de usuários:', error);
      this.snackBar.open(this.translate.instant('Erro ao carregar grupos de usuários.'), this.translate.instant('Fechar'), {
        duration: 3000,
      });
    }
  }

  async loadProjectDetails(id: string): Promise<void> {
    this.isLoading = true;
    try {
      const projectDoc = doc(this.firestore, `projects/${id}`);
      const projectSnapshot = await getDoc(projectDoc);

      if (projectSnapshot.exists()) {
        const projectData = projectSnapshot.data();

        if (this.currentUserRole === 'admin_client') {
          const allowedIds = await this.authService.getCurrentUserClientIds();
          const projectClientId = String(projectData['clientId'] || '');
          if (!projectClientId || !allowedIds.includes(projectClientId)) {
            this.snackBar.open(
              this.translate.instant('Você não tem permissão para acessar este projeto.'),
              this.translate.instant('Fechar'),
              { duration: 4000 }
            );
            this.router.navigate(['/projects']);
            return;
          }
        }

        // Converter deadline para um objeto Date, se necessário
        if (projectData['deadline'] && projectData['deadline'].seconds) {
          projectData['deadline'] = new Date(
            projectData['deadline'].seconds * 1000
          );
        }

        this.projectStatus = projectData['status'] || '';
        this.form.patchValue(projectData);
        const clientId = projectData['clientId'] as string | undefined;
        if (clientId) {
          await Promise.all([
            this.loadAssessments(clientId),
            this.loadReportTemplates(clientId),
            this.loadUserGroups(clientId),
            this.loadProjectMailTemplateSummary(clientId, id),
          ]);
        }
        await this.updateUsersInGroups();
        await this.loadProjectCreditSummary(id);
        await this.applyStructuralFieldLocks();
      } else {
        this.snackBar.open(this.translate.instant('Projeto não encontrado!'), this.translate.instant('Fechar'), {
          duration: 3000,
        });
        this.router.navigate(['/projects']);
      }
    } catch (error) {
      console.error('Erro ao carregar projeto:', error);
      this.snackBar.open(this.translate.instant('Erro ao carregar projeto.'), this.translate.instant('Fechar'), {
        duration: 3000,
      });
    } finally {
      this.isLoading = false;
    }
  }

  /**
   * Após criado, cliente e formulário não podem mudar (participantes, links e relatórios dependem deles).
   * Template de relatório permanece editável.
   */
  private async applyStructuralFieldLocks(): Promise<void> {
    if (!this.isEditMode) {
      return;
    }

    this.form.get('clientId')?.disable({ emitEvent: false });
    this.form.get('assessmentId')?.disable({ emitEvent: false });

    const assessmentId = this.form.get('assessmentId')?.value as string | undefined;
    if (assessmentId) {
      const inList = this.assessments.some((a) => a.id === assessmentId);
      if (!inList) {
        try {
          const snap = await getDoc(doc(this.firestore, 'assessments', assessmentId));
          if (snap.exists()) {
            const data = snap.data();
            this.assessments = [
              {
                id: assessmentId,
                name: data['name'] || 'Formulário do projeto',
              },
              ...this.assessments,
            ];
          }
        } catch {
          /* mantém lista atual */
        }
      }
      this.lockedAssessmentName =
        this.assessments.find((a) => a.id === assessmentId)?.name || this.lockedAssessmentName;
    }
  }

  async updateUsersInGroups(): Promise<void> {
    const selectedGroupIds: string[] = this.form.get('groupIds')?.value || [];
    // Map keyed by userId garante deduplicação — usuários em múltiplos grupos
    // aparecem uma única vez, acumulando os grupos a que pertencem
    const userMap = new Map<string, { id: string; name: string; groupNames: string[] }>();

    for (const groupId of selectedGroupIds) {
      const groupName = this.groups.find(g => g.id === groupId)?.name ?? groupId;
      const groupDocRef = doc(this.firestore, `userGroups/${groupId}`);
      const groupDoc = await getDoc(groupDocRef);
      if (!groupDoc.exists()) continue;

      const userIds: string[] = groupDoc.data()?.['userIds'] ?? [];
      for (const userId of userIds) {
        if (userMap.has(userId)) {
          // Já carregado — só adiciona o grupo ao array
          userMap.get(userId)!.groupNames.push(groupName);
        } else {
          const userDoc = await getDoc(doc(this.firestore, `users/${userId}`));
          if (userDoc.exists()) {
            userMap.set(userId, {
              id: userDoc.id,
              name: userDoc.data()['name'],
              groupNames: [groupName],
            });
          }
        }
      }
    }
    this.usersInGroups = Array.from(userMap.values());
  }

  async saveProject(): Promise<void> {
    if (this.form.invalid) {
      const missingTemplate = this.form.get('reportTemplateId')?.hasError('required');
      this.snackBar.open(
        this.translate.instant(
          missingTemplate
            ? 'Selecione um template de relatório para o projeto.'
            : 'Preencha todos os campos obrigatórios!'
        ),
        this.translate.instant('Fechar'),
        { duration: 3000 }
      );
      return;
    }

    const deadlineControl = this.form.get('deadline');
    const deadlineValue = deadlineControl?.value;
    const deadlineDate = deadlineValue ? new Date(deadlineValue) : null;
    if (deadlineDate) deadlineDate.setHours(0, 0, 0, 0);
    const deadlineInPast = !!deadlineDate && deadlineDate < this.today;
    const isNewProject = !this.isEditMode || !this.projectId;

    if (isNewProject && (!deadlineDate || deadlineInPast)) {
      this.snackBar.open(this.translate.instant('O prazo de preenchimento não pode ser uma data anterior a hoje.'), this.translate.instant('Fechar'), {
        duration: 4000,
      });
      return;
    }

    if (this.isEditMode && deadlineInPast && deadlineControl?.dirty) {
      this.snackBar.open(this.translate.instant('O prazo de preenchimento não pode ser uma data anterior a hoje.'), this.translate.instant('Fechar'), {
        duration: 4000,
      });
      return;
    }

    this.isLoading = true;

    const projectData = {
      ...this.form.getRawValue(),
      updatedAt: new Date(),
    };

    try {
      if (this.isEditMode && this.projectId) {
        const projectDocRef = doc(this.firestore, `projects/${this.projectId}`);
        await setDoc(projectDocRef, projectData, { merge: true });
      } else {
        const projectsCollection = collection(this.firestore, 'projects');
        const projectRef = await addDoc(projectsCollection, {
          ...projectData,
          createdAt: new Date(),
        });
        this.projectId = projectRef.id; // Atualiza o projectId
      }

      // Atualizar os usuários associados aos grupos
      await this.updateUserProjects();

      this.snackBar.open(
        this.isEditMode
          ? this.translate.instant('Projeto atualizado com sucesso!')
          : this.translate.instant('Projeto adicionado com sucesso!'),
        this.translate.instant('Fechar'),
        { duration: 3000 }
      );
      this.navigateAfterProjectSave();
    } catch (error) {
      console.error('Erro ao salvar projeto:', error);
      this.snackBar.open(this.translate.instant('Erro ao salvar projeto.'), this.translate.instant('Fechar'), {
        duration: 3000,
      });
    } finally {
      this.isLoading = false;
    }
  }

  cancel() {
    this.router.navigate(['/projects']);
  }

  goBack(): void {
    if (this.returnToUrl) {
      void this.router.navigateByUrl(this.returnToUrl);
      return;
    }
    this.location.back();
  }

  private navigateAfterProjectSave(): void {
    if (this.returnToUrl) {
      void this.router.navigateByUrl(this.returnToUrl);
      return;
    }
    void this.router.navigate(['/projects']);
  }

  openUsersDialog(): void {
    const ref = this.dialog.open(UsersComponent, {
      width: '95vw',
      maxWidth: '1400px',
      maxHeight: '90vh',
      height: '90vh',
      panelClass: 'users-dialog-panel',
      autoFocus: false,
    });
    ref.afterClosed().subscribe(() => {
      void this.loadUserGroups();
    });
  }

  get canConcludeProject(): boolean {
    return (
      this.isEditMode &&
      this.projectStatus === 'Em andamento' &&
      ['admin_master', 'admin_client'].includes(this.currentUserRole)
    );
  }

  async concludeProject(): Promise<void> {
    if (!this.projectId) return;

    let creditsToConsume = 0;
    try {
      creditsToConsume = await this.projectService.countReservedEvaluatees(this.projectId);
    } catch {
      creditsToConsume = 0;
    }

    const creditsLine =
      creditsToConsume === 1
        ? this.translate.instant('projects.conclude.confirmCreditsOne')
        : this.translate.instant('projects.conclude.confirmCreditsMany', { count: creditsToConsume });

    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: '480px',
      data: {
        title: this.translate.instant('projects.conclude.confirmTitle'),
        message: `${this.translate.instant('projects.conclude.confirmBody')}\n\n${creditsLine}`,
        confirmText: this.translate.instant('projects.conclude.confirmAction'),
        cancelText: this.translate.instant('Cancelar'),
        type: 'warning',
      },
    });

    const confirmed = await dialogRef.afterClosed().toPromise();
    if (!confirmed) return;

    this.isConcluding = true;
    try {
      const { consumed } = await this.projectService.concludeProject(
        this.projectId,
        this.currentUserId || 'admin'
      );
      this.projectStatus = 'concluido';
      this.form.get('status')?.setValue('concluido');
      const snackKey =
        consumed === 1
          ? 'projects.conclude.successOne'
          : 'projects.conclude.successMany';
      this.snackBar.open(
        this.translate.instant(snackKey, { count: consumed }),
        this.translate.instant('Fechar'),
        { duration: 4000 }
      );
    } catch (error: any) {
      const msg: string = error?.message || '';
      if (msg.includes('Saldo insuficiente')) {
        this.snackBar.open(msg, 'Fechar', { duration: 6000 });
      } else {
        this.snackBar.open(this.translate.instant('Erro ao concluir projeto. Tente novamente.'), this.translate.instant('Fechar'), { duration: 3000 });
      }
      console.error('Erro ao concluir projeto:', error);
    } finally {
      this.isConcluding = false;
    }
  }

  async updateUserProjects(): Promise<void> {
    const selectedGroups = this.form.get('groupIds')?.value || [];

    for (const groupId of selectedGroups) {
      // Carregar o grupo
      const groupDocRef = doc(this.firestore, `userGroups/${groupId}`);
      const groupDoc = await getDoc(groupDocRef);

      if (groupDoc.exists()) {
        const groupData = groupDoc.data();
        const userIds = groupData?.['userIds'] || [];

        // Iterar sobre os usuários do grupo e atualizar o campo "project"
        for (const userId of userIds) {
          const userDocRef = doc(this.firestore, `users/${userId}`);
          const userDoc = await getDoc(userDocRef);

          if (userDoc.exists()) {
            const userData = userDoc.data();
            const userProject = userData?.['project'] || null;

            // Se o projeto estiver vazio, atribuir o ID do projeto
            if (!userProject) {
              await updateDoc(userDocRef, { project: this.projectId });
            } else {
              // Caso contrário, garantir que o projeto esteja atualizado
              await updateDoc(userDocRef, { project: this.projectId });
            }
          }
        }
      }
    }
  }

  openReminderSettings(): void {
    const clientId =
      this.form.get('clientId')?.value || this.clientId || null;
    if (!clientId || !this.projectId) {
      return;
    }
    this.router.navigate(['/settings'], {
      queryParams: { clientId, projectId: this.projectId },
    });
  }
}
