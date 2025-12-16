import express from 'express';

const app = express();

app.disable('x-powered-by');
app.use(express.urlencoded({ extended: false }));
app.use(express.json({ limit: '256kb' }));
app.use(express.static('public'));

const PORT = Number(process.env.PORT || 3000);
const BASE_URL = process.env.BASE_URL || `http://localhost:${PORT}`;

const SUPPORT_EMAIL = process.env.SUPPORT_EMAIL || 'support@yhub.me';
const PRIVACY_EMAIL = process.env.PRIVACY_EMAIL || 'privacy@yhub.me';

const PROVIDERS = {
  instagram: {
    label: 'Instagram',
    env: 'INSTAGRAM_AUTH_URL',
    docs: 'https://developers.facebook.com/docs/instagram-basic-display-api/',
  },
  facebook: {
    label: 'Facebook',
    env: 'FACEBOOK_AUTH_URL',
    docs: 'https://developers.facebook.com/docs/facebook-login/',
  },
  tiktok: {
    label: 'TikTok',
    env: 'TIKTOK_AUTH_URL',
    docs: 'https://developers.tiktok.com/doc/login-kit-web/',
  },
};

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function layout({ title, description, bodyHtml }) {
  const fullTitle = title ? `${title} · yhub.me` : 'yhub.me';

  return `<!doctype html>
<html lang="he">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="description" content="${escapeHtml(description || 'yhub.me - Social integrations and compliance pages')}">
  <title>${escapeHtml(fullTitle)}</title>
  <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
  <link rel="stylesheet" href="/main.css" />
</head>
<body>
  <div class="container">
    <div class="nav">
      <a class="brand" href="/">
        <div class="logo" aria-hidden="true"></div>
        <strong>yhub.me</strong>
      </a>
      <div class="navlinks">
        <a href="/connect">Connect</a>
        <a href="/privacy">Privacy</a>
        <a href="/terms">Terms</a>
        <a href="/data-deletion">Data deletion</a>
      </div>
    </div>

    ${bodyHtml}

    <div class="footer">
      <div class="hr"></div>
      <div>© ${new Date().getFullYear()} yhub.me · Support: <a href="mailto:${escapeHtml(SUPPORT_EMAIL)}">${escapeHtml(SUPPORT_EMAIL)}</a></div>
    </div>
  </div>
</body>
</html>`;
}

function providerAuthUrl(providerKey) {
  const provider = PROVIDERS[providerKey];
  if (!provider) return null;
  return process.env[provider.env] || '';
}

app.get('/', (req, res) => {
  const bodyHtml = `
  <div class="hero">
    <h1>yhub.me</h1>
    <p>אתר בסיסי עבור אינטגרציות לרשתות חברתיות + דפי חובה (Privacy/Terms/Data Deletion) לצורכי אימות.</p>
    <div class="btnrow">
      <a class="btn primary" href="/connect">Connect social accounts</a>
      <a class="btn" href="/privacy">Privacy Policy</a>
      <a class="btn" href="/terms">Terms of Service</a>
      <a class="btn" href="/data-deletion">Data Deletion</a>
    </div>
    <div class="hr"></div>
    <div class="small">Base URL: <span class="badge">${escapeHtml(BASE_URL)}</span></div>
  </div>`;

  res.type('html').send(
    layout({
      title: 'Home',
      description: 'yhub.me - Social integrations and compliance pages',
      bodyHtml,
    })
  );
});

app.get('/connect', (req, res) => {
  const cards = Object.entries(PROVIDERS)
    .map(([key, p]) => {
      const hasUrl = Boolean(providerAuthUrl(key));
      const badge = hasUrl
        ? '<span class="badge ok">OAuth URL configured</span>'
        : '<span class="badge warn">OAuth URL not set</span>';

      return `
      <div class="card">
        <h2>${escapeHtml(p.label)}</h2>
        <div class="small">${badge}</div>
        <div class="btnrow">
          <a class="btn primary" href="/connect/${escapeHtml(key)}">Open connect page</a>
          <a class="btn" href="${escapeHtml(p.docs)}" target="_blank" rel="noreferrer">Docs</a>
        </div>
      </div>`;
    })
    .join('');

  const bodyHtml = `
  <div class="hero">
    <h1>Connect</h1>
    <p>דפים אלה מיועדים כדי להציג תהליך חיבור (OAuth) לרשתות. בפועל, את ה־OAuth URL מגדירים כ־ENV ומפנים אליו דרך <code>/auth/:provider</code>.</p>
    <div class="grid">${cards}</div>
  </div>`;

  res.type('html').send(layout({ title: 'Connect', bodyHtml }));
});

app.get('/connect/:provider', (req, res) => {
  const providerKey = String(req.params.provider || '').toLowerCase();
  const p = PROVIDERS[providerKey];
  if (!p) return res.status(404).type('html').send(layout({ title: 'Not found', bodyHtml: '<div class="hero"><h1>Not found</h1></div>' }));

  const configuredUrl = providerAuthUrl(providerKey);

  const bodyHtml = `
  <div class="hero">
    <h1>Connect ${escapeHtml(p.label)}</h1>
    <p>לחיצה על הכפתור תשלח לנתיב <code>/auth/${escapeHtml(providerKey)}</code> שמבצע redirect ל־OAuth URL (אם הוגדר).</p>

    <div class="btnrow">
      <a class="btn primary" href="/auth/${escapeHtml(providerKey)}">Continue to ${escapeHtml(p.label)} OAuth</a>
      <a class="btn" href="/connect">Back</a>
    </div>

    <div class="hr"></div>
    <div class="small">Configured OAuth URL env: <code>${escapeHtml(p.env)}</code></div>
    <div class="small">Current value: <code>${escapeHtml(configuredUrl || '(not set)')}</code></div>
    <div class="small">Callback placeholder: <code>${escapeHtml(BASE_URL)}/auth/${escapeHtml(providerKey)}/callback</code></div>
  </div>`;

  res.type('html').send(layout({ title: `Connect ${p.label}`, bodyHtml }));
});

app.get('/auth/:provider', (req, res) => {
  const providerKey = String(req.params.provider || '').toLowerCase();
  const p = PROVIDERS[providerKey];
  if (!p) return res.status(404).json({ error: 'Unknown provider' });

  const url = providerAuthUrl(providerKey);
  if (!url) {
    return res
      .status(400)
      .type('html')
      .send(
        layout({
          title: 'OAuth URL missing',
          bodyHtml: `
          <div class="hero">
            <h1>Missing configuration</h1>
            <p>צריך להגדיר <code>${escapeHtml(p.env)}</code> כדי לבצע redirect ל־OAuth.</p>
            <div class="btnrow"><a class="btn" href="/connect/${escapeHtml(providerKey)}">Back</a></div>
          </div>`,
        })
      );
  }

  return res.redirect(302, url);
});

app.get('/auth/:provider/callback', (req, res) => {
  const providerKey = String(req.params.provider || '').toLowerCase();
  const p = PROVIDERS[providerKey];
  if (!p) return res.status(404).type('html').send(layout({ title: 'Not found', bodyHtml: '<div class="hero"><h1>Not found</h1></div>' }));

  const code = req.query.code ? String(req.query.code) : '';
  const state = req.query.state ? String(req.query.state) : '';
  const error = req.query.error ? String(req.query.error) : '';

  const bodyHtml = `
  <div class="hero">
    <h1>${escapeHtml(p.label)} callback</h1>
    <p>זה דף placeholder להדגמת callback. במוצר עצמו כאן תחליפו את <code>code</code> לטוקן ושומרים אותו אצלכם.</p>
    <div class="card">
      <div class="small"><strong>error</strong>: <code>${escapeHtml(error || '(none)')}</code></div>
      <div class="small"><strong>code</strong>: <code>${escapeHtml(code || '(none)')}</code></div>
      <div class="small"><strong>state</strong>: <code>${escapeHtml(state || '(none)')}</code></div>
    </div>
    <div class="btnrow"><a class="btn" href="/connect">Back to connect</a></div>
  </div>`;

  res.type('html').send(layout({ title: 'Callback', bodyHtml }));
});

app.get('/privacy', (req, res) => {
  const bodyHtml = `
  <div class="hero">
    <h1>Privacy Policy</h1>
    <p class="small">Last updated: ${escapeHtml(new Date().toISOString().slice(0, 10))}</p>

    <div class="card">
      <h2>Summary</h2>
      <p>yhub.me מספקת שירותי אינטגרציה לרשתות חברתיות (למשל Instagram/TikTok/Facebook). בדף זה מתוארים סוגי המידע שאנחנו אוספים, מטרות העיבוד, ואיך ניתן לפנות אלינו.</p>
      <p class="small">*זה טקסט בסיסי/placeholder. מומלץ שעו"ד פרטיות יעבור עליו לפני פרסום רשמי.*</p>
    </div>

    <div class="grid">
      <div class="card">
        <h2>Data we process</h2>
        <p class="small">פרטי חשבון שמסופקים דרך OAuth (כפוף להרשאות), מזהי משתמש/דפים, ונתוני שימוש בסיסיים לצרכי תפעול.</p>
      </div>
      <div class="card">
        <h2>How we use data</h2>
        <p class="small">חיבור חשבונות, הצגת תובנות/תוכן לפי הרשאות, אבטחה, ותמיכה.</p>
      </div>
      <div class="card">
        <h2>Contact</h2>
        <p class="small">פניות פרטיות ומחיקת מידע: <a href="mailto:${escapeHtml(PRIVACY_EMAIL)}">${escapeHtml(PRIVACY_EMAIL)}</a></p>
      </div>
    </div>
  </div>`;

  res.type('html').send(layout({ title: 'Privacy Policy', bodyHtml }));
});

app.get('/terms', (req, res) => {
  const bodyHtml = `
  <div class="hero">
    <h1>Terms of Service</h1>
    <p class="small">Last updated: ${escapeHtml(new Date().toISOString().slice(0, 10))}</p>

    <div class="card">
      <h2>Basic terms</h2>
      <p class="small">שימוש בשירות כפוף לעמידה בחוק, בתנאי הפלטפורמות (Meta/TikTok), ובמדיניות שלכם. השירות מסופק "כמות שהוא" ועשוי להשתנות.</p>
      <p class="small">*זה טקסט בסיסי/placeholder. מומלץ לעבור עם עו"ד לפני פרסום רשמי.*</p>
    </div>

    <div class="card">
      <h2>Support</h2>
      <p class="small">יצירת קשר: <a href="mailto:${escapeHtml(SUPPORT_EMAIL)}">${escapeHtml(SUPPORT_EMAIL)}</a></p>
    </div>
  </div>`;

  res.type('html').send(layout({ title: 'Terms of Service', bodyHtml }));
});

app.get('/data-deletion', (req, res) => {
  const bodyHtml = `
  <div class="hero">
    <h1>Data Deletion Instructions</h1>
    <p>אם התחברתם ל־yhub.me דרך Instagram/Facebook/TikTok ואתם רוצים למחוק את המידע שלכם, ניתן להגיש בקשה כאן או במייל.</p>

    <div class="grid">
      <div class="card">
        <h2>Option 1: Email</h2>
        <p class="small">שלחו בקשה ל־<a href="mailto:${escapeHtml(PRIVACY_EMAIL)}">${escapeHtml(PRIVACY_EMAIL)}</a> עם הפרטים הבאים:</p>
        <p class="small">- כתובת אימייל של החשבון אצלנו (אם קיימת)<br/>- שם משתמש/ID בפלטפורמה (אם ידוע)<br/>- בקשה למחיקה מלאה</p>
      </div>
      <div class="card">
        <h2>Option 2: Form</h2>
        <p class="small">הטופס שולח בקשה לשרת (לוג בלבד כרגע). בפרודקשן מומלץ לחבר לטיקט/DB/מייל.</p>
        <form class="form" method="post" action="/data-deletion/request">
          <input name="email" type="email" placeholder="Email" required />
          <input name="platform" type="text" placeholder="Platform (instagram/facebook/tiktok)" />
          <textarea name="details" placeholder="Details (username/user id, what to delete)"></textarea>
          <button class="btn primary" type="submit">Submit request</button>
        </form>
      </div>
    </div>

    <div class="hr"></div>
    <div class="small">We aim to respond within a reasonable timeframe (e.g. 30 days), subject to verification and legal requirements.</div>
  </div>`;

  res.type('html').send(layout({ title: 'Data Deletion', bodyHtml }));
});

app.post('/data-deletion/request', (req, res) => {
  const email = req.body?.email ? String(req.body.email).trim() : '';
  const platform = req.body?.platform ? String(req.body.platform).trim() : '';
  const details = req.body?.details ? String(req.body.details).trim() : '';

  // Minimal handling: log. Replace with DB/email/ticketing in production.
  console.log('[data-deletion-request]', {
    at: new Date().toISOString(),
    email,
    platform,
    details,
    ip: req.ip,
    userAgent: req.get('user-agent') || '',
  });

  const bodyHtml = `
  <div class="hero">
    <h1>Request received</h1>
    <p>קיבלנו את הבקשה. אם נצטרך אימות נוסף ניצור קשר במייל שסיפקת.</p>

    <div class="card">
      <div class="small"><strong>Email</strong>: <code>${escapeHtml(email || '(none)')}</code></div>
      <div class="small"><strong>Platform</strong>: <code>${escapeHtml(platform || '(none)')}</code></div>
    </div>

    <div class="btnrow">
      <a class="btn primary" href="/">Back home</a>
      <a class="btn" href="/data-deletion">Back to data deletion</a>
    </div>
  </div>`;

  res.type('html').send(layout({ title: 'Request received', bodyHtml }));
});

app.get('/healthz', (req, res) => {
  res.json({ ok: true, time: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`yhub.me site listening on ${BASE_URL}`);
});
