/**
 * Auditoria QA Leroy — links Ana + créditos + transações
 * node scripts/tmp-qa-leroy-credit-audit.mjs
 */
const API_KEY = 'AIzaSyCxUZGayShvR7Ckm3Dpk4JUPgDwoIvquWY';
const CLIENT_ID = 'UpS2TTf6ZXIXN28LINyR';

async function signIn(email, password) {
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    }
  );
  const data = await res.json();
  if (!data.idToken) throw new Error(JSON.stringify(data));
  return data.idToken;
}

async function runQuery(idToken, structuredQuery) {
  const res = await fetch(
    'https://firestore.googleapis.com/v1/projects/pwa-workana/databases/(default)/documents:runQuery',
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
  if (v.stringValue !== undefined) return v.stringValue;
  if (v.booleanValue !== undefined) return v.booleanValue;
  if (v.integerValue !== undefined) return Number(v.integerValue);
  if (v.doubleValue !== undefined) return v.doubleValue;
  if (v.timestampValue !== undefined) return v.timestampValue;
  if (v.arrayValue?.values) return v.arrayValue.values.map(decodeValue);
  return undefined;
}

function docData(doc) {
  if (!doc?.fields) return null;
  const out = { id: doc.name.split('/').pop() };
  for (const [k, v] of Object.entries(doc.fields)) out[k] = decodeValue(v);
  return out;
}

const idToken = await signIn('admin@admin.com', '123@qwe');

const clientSnap = await runQuery(idToken, {
  from: [{ collectionId: 'clients' }],
  where: {
    fieldFilter: {
      field: { fieldPath: '__name__' },
      op: 'EQUAL',
      value: { referenceValue: `projects/pwa-workana/databases/(default)/documents/clients/${CLIENT_ID}` },
    },
  },
  limit: 1,
});
console.log('\n=== clients/QA Leroy ===');
console.log(JSON.stringify(docData(clientSnap[0]?.document), null, 2));

const projects = await runQuery(idToken, {
  from: [{ collectionId: 'projects' }],
  where: {
    fieldFilter: {
      field: { fieldPath: 'clientId' },
      op: 'EQUAL',
      value: { stringValue: CLIENT_ID },
    },
  },
});
const projectRows = projects.map((r) => docData(r.document)).filter(Boolean);
const ciclo = projectRows.find((p) => (p.name || '').includes('1412'));
console.log('\n=== Projeto Ciclo 1412 ===');
console.log(JSON.stringify(ciclo, null, 2));

const participants = await runQuery(idToken, {
  from: [{ collectionId: 'participants' }],
  where: {
    fieldFilter: {
      field: { fieldPath: 'clientId' },
      op: 'EQUAL',
      value: { stringValue: CLIENT_ID },
    },
  },
});
const partRows = participants.map((r) => docData(r.document)).filter(Boolean);
const ana = partRows.find((p) => /ana/i.test(p.name || '') || /ana/i.test(p.email || ''));
console.log('\n=== Participante Ana (match) ===');
console.log(JSON.stringify(ana, null, 2));

if (ana?.id) {
  const links = await runQuery(idToken, {
    from: [{ collectionId: 'assessmentLinks' }],
    where: {
      fieldFilter: {
        field: { fieldPath: 'participantId' },
        op: 'EQUAL',
        value: { stringValue: ana.id },
      },
    },
  });
  console.log('\n=== Todos assessmentLinks Ana ===');
  links.forEach((r) => console.log(JSON.stringify(docData(r.document), null, 2)));
}

const txs = await runQuery(idToken, {
  from: [{ collectionId: 'creditTransactions' }],
  where: {
    fieldFilter: {
      field: { fieldPath: 'clientId' },
      op: 'EQUAL',
      value: { stringValue: CLIENT_ID },
    },
  },
});
console.log('\n=== creditTransactions (cliente) ===');
const txRows = txs.map((r) => docData(r.document)).filter(Boolean);
txRows.sort((a, b) => String(a.createdAt || '').localeCompare(String(b.createdAt || '')));
txRows.forEach((t) =>
  console.log(`${t.createdAt || '?'} | ${t.type} | participant=${t.participantId || '-'} | project=${t.projectId || '-'}`)
);

const consumedParts = partRows.filter((p) => p.creditConsumed === true);
const reservedParts = partRows.filter((p) => p.creditReserved === true && p.creditConsumed !== true);
console.log('\n=== Participantes creditConsumed=true ===', consumedParts.length);
consumedParts.forEach((p) =>
  console.log(` - ${p.name} | ${p.type} | project=${p.projectId} | order=${p.orderId || '-'}`)
);
console.log('=== Participantes creditReserved && !consumed ===', reservedParts.length);
reservedParts.forEach((p) =>
  console.log(` - ${p.name} | ${p.type} | project=${p.projectId}`)
);

const completedLinks = await runQuery(idToken, {
  from: [{ collectionId: 'assessmentLinks' }],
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
            value: { stringValue: 'completed' },
          },
        },
      ],
    },
  },
});
const completedRows = completedLinks.map((r) => docData(r.document)).filter(Boolean);
console.log('\n=== assessmentLinks completed (cliente) count ===', completedRows.length);
for (const l of completedRows) {
  const p = partRows.find((x) => x.id === l.participantId);
  console.log(
    ` - link ${l.id} | ${p?.name || l.participantId} | type=${p?.type || '?'} | assessment=${l.assessmentId} | completedAt=${l.completedAt}`
  );
}