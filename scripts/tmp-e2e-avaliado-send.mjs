const API_KEY = 'AIzaSyCxUZGayShvR7Ckm3Dpk4JUPgDwoIvquWY';
const CLIENT_ID = '2vojkw8f4YkpzhcA93Gn';
const SOURCE_TEMPLATE_ID = 'hEpx1D3uG6Ycc3jyjFV3';
const ASSESSMENT_ID = 'N941qNBjse7ULIOJTbJy';
const PARTICIPANT_ID = 'E5A4tYdocqIKHOcXprwZ';
const EMAIL = 'e2e.avaliado.0712@fake.eck.test';
const SEND_URL =
  'https://us-central1-pwa-workana.cloudfunctions.net/sendEmail';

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

async function getDoc(idToken, collection, id) {
  const res = await fetch(
    `https://firestore.googleapis.com/v1/projects/pwa-workana/databases/(default)/documents/${collection}/${id}`,
    { headers: { Authorization: `Bearer ${idToken}` } }
  );
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

async function createMailTemplate(idToken, fields) {
  const res = await fetch(
    'https://firestore.googleapis.com/v1/projects/pwa-workana/databases/(default)/documents/mailTemplates',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${idToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ fields }),
    }
  );
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

function str(v) {
  return { stringValue: v };
}

const idToken = await signIn();

// já existe?
const qRes = await fetch(
  'https://firestore.googleapis.com/v1/projects/pwa-workana/databases/(default)/documents:runQuery',
  {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${idToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      structuredQuery: {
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
        limit: 1,
      },
    }),
  }
);
const qJson = await qRes.json();
let templateId = qJson[0]?.document?.name?.split('/').pop();

if (!templateId) {
  const src = await getDoc(idToken, 'mailTemplates', SOURCE_TEMPLATE_ID);
  const f = src.fields;
  const created = await createMailTemplate(idToken, {
    name: str('E2E Convite Avaliado 07-12'),
    subject: f.subject,
    content: f.content,
    emailType: str('conviteRespondente'),
    clientId: str(CLIENT_ID),
    projectId: str(''),
  });
  templateId = created.name.split('/').pop();
  console.log('created_template', templateId);
} else {
  console.log('existing_template', templateId);
}

const sendRes = await fetch(SEND_URL, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: EMAIL,
    templateId,
    participantId: PARTICIPANT_ID,
    assessmentId: ASSESSMENT_ID,
  }),
});
const sendBody = await sendRes.json().catch(() => ({}));
if (!sendRes.ok) {
  console.error('send_failed', sendRes.status, sendBody);
  process.exit(1);
}
const token = sendBody.token;
const url = `http://localhost:4200/assessment?token=${token}&participant=${PARTICIPANT_ID}&assessment=${ASSESSMENT_ID}`;
console.log(JSON.stringify({ templateId, token, url }, null, 2));