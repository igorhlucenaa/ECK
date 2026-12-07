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
const doc = await fetch(
  'https://firestore.googleapis.com/v1/projects/pwa-workana/databases/(default)/documents/assessments/N941qNBjse7ULIOJTbJy',
  { headers: { Authorization: `Bearer ${idToken}` } }
).then((r) => r.json());
const f = doc.fields;
console.log(
  'meta',
  f.name?.stringValue,
  'competencyGroupId',
  f.competencyGroupId?.stringValue
);
const raw = f.surveyJSON;
console.log('surveyJSON field keys', raw && Object.keys(raw));
if (raw?.stringValue) {
  const sj = JSON.parse(raw.stringValue);
  for (const page of sj.pages || []) {
    for (const el of page.elements || []) {
      console.log('q', el.name, el.type, el.title?.pt || el.title);
    }
  }
} else {
  console.log(JSON.stringify(raw).slice(0, 500));
}