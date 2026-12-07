const API_KEY = 'AIzaSyCxUZGayShvR7Ckm3Dpk4JUPgDwoIvquWY';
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
const { idToken } = await res.json();
const headers = { Authorization: `Bearer ${idToken}`, 'Content-Type': 'application/json' };

async function query(structuredQuery) {
  const r = await fetch(
    'https://firestore.googleapis.com/v1/projects/pwa-workana/databases/(default)/documents:runQuery',
    { method: 'POST', headers, body: JSON.stringify({ structuredQuery }) }
  );
  return r.json();
}

for (const pid of ['E5A4tYdocqIKHOcXprwZ', 'zamFh1890H4srtXda06r']) {
  const links = await query({
    from: [{ collectionId: 'assessmentLinks' }],
    where: {
      fieldFilter: {
        field: { fieldPath: 'participantId' },
        op: 'EQUAL',
        value: { stringValue: pid },
      },
    },
  });
  console.log(
    'participant',
    pid,
    links
      .filter((x) => x.document)
      .map((x) => {
        const f = x.document.fields;
        return {
          id: x.document.name.split('/').pop(),
          status: f.status?.stringValue,
          assessmentId: f.assessmentId?.stringValue,
        };
      })
  );
  const p = await fetch(
    `https://firestore.googleapis.com/v1/projects/pwa-workana/databases/(default)/documents/participants/${pid}`,
    { headers }
  ).then((r) => r.json());
  const linksArr = p.fields?.assessmentLinks?.arrayValue?.values || [];
  console.log(
    'participantDocLinks',
    pid,
    linksArr.map((v) => ({
      status: v.mapValue?.fields?.status?.stringValue,
      token: (v.mapValue?.fields?.token?.stringValue || '').slice(0, 12),
    }))
  );
}