import { ChangeDetectorRef, Component, Inject, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Subject, takeUntil } from 'rxjs';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MaterialModule } from '../../../material.module';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ConfirmDialogService } from '../../../shared/confirm-dialog/confirm-dialog.service';
import {
  ReportTemplateScope,
  stripReportTemplateOptionSuffix,
} from '../../../utils/report-templates.util';

export interface ReportTemplateManageOption {
  id: string;
  name: string;
  scope: ReportTemplateScope;
}

export interface ReportTemplateManageDialogData {
  templates: ReportTemplateManageOption[];
  /** Cliente escolhido no topo da tela de Relatórios (destino da cópia). */
  targetClientName?: string;
  /** Admin master vê templates de todos os clientes só neste modal. */
  showTemplatesFromOtherClients?: boolean;
  /** Retorna o id do novo template ou null se falhou. */
  onCreate: (name: string) => Promise<string | null>;
  onDuplicate: (sourceId: string, name: string) => Promise<string | null>;
  onRename: (id: string, name: string) => Promise<boolean>;
  onListRefresh: () => Promise<ReportTemplateManageOption[]>;
  onUpdate: (id: string) => Promise<boolean>;
  onDelete: (id: string) => Promise<boolean>;
}

export interface ReportTemplateManageDialogResult {
  refresh: boolean;
  selectedTemplateId?: string;
}

export type ReportTemplateManageDialogMode = 'create' | 'manage';

@Component({
  selector: 'app-report-template-manage-dialog',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MaterialModule, TranslateModule],
  templateUrl: './report-template-manage-dialog.component.html',
  styleUrls: ['./report-template-manage-dialog.component.scss'],
})
export class ReportTemplateManageDialogComponent implements OnInit, OnDestroy {
  nomeNovoTemplate = new FormControl('');
  nomeDuplicata = new FormControl('');
  nomeRenomear = new FormControl('');
  selectedId = new FormControl('');
  /** Uma intenção por vez: criar do editor ou gerenciar/duplicar existentes. */
  dialogMode: ReportTemplateManageDialogMode = 'manage';
  duplicatePanelExpanded = false;
  busy = false;
  duplicateOkMessage = '';
  private destroy$ = new Subject<void>();
  private lastSelectedId = '';
  private duplicateBaseName = '';

  constructor(
    public dialogRef: MatDialogRef<ReportTemplateManageDialogComponent, ReportTemplateManageDialogResult>,
    @Inject(MAT_DIALOG_DATA) public data: ReportTemplateManageDialogData,
    private confirmDialog: ConfirmDialogService,
    private cdr: ChangeDetectorRef,
    private translate: TranslateService
  ) {}

  get suggestedDuplicateName(): string {
    if (!this.duplicateBaseName) {
      return '';
    }
    return this.translate.instant('reportTemplates.manage.copyOfSuggestion', {
      name: this.duplicateBaseName,
    });
  }

  ngOnInit(): void {
    this.selectedId.valueChanges.pipe(takeUntil(this.destroy$)).subscribe((id) => {
      this.duplicateOkMessage = '';
      if (!id) {
        this.nomeDuplicata.reset('');
        this.nomeRenomear.reset('');
        this.duplicateBaseName = '';
        this.lastSelectedId = '';
        return;
      }
      const row = this.data.templates.find((t) => t.id === id);
      const label = row?.name ?? '';
      const base = stripReportTemplateOptionSuffix(label);
      this.duplicateBaseName = base;
      const fromOtherClient = row?.scope !== 'client';
      this.duplicatePanelExpanded = fromOtherClient;
      if (fromOtherClient) {
        this.dialogMode = 'manage';
      }
      if (id !== this.lastSelectedId) {
        this.nomeDuplicata.reset('');
        this.nomeRenomear.setValue(base);
        this.lastSelectedId = id;
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  get selectedTemplateName(): string {
    return this.data.templates.find(t => t.id === this.selectedId.value)?.name || '';
  }

  /** Só templates do cliente ativo podem ser renomeados / sobrescritos / excluídos. */
  get selectedTemplateMutable(): boolean {
    const id = this.selectedId.value;
    if (!id) return false;
    return this.data.templates.find((t) => t.id === id)?.scope === 'client';
  }

  usarSugestaoDuplicata(): void {
    const suggestion = this.suggestedDuplicateName;
    if (suggestion) {
      this.nomeDuplicata.setValue(suggestion);
    }
  }

  setDialogMode(mode: ReportTemplateManageDialogMode | null | undefined): void {
    if (mode !== 'create' && mode !== 'manage') {
      return;
    }
    this.dialogMode = mode;
    this.duplicateOkMessage = '';
    if (mode === 'create') {
      this.duplicatePanelExpanded = false;
    }
  }

  async criarTemplate(): Promise<void> {
    const nome = (this.nomeNovoTemplate.value || '').trim();
    if (!nome || this.busy) return;

    this.busy = true;
    try {
      const newId = await this.data.onCreate(nome);
      if (newId) {
        this.nomeNovoTemplate.reset();
        this.data.templates = await this.data.onListRefresh();
        this.lastSelectedId = newId;
        this.selectedId.setValue(newId, { emitEvent: true });
        this.dialogMode = 'manage';
        this.duplicatePanelExpanded = false;
        this.duplicateOkMessage = this.translate.instant('reportTemplates.manage.createOk');
        this.cdr.markForCheck();
      }
    } finally {
      this.busy = false;
    }
  }

  async duplicarTemplate(): Promise<void> {
    const id = this.selectedId.value;
    const nome = (this.nomeDuplicata.value || '').trim();
    if (!id || !nome || this.busy) return;

    this.busy = true;
    try {
      const newId = await this.data.onDuplicate(id, nome);
      if (newId) {
        this.data.templates = await this.data.onListRefresh();
        this.lastSelectedId = newId;
        this.selectedId.setValue(newId, { emitEvent: false });
        this.nomeRenomear.setValue(nome);
        this.nomeDuplicata.reset('');
        this.duplicateBaseName = '';
        this.duplicatePanelExpanded = false;
        this.duplicateOkMessage = this.translate.instant('reportTemplates.manage.duplicateOk');
        this.cdr.markForCheck();
      }
    } finally {
      this.busy = false;
    }
  }

  async salvarNomeTemplate(): Promise<void> {
    const id = this.selectedId.value;
    const nome = (this.nomeRenomear.value || '').trim();
    if (!id || !nome || this.busy) return;

    this.busy = true;
    try {
      const ok = await this.data.onRename(id, nome);
      if (ok) {
        this.data.templates = await this.data.onListRefresh();
        const row = this.data.templates.find((t) => t.id === id);
        if (row) {
          this.nomeRenomear.setValue(stripReportTemplateOptionSuffix(row.name));
        }
        this.duplicateOkMessage = '';
        this.cdr.markForCheck();
      }
    } finally {
      this.busy = false;
    }
  }

  async atualizarTemplate(): Promise<void> {
    const id = this.selectedId.value;
    if (!id || this.busy) return;

    this.busy = true;
    try {
      const ok = await this.data.onUpdate(id);
      if (ok) {
        this.closeWithRefresh(id);
      }
    } finally {
      this.busy = false;
    }
  }

  async excluirTemplate(): Promise<void> {
    const id = this.selectedId.value;
    if (!id || this.busy) return;

    const nome = this.selectedTemplateName || id;
    const confirmado = await this.confirmDialog.confirmDelete(
      nome,
      this.translate.instant('reportTemplates.manage.deleteConfirmBody')
    );
    if (!confirmado) return;

    this.busy = true;
    try {
      const ok = await this.data.onDelete(id);
      if (ok) {
        this.selectedId.setValue('');
        this.closeWithRefresh();
      }
    } finally {
      this.busy = false;
    }
  }

  usarNoEditor(): void {
    const id = this.selectedId.value;
    if (!id) return;
    this.dialogRef.close({ refresh: true, selectedTemplateId: id });
  }

  fechar(): void {
    this.dialogRef.close({ refresh: false });
  }

  concluir(): void {
    const id = this.selectedId.value || undefined;
    this.dialogRef.close({ refresh: true, selectedTemplateId: id });
  }

  private closeWithRefresh(selectedTemplateId?: string): void {
    this.dialogRef.close({ refresh: true, selectedTemplateId });
  }
}
