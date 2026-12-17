/**
 * Corrige saldo clients/QA Leroy após sync incorreto (creditsUsed = links completed).
 * Requer master logado via REST — apenas patch do doc cliente.
 * node scripts/tmp-repair-qa-leroy-credits.mjs
 */
const API_KEY = 'AIzaSyCxUZGayShvR7Ckm3Dpk4JUPgDwoIvquWY';
const CLIENT_ID = 'UpS2TTf6ZXIXN28LINyR';
const PROJECT_ID = 'pwa-workana';

async function signIn() {
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@admin.com',
        password: '123@qwe',
        returnSecureToken: true,
      }),
    }
  );
  const data = await res.json();
  if (!data.idToken) throw new Error(JSON.stringify(data));
  return data.idToken;
}

async function runQuery(idToken, structuredQuery) {
  const res = await fetch(
    `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents:runQuery`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${idToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ structuredQuery }),
    }
  );
  return res.json();
}

function decodeValue(v) {
  if (!v || typeof v !== 'object') return undefined;
  if (v.integerValue !== undefined) return Number(v.integerValue);
  if (v.doubleValue !== undefined) return v.doubleValue;
  if (v.booleanValue !== undefined) return v.booleanValue;
  if (v.timestampValue !== undefined) return new Date(v.timestampValue);
  return undefined;
}

function docData(doc) {
  if (!doc?.fields) return null;
  const out = { id: doc.name.split('/').pop() };
  for (const [k, v] of Object.entries(doc.fields)) out[k] = decodeValue(v);
  return out;
}

const idToken = await signIn();
const now = new Date();

const ordersRes = await runQuery(idToken, {
  from: [{ collectionId: 'creditOrders' }],
  where: {
    compositeFilter: {
      op: 'AND',
      filters: [
        {
          fieldFilter: {
            field: { fieldPath: 'clientId' },
            op: 'EQUAL',
            value: { stringValue: CLIENT_ID },
          },
        },
        {
          fieldFilter: {
            field: { fieldPath: 'status' },
            op: 'EQUAL',
            value: { stringValue: 'Aprovado' },
          },
        },
      ],
    },
  },
});
const orders = ordersRes.map((r) => docData(r.document)).filter(Boolean);
let available = 0;
for (const o of orders) {
  const v = o.validityDate;
  if (v && v < now) continue;
  const rem =
    typeof o.remainingCredits === 'number'
      ? o.remainingCredits
      : typeof o.credits === 'number'
        ? o.credits
        : 0;
  available += Math.max(0, rem);
}

const partsRes = await runQuery(idToken, {
  from: [{ collectionId: 'participants' }],
  where: {
    fieldFilter: {
      field: { fieldPath: 'clientId' },
      op: 'EQUAL',
      value: { stringValue: CLIENT_ID },
    },
  },
});
const parts = partsRes.map((r) => docData(r.document)).filter(Boolean);
const reserved = parts.filter((p) => p.creditReserved === true && p.creditConsumed !== true).length;
const consumed = parts.filter((p) => p.creditConsumed === true).length;

console.log('Calculado:', { available, reserved, consumed });

const patchRes = await fetch(
  `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/clients/${CLIENT_ID}?updateMask.fieldPaths=credits&updateMask.fieldPaths=reservedCredits&updateMask.fieldPaths=consumedCredits&updateMask.fieldPaths=creditsUsed`,
  {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${idToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      fields: {
        credits: { integerValue: String(available) },
        reservedCredits: { integerValue: String(reserved) },
        consumedCredits: { integerValue: String(consumed) },
        creditsUsed: { integerValue: String(consumed) },
      },
    }),
  }
);
const patchBody = await patchRes.json();
if (!patchRes.ok) {
  console.error('Patch falhou', patchBody);
  process.exit(1);
}
console.log('Cliente QA Leroy corrigido:', {
  credits: available,
  reservedCredits: reserved,
  consumedCredits: consumed,
  creditsUsed: consumed,
});