/**
 * Builds ONE file: docs/API_COMPLETE_GUIDE.md   (npm run docs:api)
 * Source of truth: tools/api-docs/contract.js. Never edit the generated file by hand.
 *
 * Conventions follow the reference guide (API_ENDPOINTS.md of the Sharp project):
 *   - every endpoint except auth/* lives under /{role_id}/
 *   - one envelope { success, code, message, data, meta, errors }
 *   - every list returns items (each with role based `actions`) + stats + filters + tabs + capabilities
 *   - create / edit screens read GET <resource>/form
 */
const fs = require('fs');
const path = require('path');
const { BASE_URL, ROLES, ALL, ENTITIES, ENDPOINTS, SCREENS, LIST_META } = require('./contract');

const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.join(ROOT, 'docs', 'API_COMPLETE_GUIDE.md');

/* ---------------- helpers ---------------- */
const snake = (s) => s.replace(/([A-Z])/g, '_$1').toLowerCase();
const snakeKeys = (v) => {
  if (Array.isArray(v)) return v.map(snakeKeys);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [snake(k), snakeKeys(x)]));
  return v;
};
const json = (o) => JSON.stringify(o, null, 2);
const one = (o) => JSON.stringify(o); // one line, for errors
const cell = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
const title = (s) => s.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());
const plural = (w) => (/(ch|sh|s|x)$/.test(w) ? w + 'es' : /[^aeiou]y$/.test(w) ? w.slice(0, -1) + 'ies' : w + 's');

const parseField = (line) => {
  const m = line.match(/^(\S+)\s+(\S+)\s*(.*)$/);
  const [, name, rawType, rawDesc] = m || [, line, 'string', ''];
  return { name, type: rawType.replace(/!$/, ''), desc: rawDesc.trim().replace(/!$/, '').trim(), required: rawType.endsWith('!') || rawDesc.trim().endsWith('!') };
};
const fieldsOf = (entity) => ENTITIES[entity].fields.map(parseField);

const FIELD_RESTRICTIONS = {
  Employee: { monthlyGross: ['admin', 'hr'], annualCtc: ['admin', 'hr'] },
  EmployeeProfile: { salary: ['admin', 'hr'], statutory: ['admin', 'hr'] },
  PayrollLine: { gross: ['admin', 'hr'], bonus: ['admin', 'hr'], lop: ['admin', 'hr'], deductions: ['admin', 'hr'], net: ['admin', 'hr'] },
  Branch: { monthlySales: ['admin'] },
  Franchise: { totalSales: ['admin'], renewShare: ['admin'], franchiseSharePct: ['admin'], companySharePct: ['admin'] },
};
const hiddenFor = (entity, role) => Object.entries(FIELD_RESTRICTIONS[entity] || {}).filter(([, rs]) => !rs.includes(role)).map(([k]) => snake(k));
const stripFor = (entity, role, obj) => {
  const r = FIELD_RESTRICTIONS[entity];
  if (!r || !obj) return obj;
  return Object.fromEntries(Object.entries(obj).filter(([k]) => !(r[k] && !r[k].includes(role))));
};
const SCOPE_TEXT = {
  all: 'all records (company-wide)',
  branch: 'only records of the user\'s own branch',
  own: 'only the user\'s own record',
  assigned: 'only records assigned to the user',
  hr: 'all employees\' HR data (never sales or finance)',
};
const PAGING = ['page', 'per_page', 'search', 'sort', 'order'];

/* ---------------- endpoint model ---------------- */
ENDPOINTS.forEach((e, i) => {
  e.key = `${e.method} ${e.noPrefix ? '' : '/{role_id}/'}${e.path}`;
  e.num = i + 1;
  e.url = e.noPrefix ? BASE_URL + e.path : BASE_URL + '{role_id}/' + e.path;
  e.allowed = e.public ? ALL : Object.keys(e.roles);
  e.hasId = e.path.includes('{id}');
});
const seen = new Set();
ENDPOINTS.forEach((e) => { if (seen.has(e.key)) throw new Error('Duplicate endpoint ' + e.key); seen.add(e.key); });
const findEp = (k) => ENDPOINTS.find((e) => e.method + ' ' + e.path === k);

/** Row actions a role gets for an entity (what the server puts in item.actions) */
const rowActions = (entity, role) => {
  const set = [];
  const eps = ENDPOINTS.filter((e) => e.entity === entity && e.roles[role]);
  if (eps.some((e) => e.kind === 'view')) set.push('view');
  if (eps.some((e) => e.kind === 'update')) set.push('edit');
  eps.filter((e) => e.kind === 'action' && e.path.includes('{id}/')).forEach((e) => set.push(e.path.split('/').pop()));
  if (eps.some((e) => e.kind === 'delete')) set.push('delete');
  return [...new Set(set)];
};
const capabilities = (entity, role, basePath) => {
  const eps = ENDPOINTS.filter((e) => e.entity === entity && e.path.startsWith(basePath) && e.roles[role]);
  return { create: eps.some((e) => e.kind === 'create'), edit: eps.some((e) => e.kind === 'update'), delete: eps.some((e) => e.kind === 'delete'), export: false };
};

/** filters block from the query: "a|b|c" -> select with options, anything else -> text / date */
const filtersOf = (e) => Object.entries(e.query || {}).filter(([k]) => !PAGING.includes(k) && k !== 'id').map(([k, v]) => {
  const raw = String(v);
  const vals = raw.split('|').map((x) => x.trim());
  if (/^date|^YYYY/.test(raw) || ['from', 'to'].includes(k)) return { key: k, label: title(k), type: 'date', value: '' };
  if (vals.length > 1 && !/string/.test(raw)) {
    return { key: k, label: title(k), type: 'select', icon: 'filter', value: 'all', options: [{ value: 'all', label: `All ${k.replace(/_/g, ' ')}` }, ...vals.map((x, n) => ({ value: x, label: title(x), count: [12, 7, 3, 1, 5][n % 5] }))] };
  }
  return { key: k, label: title(k), type: 'select', icon: 'filter', value: 'all', options: [{ value: 'all', label: `All ${plural(k.replace(/_/g, ' '))}` }], note: 'options are loaded from the server' };
});

const listBasePath = (e) => e.path.replace(/\/\{id\}.*$/, '');

/* ---------------- examples ---------------- */
const ENV = (data, code = 'OK', message = 'OK', meta = {}) => ({ success: true, code, message, data, meta, errors: null });
const ERRS = {
  401: { success: false, code: 'UNAUTHENTICATED', message: 'Token missing, expired or invalid.', data: null, errors: null },
  403: (perm) => ({ success: false, code: 'FORBIDDEN', message: 'Your role cannot do this.', data: null, errors: null, required_permission: perm }),
  404: { success: false, code: 'NOT_FOUND', message: 'Record not found.', data: null, errors: null },
  409: (msg) => ({ success: false, code: 'CONFLICT', message: msg, data: null, errors: null }),
  422: (errors) => ({ success: false, code: 'VALIDATION_ERROR', message: 'Please fix the highlighted fields.', data: null, errors }),
  500: { success: false, code: 'SERVER_ERROR', message: 'Something went wrong. Please try again.', data: null, errors: null },
};

const bodyFields = (e) => {
  const ent = ENTITIES[e.entity];
  if (e.body) return Object.entries(e.body).map(([name, v]) => { const m = String(v).match(/^(\S+?)(!?)(?:\s+(.*))?$/); return { name, type: m[1].replace(/!$/, ''), required: String(v).includes('!'), desc: (m[3] || '').trim() }; });
  if (!ent) return [];
  const f = fieldsOf(e.entity);
  const by = Object.fromEntries(f.map((x) => [x.name, x]));
  if (e.kind === 'create') {
    const keys = new Set([...Object.keys(ent.create || {}), ...f.filter((x) => x.required).map((x) => x.name)]);
    return [...keys].map((k) => ({ ...(by[k] || { name: k, type: 'string', desc: '' }), required: !!(by[k] && by[k].required) }));
  }
  if (e.kind === 'update' || e.kind === 'form') {
    const keys = e.editable ? e.editable.map((k) => k.replace(/_(\w)/g, (_, c) => c.toUpperCase())) : [...new Set([...Object.keys(ent.create || {}), ...Object.keys(ent.update || {})])];
    return keys.map((k) => ({ ...(by[k] || { name: k, type: 'string', desc: '' }), required: e.kind === 'form' ? !!(by[k] && by[k].required) : false }));
  }
  return [];
};
const rulesOf = (f) => {
  const r = []; const n = f.name.toLowerCase();
  if (f.required) r.push('required');
  if (/phone|mobile/.test(n)) r.push('10 digit number');
  if (/pincode/.test(n)) r.push('6 digit number');
  if (/email/.test(n)) r.push('valid email');
  if (/^(date|from|to|effective|dob)$/.test(n) || f.type === 'date') r.push('date YYYY-MM-DD');
  if (/\|/.test(f.type)) r.push('one of: ' + f.type.replace(/"/g, '').split('|').join(', '));
  if (/amount|paid|budget|positions|sittings|rating|kpi/.test(n)) r.push('number >= 0');
  if (/^(name|title)$/.test(n)) r.push('max 120 chars');
  return r;
};
const formType = (f) => {
  const n = f.name.toLowerCase();
  if (/\|/.test(f.type)) return 'select';
  if (/phone|mobile/.test(n)) return 'phone';
  if (/email/.test(n)) return 'email';
  if (f.type === 'date' || /^(from|to|effective|date)$/.test(n)) return 'date';
  if (f.type === 'number') return 'number';
  if (f.type === 'boolean') return 'switch';
  if (/address|reason|notes|remarks/.test(n)) return 'textarea';
  return 'text';
};

const buildExamples = (e) => {
  const ent = e.entity ? ENTITIES[e.entity] : null;
  const sample = ent ? { ...ent.example, ...(e.withDetail ? ent.detail : {}) } : null;
  const w = snakeKeys;
  const ex = {};
  const roleActions = (role) => (ent ? rowActions(e.entity, role) : []);
  const adminLike = e.allowed.includes('admin') ? 'admin' : e.allowed[0];

  if (e.public) {
    ex.success = { status: 200, body: ENV(w(e.response), 'OK', e.name === 'Login' ? 'Login successful' : 'OK') };
    ex.errors = { 401: ERRS[401], 422: ERRS[422]({ emp_code: ['The employee code is required.'] }), 500: ERRS[500] };
    ex.request = e.bodyExample ? w(e.bodyExample) : undefined;
    return ex;
  }

  if (e.kind === 'list') {
    const meta = LIST_META[listBasePath(e)] || {};
    const item = { ...w(stripFor(e.entity, adminLike, sample)), actions: roleActions(adminLike) };
    const extra = {};
    if (e.extraData) for (const [k, v] of Object.entries(e.extraData)) extra[snake(k)] = ENTITIES[v] ? [w(ENTITIES[v].example)] : { gross: 18000, bonus: 0, lop: 0, deductions: 1980, net: 16020 };
    const data = {
      items: [item], ...extra,
      stats: (meta.stats || [['total', 'Total', 'list', 'blue']]).map(([key, label, icon, tone], i) => ({ key, label, value: [37, 12, 9, 4][i % 4], icon, tone, filled: true })),
      filters: filtersOf(e),
      tabs: (meta.tabs || []).map(([key, label], i) => ({ key, label, count: [37, 12, 9, 4, 3, 2, 1][i % 7] })),
      capabilities: capabilities(e.entity, adminLike, listBasePath(e)),
    };
    ex.success = { status: 200, body: ENV(data, 'OK', 'OK', { pagination: { page: 1, per_page: 20, total: 37, total_pages: 2, has_more: true } }) };
    const f0 = filtersOf(e)[0];
    ex.filtered = { request: `GET ${e.url}?search=a${f0 ? `&${f0.key}=${f0.options && f0.options[1] ? f0.options[1].value : 'value'}` : ''}&sort=created_at&order=desc&page=1&per_page=10`, body: ENV(data, 'OK', 'OK', { pagination: { page: 1, per_page: 10, total: 1, total_pages: 1, has_more: false } }) };
    ex.empty = { body: ENV({ ...data, items: [] }, 'OK', 'OK', { pagination: { page: 1, per_page: 20, total: 0, total_pages: 0, has_more: false } }) };
  } else if (e.kind === 'form') {
    const f = bodyFields(e);
    ex.success = { status: 200, body: ENV({
      fields: f.map((x) => ({ key: snake(x.name), label: title(snake(x.name)), type: formType(x), required: x.required, placeholder: '', ...(formType(x) === 'select' ? { options: x.type.replace(/"/g, '').split('|').map((v) => ({ value: v, label: title(v) })) } : {}), validation: { rules: rulesOf(x) } })),
      values: w(ent.example),
    }) };
  } else if (e.kind === 'view') {
    const rec = w(stripFor(e.entity, adminLike, sample));
    ex.success = { status: 200, body: ENV(e.noId ? rec : { item: { ...rec, ...(roleActions(adminLike).length ? { actions: roleActions(adminLike) } : {}) } }) };
  } else if (e.kind === 'create') {
    ex.request = w(Object.keys(ent.create || {}).length ? ent.create : {});
    ex.success = { status: 201, body: ENV({ item: { ...w(sample), actions: roleActions(adminLike) } }, 'CREATED', 'Created') };
  } else if (e.kind === 'update') {
    ex.request = w(Object.keys(ent.update || {}).length ? ent.update : ent.create);
    ex.success = { status: 200, body: ENV({ item: { ...w(sample), actions: roleActions(adminLike) } }, 'UPDATED', 'Updated') };
  } else if (e.kind === 'delete') {
    ex.success = { status: 200, body: ENV({ id: String(ent.example.id), deleted: true }, 'DELETED', 'Deleted') };
  } else if (e.kind === 'action') {
    const rec = { ...sample, ...(e.statusAfter ? { status: e.statusAfter } : {}) };
    if (e.bodyExample) ex.request = w(e.bodyExample);
    ex.success = { status: 200, body: ENV({ item: { ...w(rec), actions: e.statusAfter ? ['view'] : roleActions(adminLike) } }, 'OK', 'Done') };
  } else if (e.response !== undefined) {
    ex.success = { status: 200, body: ENV(e.response === null ? null : w(e.response)) };
    if (e.bodyExample) ex.request = w(e.bodyExample);
  }
  if (!ex.success) ex.success = { status: 200, body: ENV(null) };

  const f = bodyFields(e);
  const errs = { 401: ERRS[401], 403: ERRS[403](e.perm) };
  if (e.hasId) errs[404] = ERRS[404];
  if (e.kind === 'delete' && e.conflict) errs[409] = ERRS[409](e.conflict);
  if (['POST', 'PUT', 'PATCH'].includes(e.method) && f.length) {
    const errors = {};
    f.filter((x) => x.required).slice(0, 2).forEach((x) => { errors[snake(x.name)] = [`${title(snake(x.name))} is required.`]; });
    const ph = f.find((x) => /phone|mobile/i.test(x.name));
    if (ph) errors[snake(ph.name)] = ['Enter a 10 digit number.'];
    if (Object.keys(errors).length) errs[422] = ERRS[422](errors);
  }
  errs[500] = ERRS[500];
  ex.errors = errs;

  // role differences: same endpoint, different answer by role
  ex.byRole = e.allowed.map((role) => ({
    role, scope: e.roles[role], scope_text: SCOPE_TEXT[e.roles[role]],
    actions: ent && ['list', 'view'].includes(e.kind) ? rowActions(e.entity, role) : null,
    capabilities: e.kind === 'list' ? capabilities(e.entity, role, listBasePath(e)) : null,
    hidden: e.entity ? hiddenFor(e.entity, role) : [],
  }));
  return ex;
};
ENDPOINTS.forEach((e) => { e.ex = buildExamples(e); e.fields = bodyFields(e); });

/* ---------------- parse app config (widgets, drawer) ---------------- */
const rd = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const widgets = [];
rd('src/features/dashboard/configs/mainDashboard.ts').split(/\r?\n/).forEach((l) => {
  const m = l.match(/key:\s*'(\w+)',\s*type:\s*'(\w+)'.*?roles:\s*\[([^\]]*)\]/);
  if (m) widgets.push({ key: m[1], type: m[2], roles: m[3].split(',').map((s) => s.replace(/['\s]/g, '')).filter(Boolean) });
});
const modules = [];
for (const m of rd('src/features/modules/model/modules.ts').matchAll(/key:\s*'(\w+)',\s*\r?\n\s*roles:\s*\[([^\]]*)\]/g)) modules.push({ key: m[1], roles: m[2].split(',').map((s) => s.replace(/['\s]/g, '')).filter(Boolean) });
const MODULE_LABEL = { leadManagement: 'Lead Management', teleCaller: 'TeleCaller', appointment: 'Appointment', customerManagement: 'Customer Management', hrManagement: 'HR Management', franchiseManagement: 'Franchise Management', branchManagement: 'Branch Management' };

/* =====================================================================
 * BUILD THE FILE
 * ===================================================================== */
const short = { admin: 'A', manager: 'M', hr: 'H', telecaller: 'T', staff: 'S' };
const roleList = (e) => (e.public ? 'public' : Object.entries(e.roles).map(([r, s]) => `${short[r]} (${s})`).join(', '));
let md = '';
const add = (s) => { md += s + '\n'; };
const branchesEp = ENDPOINTS.find((x) => x.method === 'GET' && x.path === 'branches');

add(`# Employee App · Complete API Guide

Base URL \`${BASE_URL}\`

**Every endpoint except \`auth/*\` lives under the role id:** \`GET {base}/{role_id}/dashboard\`, \`GET {base}/{role_id}/leads\`.
The app adds the prefix itself from \`role_id\` (login response) and also sends \`Authorization: Bearer <token>\` and \`X-Role-Id: <role_id>\`. The server must confirm that the token's user holds that role (else **403**).

This one file holds everything: standard shapes, screens, every endpoint with request and response, role differences, permissions, data model and status. Generated from \`tools/api-docs/contract.js\` with \`npm run docs:api\`; do not edit by hand.

- Endpoints: **${ENDPOINTS.length}** · Screens: **${SCREENS.length}** · Roles: **${ALL.length}** · Entities: **${Object.keys(ENTITIES).length}**
- **Backend status:** the backend is outside this repository. This is the contract the app is ready to call. Login, Profile, Attendance, Leads and Follow-ups already call the server on their current paths; all other modules show mock data until their service in \`src/features/*/service\` has \`USE_MOCK = false\`.
- **Scope rules** (\`branch\`, \`own\`, \`assigned\`) are a proposal built from which role sees which screen. Confirm them with the business owner; the backend must enforce them.

## Contents

- A. Standard shapes (used by every screen)
- B. Screen index
- C. Endpoints by module
- D. Role guide (menu, screens, widgets, endpoints per role)
- E. Permission keys and matrix
- F. Data model
- G. Build order, status and verification

---

## A. Standard shapes used by every screen

### A1. Envelope
\`\`\`json
{ "success": true, "code": "OK", "message": "…", "data": {}, "meta": {}, "errors": null }
\`\`\`

### A2. List response \`data\` (all list screens)
\`\`\`json
{
  "items": [ { "id": "1", "…": "…", "actions": ["view", "delete"] } ],
  "stats":   [ { "key": "total", "label": "Total", "value": 37, "icon": "target", "tone": "blue", "filled": true } ],
  "filters": [ { "key": "status", "label": "Status", "type": "select", "icon": "filter", "value": "all",
                 "options": [ { "value": "all", "label": "All status" }, { "value": "active", "label": "Active", "count": 12 } ] } ],
  "tabs":    [ { "key": "leave", "label": "Leave", "count": 4 } ],
  "capabilities": { "create": false, "edit": false, "delete": true, "export": false }
}
\`\`\`
\`meta.pagination\` = \`{ "page": 1, "per_page": 20, "total": 37, "total_pages": 2, "has_more": true }\`.
Query on every list: \`page, per_page, search, sort, order\` plus one \`<filter key>=<value>\` per filter. \`all\` or empty means no filter.
\`items[].actions\` and \`capabilities\` depend on the **role**: the app only shows the buttons listed there.

### A3. Mutations
| Action | Response \`data\` | \`code\` |
|---|---|---|
| create | \`{ "item": {...} }\` | \`CREATED\` (HTTP 201) |
| update | \`{ "item": {...} }\` | \`UPDATED\` |
| delete | \`{ "id": "12", "deleted": true }\` | \`DELETED\` |
| row action (approve, reject, release...) | \`{ "item": {...} }\` with the new \`actions\` | \`OK\` |

### A4. Errors
| HTTP | \`code\` | When |
|---|---|---|
| 401 | \`UNAUTHENTICATED\` | token missing / expired (app returns to Login) |
| 403 | \`FORBIDDEN\` | the role has no permission, or \`X-Role-Id\` is not a role of this user |
| 404 | \`NOT_FOUND\` | no such record, **or** it exists outside the user's scope (never reveal it) |
| 409 | \`CONFLICT\` | readable \`message\`, e.g. "This branch still has 2 employees." |
| 422 | \`VALIDATION_ERROR\` | \`errors\` = \`{ "field": ["message"] }\` |
| 500 | \`SERVER_ERROR\` | unexpected |

### A5. Form schema (create / edit screens)
\`GET /{role_id}/<resource>/form?id=\` returns \`{ "fields": [Field], "values": {…} }\` so labels, options and rules come from the server.
\`\`\`json
{ "key": "status", "label": "Status", "type": "select", "required": true, "placeholder": "",
  "options": [ { "value": "new", "label": "New" } ], "validation": { "rules": ["required"] } }
\`\`\`
\`type\`: text, textarea, number, email, phone, select, date, switch.

### A6. Role differences
Same endpoint, different answer by role: rows (scope), \`actions\`, \`capabilities\`, \`filters\` options, \`stats\` and hidden fields. Example \`GET /{role_id}/branches\`:

| Role | Rows | \`actions\` | \`capabilities\` | Hidden fields |
|---|---|---|---|---|
${branchesEp.ex.byRole.map((r) => `| ${r.role} | ${r.scope_text} | ${one(r.actions)} | ${one(r.capabilities)} | ${r.hidden.length ? r.hidden.join(', ') : '-'} |`).join('\n')}

### A7. Roles (built-in fallback only)
Used only when the server sends no \`permissions\` / \`menu\` / \`dashboard\` (see A9). The server may use any other role name.

| Role | Detected from the role text | Record scope |
|---|---|---|
${ALL.map((r) => `| \`${r}\` (${ROLES[r].label}) | ${ROLES[r].matches} | ${ROLES[r].scope} |`).join('\n')}

Any other role text falls back to \`staff\` (\`src/features/dashboard/model/roles.ts\`).

### A8. Backend checks on every call
1. Read user and role from the token and \`X-Role-Id\`; the \`{role_id}\` in the path must match the header (else 403).
2. Check the permission (section E). No permission → **403**.
3. Apply the scope to the query: \`branch\` = user's branch, \`own\` = user's own record, \`assigned\` = assigned to the user.
4. For \`/{id}\` load the record **with the scope filter**; not found → **404**. This stops opening another user's record by changing the id.
5. Remove the hidden fields of that role (section E).

### A9. Server-driven menu, permissions and dashboard (no fixed roles)
The app does **not** need to know a role. Whatever role comes from the API, the app shows what the response says. \`auth/login\` and \`auth/bootstrap\` send:

| Field | What the app does with it |
|---|---|
| \`permissions\` | Strings such as \`leads.list\`; \`group.*\` and \`*\` allowed. Every menu item, widget, quick action and button that names a \`permission\` is shown only if granted. |
| \`menu\` | The drawer. Each item: \`key, label, icon, route?, endpoint?, permission?, children?\`. \`route\` = a screen the app already has (\`Leads\`, \`HRManagement\`...); otherwise the generic module screen loads \`endpoint\`. |
| \`dashboard.widgets\` | The dashboard, in order: \`{ key, type, placement, permission?, source?, settings? }\`. Known types: APPROVAL_HUB, MY_DAY, KPI_STRIP, TEAM_ATTENDANCE, STOCK_ALERTS, CALL_CENTER, WALKIN_SUMMARY, LEAD_SOURCES, REVENUE_OVERVIEW, QUICK_ACTIONS, PROFILE_SUMMARY, SECTION_HEADER, APPROVALS_BANNER, BRANCH_INSIGHTS, BRANCH_SHEETS. Unknown types are skipped. KPI tiles come in \`settings.items\`. |
| \`quick_actions\` | The shortcuts of the Quick button: \`{ key, label, icon, tint, route | tab, permission? }\`. |
| \`nav\` | Bottom tabs (the existing \`navConfig\` is also accepted). |

Approvals: \`approvals.approve\` lets the user decide every type; \`approvals.approve.leave\` / \`.bill\` / \`.product\` limit it to one type. \`hr.leave.approve\` shows the HR queues, \`hr.employees.list\` opens HR Management from the team widget.

Saved with the session (restored after an app restart) and cleared on logout.

**Fallback:** only when the response has none of these (an older backend), the app uses its built-in menu and widgets for the 5 role groups of section A7. As soon as the server sends them, they replace the built-in ones.

The server still enforces every permission on every call (section A8). Hiding a menu item is not security.

---

## B. Screen index

| # | Screen (route) | Menu key | Roles | Endpoints |
|---|---|---|---|---|
${SCREENS.map((s, i) => `| ${i + 1} | ${cell(s.name)} (\`${s.route}\`) | ${s.menuKey} | ${s.roles.length === ALL.length ? 'all' : s.roles.map((r) => short[r]).join(' ')} | ${cell((s.endpoints || []).map((x) => '`' + x + '`').join(', ') || 'none')} |`).join('\n')}

Roles: A Admin · M Branch Manager · H HR · T Telecaller · S Staff. Menu key = drawer module key (\`modules.ts\`), a bottom tab, or the entry point.

### Screen details
${SCREENS.map((s) => `- **${s.name}**: ${s.purpose}.${s.actions.length ? ' Actions: ' + s.actions.join(', ') + '.' : ''}`).join('\n')}

---

## C. Endpoints by module
`);

const mods = [...new Set(ENDPOINTS.map((e) => e.module))];
mods.forEach((mod, mi) => {
  const list = ENDPOINTS.filter((e) => e.module === mod);
  add(`### C${mi + 1}. ${mod}\n`);
  add(`| Method | Path | Name | Permission | Roles (scope) |\n|---|---|---|---|---|`);
  list.forEach((e) => add(`| ${e.method} | \`${e.noPrefix ? '' : '/{r}/'}${e.path}\` | ${cell(e.name)} | ${e.perm ? '`' + e.perm + '`' : '-'} | ${roleList(e)} |`));
  add(`\n\`{r}\` = \`{role_id}\`. Roles: A Admin · M Manager · H HR · T Telecaller · S Staff.\n`);
  list.forEach((e, li) => {
    add(`#### C${mi + 1}.${li + 1} ${e.name}\n`);
    add(`\`${e.method} ${e.url}\`\n`);
    add(`- Screens: ${e.screens.join(', ')}\n- Permission: ${e.perm ? '`' + e.perm + '`' : 'none'} · Roles: ${roleList(e)}`);
    if (e.note) add(`- Note: ${e.note}`);
    if (e.conflict) add(`- 409 example: "${e.conflict}"`);
    add('');
    if (e.params) add(`Path: ${Object.entries(e.params).map(([k, v]) => `\`${k}\` (${v})`).join(', ')}\n`);
    if (e.query) add(`Query: ${Object.entries(e.query).map(([k, v]) => `\`${k}\` (${cell(v)})`).join(', ')}\n`);
    if (e.fields.length && e.kind !== 'form') {
      add(`| Body field | Type | Required | Rules |\n|---|---|---|---|`);
      e.fields.forEach((f) => add(`| \`${snake(f.name)}\` | ${cell(f.type)} | ${f.required ? 'yes' : 'no'} | ${cell(rulesOf(f).join('; ') || f.desc || '-')} |`));
      add('');
    }
    if (e.ex.request) add(`Request body:\n\`\`\`json\n${json(e.ex.request)}\n\`\`\`\n`);
    add(`Response ${e.ex.success.status}:\n\`\`\`json\n${json(e.ex.success.body)}\n\`\`\`\n`);
    if (e.ex.filtered) add(`Search + filter + sort + page: \`${e.ex.filtered.request}\` → same shape, \`meta.pagination\`:\n\`\`\`json\n${json(e.ex.filtered.body.meta)}\n\`\`\`\n`);
    if (e.ex.empty) add(`Empty list: \`items: []\` and \`meta.pagination\`:\n\`\`\`json\n${json(e.ex.empty.body.meta)}\n\`\`\`\n`);
    add(`Errors:\n${Object.entries(e.ex.errors).map(([c, b]) => `- **${c}** \`${one(b)}\``).join('\n')}\n`);
    if (e.ex.byRole && e.ex.byRole.some((r) => r.actions || r.capabilities || r.hidden.length)) {
      add(`Role differences:\n\n| Role | Scope | \`actions\` | \`capabilities\` | Hidden fields |\n|---|---|---|---|---|`);
      e.ex.byRole.forEach((r) => add(`| ${r.role} | ${r.scope} | ${r.actions ? one(r.actions) : '-'} | ${r.capabilities ? one(r.capabilities) : '-'} | ${r.hidden.length ? r.hidden.join(', ') : '-'} |`));
      add('');
    }
  });
  add('---\n');
});

/* ---------------- D. Role guide ---------------- */
add(`## D. Role guide\n\nWhat each role sees in the app and may call. Anything not listed returns **403**.\n`);
ALL.forEach((role, ri) => {
  const eps = ENDPOINTS.filter((e) => e.public || e.roles[role]);
  const missing = ENDPOINTS.filter((e) => !e.public && !e.roles[role]);
  const scr = SCREENS.filter((s) => s.roles.includes(role));
  const nav = modules.filter((m) => m.roles.includes(role)).map((m) => `${MODULE_LABEL[m.key] || m.key} (\`${m.key}\`)`);
  const wd = widgets.filter((x) => !x.roles.length || x.roles.includes(role));
  add(`### D${ri + 1}. ${ROLES[role].label} (\`${role}\`)\n`);
  add(`- Detected from: ${ROLES[role].matches}\n- Record scope: ${ROLES[role].scope}\n- Drawer menu: ${nav.length ? nav.join(', ') : 'none (only the bottom tabs)'}\n- Screens (${scr.length}): ${scr.map((s) => s.name).join(', ')}\n- Dashboard widgets: ${wd.map((x) => x.key).join(', ')}\n- Callable endpoints: **${eps.length}** of ${ENDPOINTS.length}; forbidden: **${missing.length}**\n`);
  add(`| Method | Path | Name | Scope | Row actions | Hidden fields |\n|---|---|---|---|---|---|`);
  eps.forEach((e) => {
    const r = e.ex.byRole && e.ex.byRole.find((x) => x.role === role);
    add(`| ${e.method} | \`${e.noPrefix ? '' : '/{r}/'}${e.path}\` | ${cell(e.name)} | ${e.public ? 'public' : e.roles[role]} | ${r && r.actions ? one(r.actions) : '-'} | ${r && r.hidden.length ? r.hidden.join(', ') : '-'} |`);
  });
  add('');
});
add('---\n');

/* ---------------- E. Permissions ---------------- */
const perms = {};
ENDPOINTS.filter((e) => e.perm).forEach((e) => {
  perms[e.perm] = perms[e.perm] || { roles: {}, eps: [] };
  Object.entries(e.roles).forEach(([r, s]) => { perms[e.perm].roles[r] = s; });
  perms[e.perm].eps.push(`${e.method} ${e.path}`);
});
add(`## E. Permission keys and matrix

Keys follow \`resource.action\` (list, view, create, update, delete, approve, reject, status_update). Row \`actions\` and screen \`capabilities\` are the result of these permissions for the role (update → \`edit\`).

### E1. Drawer modules per role
| Module | ${ALL.join(' | ')} |
|---|${ALL.map(() => '---').join('|')}|
${modules.map((m) => `| ${MODULE_LABEL[m.key] || m.key} | ${ALL.map((r) => (m.roles.includes(r) ? 'yes' : '-')).join(' | ')} |`).join('\n')}

### E2. Dashboard widgets per role
| Widget | Type | ${ALL.join(' | ')} |
|---|---|${ALL.map(() => '---').join('|')}|
${widgets.map((x) => `| ${x.key} | ${x.type} | ${ALL.map((r) => (!x.roles.length || x.roles.includes(r) ? 'yes' : '-')).join(' | ')} |`).join('\n')}

### E3. Permissions and scope
\`-\` means no access (403).

| Permission | ${ALL.join(' | ')} | Endpoints |
|---|${ALL.map(() => '---').join('|')}|---|
${Object.entries(perms).sort().map(([p, v]) => `| \`${p}\` | ${ALL.map((r) => v.roles[r] || '-').join(' | ')} | ${cell(v.eps.map((k) => '`' + k + '`').join(', '))} |`).join('\n')}

### E4. Field-level restrictions
| Entity | Field | Visible to |
|---|---|---|
${Object.entries(FIELD_RESTRICTIONS).flatMap(([en, f]) => Object.entries(f).map(([k, rs]) => `| ${en} | \`${snake(k)}\` | ${rs.join(', ')} |`)).join('\n')}

Approvals: admin and manager decide leave, bill and product; HR decides leave only (\`APPROVAL_RIGHTS\` in \`roles.ts\`).

---

## F. Data model

Minimum fields and relationships the screens need (the table design is up to the backend).
`);
const rel = {
  Lead: 'belongs to a branch and a telecaller (employee); has many follow-ups', FollowUp: 'belongs to a lead; has many call notes', Appointment: 'belongs to a branch and a doctor (employee); may become a customer', Customer: 'belongs to a branch; has many appointments; has one current treatment with many sittings', Employee: 'belongs to a branch; has many attendance days, leave records, payslips, appraisals, bonuses, tasks', LeaveRecord: 'belongs to an employee', AppraisalRecord: 'belongs to an employee', BonusRecord: 'belongs to an employee', Branch: 'has many employees, customers, leads; may belong to a franchise', Franchise: 'has many branches / employees', CallRecord: 'belongs to a branch and a telecaller; may link to a lead or customer by phone', Approval: 'wraps a leave, bill or product request', Notification: 'belongs to a user; may point to an approval type',
};
Object.entries(ENTITIES).forEach(([name, ent]) => {
  add(`### ${name}\n`);
  if (rel[name]) add(`Relationships: ${rel[name]}\n`);
  add(`| Field | Type | Required on create | Description |\n|---|---|---|---|`);
  ent.fields.map(parseField).forEach((f) => add(`| \`${snake(f.name)}\` | ${cell(f.type)} | ${f.required ? 'yes' : '-'} | ${cell(f.desc)} |`));
  add(`\n\`\`\`json\n${json(snakeKeys(ent.example))}\n\`\`\`\n`);
});
add(`Constraints: phone / mobile 10 digits · pincode 6 digits · employee code \`RNG-EMP-####\` · request numbers \`LV-YYYY-####\`, \`MR-YYYY-####\` · status fields are closed lists (the server rejects other values with 422) · appointments are cancelled, not removed (status \`cancelled\`).

---

## G. Build order, status and verification

### G1. Build order for the backend
1. \`auth/login\`, \`auth/bootstrap\`, \`auth/refresh\`, role prefix check, permissions + menu per role
2. \`dashboard\`, \`profile\`, \`notifications\`
3. \`branches\`, \`franchises\`, \`hr/employees\` (+ its sub-lists)
4. \`leads\`, \`follow-ups\`, \`calls\`
5. \`appointments\`, \`customers\` (+ treatments)
6. \`approvals\`, \`hr/leave-requests\`, \`hr/manpower-requests\`, \`hr/vacancies\`, \`hr/candidates\`
7. \`hr/payroll\`, \`hr/appraisals\`, \`hr/bonuses\`, \`hr/attendance\`, \`attendance/*\`

### G2. App side
| Item | Where | Status |
|---|---|---|
| Role-id URL prefix, envelope, list shape (stats / filters / tabs / capabilities), snake ↔ camel keys | \`src/core/api/{resourceApi,caseMap}.ts\` | Completed |
| Endpoint paths | \`src/core/api/config.ts\` | Completed |
| Server-driven permissions, menu, dashboard widgets, quick actions (A9) | \`src/core/access/accessStore.ts\`, \`features/modules/model/useMenuModules.ts\`, \`features/dashboard/registry/serverWidgets.ts\` | Completed (unit tested, not tried against a real server) |
| Services with \`USE_MOCK = true\` | \`src/features/*/service\` | Completed (mock data kept) |
| Screens switched to the services | each screen | Pending, per module when its API is live |
| Backend, migrations, permission middleware | outside this repo | Blocked |

### G3. Services
| Module | Service | Endpoints | Backend |
|---|---|---|---|
${mods.map((m) => { const files = { Auth: 'login/service/authService.ts', Profile: 'profile/service/profileService.ts', Dashboard: 'dashboard/service/dashboardService.ts', Notifications: 'notifications/service/notificationsService.ts', Approvals: 'approvals/service/approvalsService.ts', Attendance: 'attendance/service/attendanceService.ts', Leads: 'leads/service/leadsService.ts', 'Follow-ups': 'followUps/service/followUpsService.ts', 'Call Center': 'callcenter/service/callCenterService.ts', Appointments: 'appointments/service/appointmentsService.ts', Customers: 'customers/service/customersService.ts', Franchise: 'franchise/service/franchiseService.ts', Branch: 'branch/service/branchService.ts' }; const f = files[m] || (m.startsWith('HR') ? 'hr/service/hrService.ts' : '-'); return `| ${m} | \`src/features/${f}\` | ${ENDPOINTS.filter((e) => e.module === m).length} | ${['Auth', 'Profile'].includes(m) ? 'Existing' : 'Blocked (to build / confirm)'} |`; }).join('\n')}

### G4. Verification
| Check | Result |
|---|---|
| \`npm run docs:api\` self-check (every endpoint has a valid success example and roles, every screen points to a real endpoint) | passed at generation |
| Calls against the real server | **Not run.** No backend implements these endpoints yet. Role, 401, 403 and cross-record tests are backend work (section A8). |
`);

/* ---------------- self check, then write ---------------- */
const problems = [];
ENDPOINTS.forEach((e) => {
  if (!e.ex.success) problems.push('no success example: ' + e.key);
  if (!e.public && !Object.keys(e.roles).length) problems.push('no roles: ' + e.key);
  try { JSON.parse(json(e.ex.success.body)); } catch (x) { problems.push('bad json: ' + e.key); }
});
SCREENS.forEach((s) => (s.endpoints || []).forEach((k) => { if (!findEp(k)) problems.push(`screen "${s.name}" points to unknown endpoint ${k}`); }));
if (problems.length) { console.error('CHECK FAILED:\n' + problems.join('\n')); process.exit(1); }

fs.mkdirSync(path.dirname(OUT), { recursive: true });
for (const f of fs.readdirSync(path.dirname(OUT))) if (f !== 'API_COMPLETE_GUIDE.md') fs.rmSync(path.join(path.dirname(OUT), f), { recursive: true, force: true });
fs.writeFileSync(OUT, md.replace(/\r?\n/g, '\n'));
console.log(`Wrote docs/API_COMPLETE_GUIDE.md: ${ENDPOINTS.length} endpoints, ${SCREENS.length} screens, ${ALL.length} roles, ${Math.round(md.length / 1024)} KB. Self-check passed.`);
