const API_KEY = 'AIzaSyCxUZGayShvR7Ckm3Dpk4JUPgDwoIvquWY';
const CLIENT_ID = '2vojkw8f4YkpzhcA93Gn';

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

function docFields(doc) {
  if (!doc?.fields) return null;
  const out = { id: doc.name.split('/').pop() };
  for (const [k, v] of Object.entries(doc.fields)) {
    if (v.stringValue !== undefined) out[k] = v.stringValue;
  }
  return out;
}

const idToken = await signIn();

const clientTemplates = await runQuery(idToken, {
  from: [{ collectionId: 'mailTemplates' }],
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
            field: { fieldPath: 'emailType' },
            op: 'EQUAL',
            value: { stringValue: 'conviteRespondente' },
          },
        },
      ],
    },
  },
});

const clientConvite = clientTemplates
  .map((r) => docFields(r.document))
  .filter(Boolean);
console.log('client_conviteRespondente', JSON.stringify(clientConvite, null, 2));

if (clientConvite.length === 0) {
  const globals = await runQuery(idToken, {
    from: [{ collectionId: 'mailTemplates' }],
    where: {
      fieldFilter: {
        field: { fieldPath: 'emailType' },
        op: 'EQUAL',
        value: { stringValue: 'conviteRespondente' },
      },
    },
    limit: 5,
  });
  console.log(
    'global_conviteRespondente',
    JSON.stringify(globals.map((r) => docFields(r.document)).filter(Boolean), null, 2)
  );
}

const av = await runQuery(idToken, {
  from: [{ collectionId: 'participants' }],
  where: {
    fieldFilter: {
      field: { fieldPath: 'email' },
      op: 'EQUAL',
      value: { stringValue: 'e2e.avaliado.0712@fake.eck.test' },
    },
  },
  limit: 1,
});
console.log('avaliado', JSON.stringify(docFields(av[0]?.document), null, 2));