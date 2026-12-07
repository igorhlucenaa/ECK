/**
 * Cria visualizador E2E no grupo E2E Grupo 07-12 (master Firestore REST + Auth signUp).
 */
const API_KEY = 'AIzaSyCxUZGayShvR7Ckm3Dpk4JUPgDwoIvquWY';
const PROJECT = 'pwa-workana';
const CLIENT_ID = '2vojkw8f4YkpzhcA93Gn';
const GROUP_ID = 'fPCZG7Qw63hPBMRAnZ9a';
const PROJECT_ID = 'kS2WWkt8ADlKIldueUJk';
const EMAIL = 'e2e.viewer.0712@fake.eck.test';
const PASS = '123@qwe';

async function adminToken() {
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@admin.com', password: '123@qwe', returnSecureToken: true }),
    }
  );
  const data = await res.json();
  if (!data.idToken) throw new Error(JSON.stringify(data));
  return data.idToken;
}

async function ensureAuthUser() {
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: EMAIL, password: PASS, returnSecureToken: true }),
    }
  );
  const data = await res.json();
  if (data.idToken) return { uid: data.localId, created: true };
  if (data.error?.message === 'EMAIL_EXISTS') {
    const sign = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: EMAIL, password: PASS, returnSecureToken: true }),
      }
    );
    const s = await sign.json();
    if (!s.localId) throw new Error('EMAIL_EXISTS but signIn failed: ' + JSON.stringify(s));
    return { uid: s.localId, created: false };
  }
  throw new Error(JSON.stringify(data));
}

async function findUserDoc(idToken) {
  const q = {
    structuredQuery: {
      from: [{ collectionId: 'users' }],
      where: {
        fieldFilter: {
          field: { fieldPath: 'email' },
          op: 'EQUAL',
          value: { stringValue: EMAIL },
        },
      },
    },
  };
  const res = await fetch(
    `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents:runQuery`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${idToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(q),
    }
  );
  const rows = await res.json();
  for (const r of rows) {
    if (r.document) return { id: r.document.name.split('/').pop(), exists: true };
  }
  return { exists: false };
}

async function createUserDoc(idToken) {
  const body = {
    fields: {
      name: { stringValue: 'E2E Viewer' },
      surname: { stringValue: '07-12' },
      email: { stringValue: EMAIL },
      emailLower: { stringValue: EMAIL.toLowerCase() },
      role: { stringValue: 'viewer' },
      client: { stringValue: CLIENT_ID },
      clients: { arrayValue: { values: [{ stringValue: CLIENT_ID }] } },
      projects: { arrayValue: { values: [{ stringValue: PROJECT_ID }] } },
      groups: { arrayValue: { values: [{ stringValue: GROUP_ID }] } },
      status: { stringValue: 'active' },
      createdAt: { timestampValue: new Date().toISOString() },
    },
  };
  const res = await fetch(
    `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/users`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${idToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }
  );
  const data = await res.json();
  if (!data.name) throw new Error(JSON.stringify(data));
  return data.name.split('/').pop();
}

async function patchGroup(idToken, userDocId) {
  const url = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/userGroups/${GROUP_ID}`;
  const get = await fetch(url, { headers: { Authorization: `Bearer ${idToken}` } });
  const doc = await get.json();
  const existing = doc.fields?.userIds?.arrayValue?.values?.map((v) => v.stringValue) || [];
  if (existing.includes(userDocId)) return;
  const values = [...existing, userDocId].map((id) => ({ stringValue: id }));
  const patch = await fetch(
    `${url}?updateMask.fieldPaths=userIds`,
    {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${idToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ fields: { userIds: { arrayValue: { values } } } }),
    }
  );
  const out = await patch.json();
  if (out.error) throw new Error(JSON.stringify(out));
}

const idToken = await adminToken();
const auth = await ensureAuthUser();
console.log('auth', auth);

let userDocId;
const found = await findUserDoc(idToken);
if (found.exists) {
  userDocId = found.id;
  console.log('users doc exists', userDocId);
} else {
  userDocId = await createUserDoc(idToken);
  console.log('users doc created', userDocId);
}

await patchGroup(idToken, userDocId);
console.log('group patched', GROUP_ID);
console.log(JSON.stringify({ email: EMAIL, password: PASS, userDocId, authUid: auth.uid }, null, 2));