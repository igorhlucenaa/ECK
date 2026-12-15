import * as admin from 'firebase-admin';
import { onCall, HttpsError } from 'firebase-functions/v2/https';

const SYNC_REGION = 'us-central1';
const CLIENT_ID_IN_LIMIT = 30;
const FIRESTORE_IN_LIMIT = 10;

function chunk<T>(items: T[], size: number): T[][] {
  const parts: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    parts.push(items.slice(i, i + size));
  }
  return parts;
}

function normalizeOptionalString(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const t = value.trim();
  return t.length ? t : null;
}

function collectClientIdsFromUser(data: admin.firestore.DocumentData): string[] {
  const ids = new Set<string>();
  const clients = data['clients'];
  if (Array.isArray(clients)) {
    clients
      .filter((id: unknown) => typeof id === 'string' && id)
      .forEach((id: string) => ids.add(id));
  }
  const client = normalizeOptionalString(data['client']);
  if (client) ids.add(client);
  const clientId = normalizeOptionalString(data['clientId']);
  if (clientId) ids.add(clientId);
  return [...ids];
}

/** Admin Cliente / Viewer: clientId pode vir só dos grupos (campo clients vazio no users). */
async function resolveClientIdsFromUserGroups(
  db: admin.firestore.Firestore,
  userDocId: string,
  seed: string[]
): Promise<string[]> {
  const ids = new Set(seed);
  const groupsSnap = await db
    .collection('userGroups')
    .where('userIds', 'array-contains', userDocId)
    .get();
  groupsSnap.forEach((snap) => {
    const cid = normalizeOptionalString(snap.data()['clientId']);
    if (cid) ids.add(cid);
  });
  return [...ids];
}

async function resolveViewerProjectIds(
  db: admin.firestore.Firestore,
  userDocId: string,
  userData: admin.firestore.DocumentData
): Promise<string[]> {
  const projectIds = new Set<string>();
  const clientIds = new Set<string>();
  const isOnNewStructure = 'groups' in userData;

  const groupsSnap = await db
    .collection('userGroups')
    .where('userIds', 'array-contains', userDocId)
    .get();

  const allProjectsClientIds = new Set<string>();
  groupsSnap.forEach((snap) => {
    const data = snap.data();
    if (data['allProjects'] === true && data['clientId']) {
      allProjectsClientIds.add(data['clientId']);
      clientIds.add(data['clientId']);
    } else {
      const ids: string[] = data['projectIds'] || [];
      ids.forEach((id) => projectIds.add(id));
    }
  });

  if (allProjectsClientIds.size > 0) {
    for (const clientChunk of chunk([...allProjectsClientIds], CLIENT_ID_IN_LIMIT)) {
      const projSnap = await db
        .collection('projects')
        .where('clientId', 'in', clientChunk)
        .get();
      projSnap.forEach((d) => projectIds.add(d.id));
    }
  }

  if (!isOnNewStructure && projectIds.size === 0) {
    const fromArray = Array.isArray(userData['projects']) ? userData['projects'] : [];
    const fromSingle =
      typeof userData['project'] === 'string' && userData['project'].trim()
        ? [userData['project']]
        : [];
    [...fromArray, ...fromSingle].forEach((id: string) => projectIds.add(id));
  }

  const ids = [...projectIds];
  if (ids.length > 0) {
    for (const part of chunk(ids, FIRESTORE_IN_LIMIT)) {
      const snap = await db
        .collection('projects')
        .where(admin.firestore.FieldPath.documentId(), 'in', part)
        .get();
      snap.forEach((d) => {
        const cid = d.data()['clientId'];
        if (typeof cid === 'string' && cid) clientIds.add(cid);
      });
    }
  }

  return [...projectIds];
}

export async function writeUserAccessForAuthUser(
  db: admin.firestore.Firestore,
  uid: string,
  email: string
): Promise<void> {
  const usersSnap = await db.collection('users').where('email', '==', email).limit(1).get();
  if (usersSnap.empty) {
    await db.collection('userAccess').doc(uid).set(
      {
        role: null,
        clients: [],
        projectIds: [],
        userDocId: null,
        email,
        syncedAt: admin.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
    return;
  }

  const userDoc = usersSnap.docs[0];
  const data = userDoc.data();
  const role = normalizeOptionalString(data['role']);
  let clients = collectClientIdsFromUser(data);
  if (role === 'admin_client' || role === 'viewer') {
    clients = await resolveClientIdsFromUserGroups(db, userDoc.id, clients);
  }
  let projectIds: string[] = [];
  if (role === 'viewer') {
    projectIds = await resolveViewerProjectIds(db, userDoc.id, data);
  }

  await db.collection('userAccess').doc(uid).set(
    {
      role,
      clients,
      projectIds,
      userDocId: userDoc.id,
      email,
      syncedAt: admin.firestore.FieldValue.serverTimestamp(),
    },
    { merge: true }
  );
}

/** Espelha role/clientes/projetos do usuário em userAccess/{uid} para as Security Rules. */
export const syncUserAccess = onCall({ region: SYNC_REGION, invoker: 'public' }, async (request) => {
  if (!request.auth?.uid) {
    throw new HttpsError('unauthenticated', 'Login necessário.');
  }
  const email = normalizeOptionalString(request.auth.token.email);
  if (!email) {
    throw new HttpsError('failed-precondition', 'E-mail do usuário não disponível.');
  }

  try {
    admin.app();
  } catch {
    admin.initializeApp();
  }
  const db = admin.firestore();
  await writeUserAccessForAuthUser(db, request.auth.uid, email);
  return { ok: true };
});