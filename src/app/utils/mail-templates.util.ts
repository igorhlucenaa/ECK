import {
  Firestore,
  collection,
  DocumentData,
  getDocs,
  query,
  QueryDocumentSnapshot,
  where,
} from '@angular/fire/firestore';

export const REMINDER_MAIL_EMAIL_TYPES = new Set([
  'lembreteAvaliador',
  'lembreteRespondente',
  'lembrete',
]);

export const INVITE_MAIL_EMAIL_TYPES = new Set([
  'conviteAvaliador',
  'conviteRespondente',
  'convite',
]);

export function isGlobalMailTemplate(data: Record<string, unknown>): boolean {
  const cid = data['clientId'];
  return cid === undefined || cid === null || cid === '';
}

export function isReminderMailType(emailType: string | undefined | null): boolean {
  return !!emailType && REMINDER_MAIL_EMAIL_TYPES.has(emailType);
}

export function isInviteMailType(emailType: string | undefined | null): boolean {
  return !!emailType && INVITE_MAIL_EMAIL_TYPES.has(emailType);
}

export function friendlyMailTypeKey(emailType: string): string {
  switch (emailType) {
    case 'cadastro':
      return 'Cadastro do Usuário';
    case 'conviteAvaliador':
      return 'Convite - Avaliador';
    case 'conviteRespondente':
      return 'Convite - Avaliado';
    case 'convite':
      return 'Convite';
    case 'lembreteAvaliador':
      return 'Lembrete - Avaliador';
    case 'lembreteRespondente':
      return 'Lembrete - Avaliado';
    case 'lembrete':
      return 'Lembrete';
    default:
      return emailType || 'Tipo Desconhecido';
  }
}

export function mailTemplateVisibleForClient(
  data: Record<string, unknown>,
  clientId: string
): boolean {
  return isGlobalMailTemplate(data) || data['clientId'] === clientId;
}

/** Templates do cliente + globais (sem varrer a coleção inteira). */
export async function fetchMailTemplatesForClientScope(
  firestore: Firestore,
  clientId: string
): Promise<QueryDocumentSnapshot<DocumentData>[]> {
  const col = collection(firestore, 'mailTemplates');
  const byId = new Map<string, QueryDocumentSnapshot<DocumentData>>();
  const ingest = (snap: { docs: QueryDocumentSnapshot<DocumentData>[] }) => {
    snap.docs.forEach((d) => byId.set(d.id, d));
  };
  const normalizedClientId = String(clientId || '').trim();
  if (!normalizedClientId) {
    return [];
  }
  try {
    ingest(await getDocs(query(col, where('clientId', '==', normalizedClientId))));
  } catch (err) {
    console.warn('mailTemplates (cliente):', err);
  }
  try {
    ingest(await getDocs(query(col, where('clientId', '==', ''))));
  } catch (err) {
    console.warn('mailTemplates (global vazio):', err);
  }
  return [...byId.values()];
}