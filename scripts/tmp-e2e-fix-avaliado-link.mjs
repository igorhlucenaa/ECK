const API_KEY = 'AIzaSyCxUZGayShvR7Ckm3Dpk4JUPgDwoIvquWY';
const PARTICIPANT_ID = 'E5A4tYdocqIKHOcXprwZ';
const ASSESSMENT_ID = 'N941qNBjse7ULIOJTbJy';
const CLIENT_ID = '2vojkw8f4YkpzhcA93Gn';
const PROJECT_ID = 'kS2WWkt8ADlKIldueUJk';
const TEMPLATE_ID = 'gWM2oLvYfQv3B0NGWDfm';
const EMAIL = 'e2e.avaliado.0712@fake.eck.test';
const TOKEN =
  '34c136c1308f5d6dfba5a94587fb822952f7ab6c8859842f7ccb6d11b1987df9';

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
const headers = {
  Authorization: `Bearer ${idToken}`,
  'Content-Type': 'application/json',
};

const now = new Date().toISOString();
const fields = {
  assessmentId: { stringValue: ASSESSMENT_ID },
  participantId: { stringValue: PARTICIPANT_ID },
  clientId: { stringValue: CLIENT_ID },
  projectId: { stringValue: PROJECT_ID },
  sentAt: { timestampValue: now },
  status: { stringValue: 'pending' },
  emailTemplate: { stringValue: TEMPLATE_ID },
  participantEmail: { stringValue: EMAIL },
  creditReserved: { booleanValue: false },
  emailHistory: {
    arrayValue: {
      values: [
        {
          mapValue: {
            fields: {
              type: { stringValue: 'convite' },
              sentAt: { timestampValue: now },
              status: { stringValue: 'enviado' },
              templateId: { stringValue: TEMPLATE_ID },
            },
          },
        },
      ],
    },
  },
};

const create = await fetch(
  'https://firestore.googleapis.com/v1/projects/pwa-workana/databases/(default)/documents/assessmentLinks',
  { method: 'POST', headers, body: JSON.stringify({ fields }) }
);
const created = await create.json();
if (!create.ok) {
  console.error(create.status, created);
  process.exit(1);
}
console.log(
  'linkId',
  created.name.split('/').pop(),
  'url',
  `http://localhost:4200/assessment?token=${TOKEN}&participant=${PARTICIPANT_ID}&assessment=${ASSESSMENT_ID}`
);