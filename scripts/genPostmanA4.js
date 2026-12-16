// Generates the Assignment 4 Postman collection WITH assertions (runs headless with Newman).
//   node scripts/genPostmanA4.js
//   npx newman run postman/DeskFlow-A4.postman_collection.json -e postman/DeskFlow-local.postman_environment.json
// The collection is self-contained: it registers its own companies (unique names per run), so it needs no seed data.
const fs = require('node:fs');
const path = require('node:path');

const folders = [];
let current;
const folder = (name) => folders.push((current = { name, item: [] }));

function req(name, method, url, { auth, body, tests = [], pre = [] } = {}) {
  const header = [];
  if (body) header.push({ key: 'Content-Type', value: 'application/json' });
  const item = {
    name,
    request: {
      method,
      header,
      url: { raw: `{{baseUrl}}${url}`, host: ['{{baseUrl}}'], path: url.replace(/^\//, '').split('?')[0].split('/'), query: url.includes('?') ? url.split('?')[1].split('&').map((kv) => ({ key: kv.split('=')[0], value: kv.split('=')[1] })) : undefined },
    },
    event: [{ listen: 'test', script: { type: 'text/javascript', exec: tests.flatMap((t) => t.split('\n')) } }],
  };
  if (auth) item.request.auth = { type: 'bearer', bearer: [{ key: 'token', value: `{{${auth}}}`, type: 'string' }] };
  else item.request.auth = { type: 'noauth' };
  if (body) item.request.body = { mode: 'raw', raw: JSON.stringify(body, null, 2), options: { raw: { language: 'json' } } };
  if (pre.length) item.event.unshift({ listen: 'prerequest', script: { type: 'text/javascript', exec: pre.flatMap((t) => t.split('\n')) } });
  current.item.push(item);
}

const status = (code, label = '') => `pm.test('Status is ${code}${label}', () => pm.response.to.have.status(${code}));`;
const errorFormat = (code) => `pm.test('Error uses the one consistent JSON format', () => {
  const e = pm.response.json().error;
  pm.expect(e).to.be.an('object');
  pm.expect(e.code).to.equal('${code}');
  pm.expect(e.message).to.be.a('string').and.not.empty;
  pm.expect(e.correlationId).to.be.a('string').and.not.empty;
});`;
const save = (name, expr) => `pm.collectionVariables.set('${name}', ${expr});`;

// ---------------------------------------------------------------- 0. public
folder('0. Public');
req('GET /plans (no token) - Free, Pro, Enterprise', 'GET', '/plans', {
  pre: [`pm.collectionVariables.set('runId', String(Date.now()));`],
  tests: [
    status(200),
    `pm.test('Returns the three pricing plans', () => {
  const plans = pm.response.json().data;
  pm.expect(plans.map(p => p.id)).to.have.members(['free', 'pro', 'enterprise']);
  plans.forEach(p => { pm.expect(p.name).to.be.a('string'); pm.expect(p.priceMonthly).to.be.a('number'); pm.expect(p.features).to.be.an('array').that.is.not.empty; });
  pm.expect(plans.find(p => p.id === 'free').priceMonthly).to.equal(0);
});`,
  ],
});

// ---------------------------------------------------------------- 1. auth
folder('1. Auth');
req('POST /auth/register - company A + admin', 'POST', '/auth/register', {
  body: { companyName: 'Postman Co {{runId}}', name: 'Admin A', email: 'admin-{{runId}}@pm.test', password: 'Password123!' },
  tests: [
    status(201),
    `const b = pm.response.json();
pm.test('Creates the company and its admin and returns tokens', () => {
  pm.expect(b.user.role).to.equal('admin');
  pm.expect(b.tenant.name).to.include('Postman Co');
  pm.expect(b.accessToken).to.be.a('string').and.not.empty;
  pm.expect(b.refreshToken).to.be.a('string').and.not.empty;
});
pm.test('Password hash is never returned', () => pm.expect(JSON.stringify(b)).to.not.include('passwordHash'));
${save('adminToken', 'b.accessToken')}
${save('adminRefresh', 'b.refreshToken')}
${save('adminEmail', 'b.user.email')}
${save('tenantAId', 'b.tenant.id')}`,
  ],
});
req('POST /auth/register - validation error (400)', 'POST', '/auth/register', {
  body: { companyName: 'X', name: 'A', email: 'not-an-email', password: 'short' },
  tests: [status(400), errorFormat('VALIDATION_ERROR'), `pm.test('details list the invalid fields', () => pm.expect(pm.response.json().error.details).to.be.an('array').that.is.not.empty);`],
});
req('POST /auth/register - duplicate email (409)', 'POST', '/auth/register', {
  body: { companyName: 'Another Co {{runId}}', name: 'Admin A', email: '{{adminEmail}}', password: 'Password123!' },
  tests: [status(409), `pm.test('Error code is EMAIL_TAKEN', () => pm.expect(pm.response.json().error.code).to.equal('EMAIL_TAKEN'));`],
});
req('POST /auth/login - admin', 'POST', '/auth/login', {
  body: { email: '{{adminEmail}}', password: 'Password123!' },
  tests: [
    status(200),
    `const b = pm.response.json();
pm.test('Returns user and tokens', () => { pm.expect(b.user.email).to.equal(pm.collectionVariables.get('adminEmail')); pm.expect(b.accessToken).to.be.a('string'); pm.expect(b.refreshToken).to.be.a('string'); });
${save('adminToken', 'b.accessToken')}
${save('adminRefresh', 'b.refreshToken')}`,
  ],
});
req('POST /auth/login - wrong password (401)', 'POST', '/auth/login', {
  body: { email: '{{adminEmail}}', password: 'wrong-password' },
  tests: [status(401), errorFormat('UNAUTHORIZED')],
});
req('GET /auth/me', 'GET', '/auth/me', {
  auth: 'adminToken',
  tests: [status(200), `pm.test('Returns the current user', () => { const u = pm.response.json(); pm.expect(u.role).to.equal('admin'); pm.expect(u.email).to.equal(pm.collectionVariables.get('adminEmail')); });`],
});
req('POST /auth/refresh - rotates the refresh token', 'POST', '/auth/refresh', {
  body: { refreshToken: '{{adminRefresh}}' },
  pre: [`pm.collectionVariables.set('oldRefresh', pm.collectionVariables.get('adminRefresh'));`],
  tests: [
    status(200),
    `const b = pm.response.json();
pm.test('A NEW access and refresh token are issued', () => { pm.expect(b.accessToken).to.be.a('string'); pm.expect(b.refreshToken).to.not.equal(pm.collectionVariables.get('oldRefresh')); });
${save('adminToken', 'b.accessToken')}
${save('adminRefresh', 'b.refreshToken')}`,
  ],
});
req('POST /auth/refresh - re-using the OLD refresh token is refused (401)', 'POST', '/auth/refresh', {
  body: { refreshToken: '{{oldRefresh}}' },
  tests: [status(401), errorFormat('UNAUTHORIZED')],
});
// reuse detection revokes the whole token family, so log in again to get a fresh working session
req('POST /auth/login - admin again (after reuse detection)', 'POST', '/auth/login', {
  body: { email: '{{adminEmail}}', password: 'Password123!' },
  tests: [status(200), `const b = pm.response.json();\n${save('adminToken', 'b.accessToken')}\n${save('adminRefresh', 'b.refreshToken')}`],
});

// ---------------------------------------------------------------- 2. users and roles
folder('2. Users and roles');
req('POST /users - admin creates an agent', 'POST', '/users', {
  auth: 'adminToken',
  body: { name: 'Agent A', email: 'agent-{{runId}}@pm.test', password: 'Password123!', role: 'agent' },
  tests: [status(201), `const u = pm.response.json();\npm.test('Role is agent', () => pm.expect(u.role).to.equal('agent'));\n${save('agentId', 'u.id')}\n${save('agentEmail', 'u.email')}`],
});
req('POST /users - admin creates a customer', 'POST', '/users', {
  auth: 'adminToken',
  body: { name: 'Customer A', email: 'customer-{{runId}}@pm.test', password: 'Password123!', role: 'customer' },
  tests: [status(201), `const u = pm.response.json();\npm.test('Role is customer', () => pm.expect(u.role).to.equal('customer'));\n${save('customerId', 'u.id')}\n${save('customerEmail', 'u.email')}`],
});
req('POST /users - admin creates a second customer', 'POST', '/users', {
  auth: 'adminToken',
  body: { name: 'Customer B', email: 'customerb-{{runId}}@pm.test', password: 'Password123!', role: 'customer' },
  tests: [status(201), `${save('customer2Id', 'pm.response.json().id')}`],
});
req('POST /users - admin creates a third customer (for the ownership check)', 'POST', '/users', {
  auth: 'adminToken',
  body: { name: 'Customer C', email: 'customerc-{{runId}}@pm.test', password: 'Password123!', role: 'customer' },
  tests: [status(201), `${save('customer3Email', 'pm.response.json().email')}`],
});
req('POST /auth/login - agent', 'POST', '/auth/login', {
  body: { email: '{{agentEmail}}', password: 'Password123!' },
  tests: [status(200), `${save('agentToken', 'pm.response.json().accessToken')}`],
});
req('POST /auth/login - customer', 'POST', '/auth/login', {
  body: { email: '{{customerEmail}}', password: 'Password123!' },
  tests: [status(200), `${save('customerToken', 'pm.response.json().accessToken')}`],
});
req('POST /auth/login - third customer', 'POST', '/auth/login', {
  body: { email: '{{customer3Email}}', password: 'Password123!' },
  tests: [status(200), `${save('customer2Token', 'pm.response.json().accessToken')}`],
});
req('GET /users - admin sees the five users of the company', 'GET', '/users', {
  auth: 'adminToken',
  tests: [status(200), `pm.test('Lists only users of this company', () => { const b = pm.response.json(); pm.expect(b.data.length).to.equal(5); pm.expect(b.meta.total).to.equal(5); });`],
});
req('GET /users - customer is forbidden (403)', 'GET', '/users', { auth: 'customerToken', tests: [status(403), errorFormat('FORBIDDEN')] });
req('PATCH /users/:id/role - admin promotes customer B to agent', 'PATCH', '/users/{{customer2Id}}/role', {
  auth: 'adminToken',
  body: { role: 'agent' },
  tests: [status(200), `pm.test('Role changed', () => pm.expect(pm.response.json().role).to.equal('agent'));`],
});
req('PATCH /users/:id/role - agent is forbidden (403)', 'PATCH', '/users/{{customerId}}/role', { auth: 'agentToken', body: { role: 'admin' }, tests: [status(403), errorFormat('FORBIDDEN')] });
req('PATCH /users/:id/role - customer is forbidden (403)', 'PATCH', '/users/{{customerId}}/role', { auth: 'customerToken', body: { role: 'admin' }, tests: [status(403), errorFormat('FORBIDDEN')] });
req('PATCH /users/:id/role - invalid role (400)', 'PATCH', '/users/{{customerId}}/role', { auth: 'adminToken', body: { role: 'superuser' }, tests: [status(400), errorFormat('VALIDATION_ERROR')] });

// ---------------------------------------------------------------- 3. tickets
folder('3. Tickets');
req('POST /tickets - customer creates a ticket', 'POST', '/tickets', {
  auth: 'customerToken',
  body: { title: 'Printer-{{runId}} is on fire', description: 'Smoke is coming out of the printer.', priority: 'high' },
  tests: [
    status(201),
    `const t = pm.response.json();
pm.test('Ticket starts open with the right data', () => { pm.expect(t.status).to.equal('open'); pm.expect(t.priority).to.equal('high'); pm.expect(t.number).to.be.a('number'); pm.expect(t.createdBy.email).to.equal(pm.collectionVariables.get('customerEmail')); });
${save('ticketId', 't.id')}`,
  ],
});
req('POST /tickets - validation error (400)', 'POST', '/tickets', {
  auth: 'customerToken',
  body: { title: 'x', priority: 'urgent' },
  tests: [status(400), errorFormat('VALIDATION_ERROR')],
});
req('GET /tickets - customer sees the ticket (paginated)', 'GET', '/tickets', {
  auth: 'customerToken',
  tests: [status(200), `pm.test('Paginated list contains the new ticket', () => { const b = pm.response.json(); pm.expect(b.meta).to.include.keys('page', 'limit', 'total', 'totalPages'); pm.expect(b.data.map(t => t.id)).to.include(pm.collectionVariables.get('ticketId')); });`],
});
req('GET /tickets?status=open', 'GET', '/tickets?status=open', {
  auth: 'agentToken',
  tests: [status(200), `pm.test('Only open tickets', () => { const d = pm.response.json().data; pm.expect(d.length).to.be.above(0); d.forEach(t => pm.expect(t.status).to.equal('open')); });`],
});
req('GET /tickets?priority=high', 'GET', '/tickets?priority=high', {
  auth: 'agentToken',
  tests: [status(200), `pm.test('Only high priority tickets', () => { const d = pm.response.json().data; pm.expect(d.length).to.be.above(0); d.forEach(t => pm.expect(t.priority).to.equal('high')); });`],
});
req('GET /tickets?q=Printer-{{runId}} (search text)', 'GET', '/tickets?q=Printer-{{runId}}', {
  auth: 'agentToken',
  tests: [status(200), `pm.test('Search finds exactly the ticket', () => { const b = pm.response.json(); pm.expect(b.meta.total).to.equal(1); pm.expect(b.data[0].id).to.equal(pm.collectionVariables.get('ticketId')); });`],
});
req('GET /tickets?page=1&limit=1 (pagination)', 'GET', '/tickets?page=1&limit=1', {
  auth: 'agentToken',
  tests: [status(200), `pm.test('Page size is respected', () => { const b = pm.response.json(); pm.expect(b.data.length).to.equal(1); pm.expect(b.meta.limit).to.equal(1); });`],
});
req('GET /tickets/:id', 'GET', '/tickets/{{ticketId}}', {
  auth: 'customerToken',
  tests: [status(200), `pm.test('Returns the ticket', () => pm.expect(pm.response.json().id).to.equal(pm.collectionVariables.get('ticketId')));`],
});
req('GET /tickets/:id - the OTHER customer cannot see it (404)', 'GET', '/tickets/{{ticketId}}', { auth: 'customer2Token', tests: [status(404), errorFormat('NOT_FOUND')] });
req('PATCH status - agent: open to in_progress (200)', 'PATCH', '/tickets/{{ticketId}}', {
  auth: 'agentToken',
  body: { status: 'in_progress' },
  tests: [status(200), `pm.test('Status changed', () => pm.expect(pm.response.json().status).to.equal('in_progress'));`],
});
req('PATCH status - invalid transition in_progress to closed (409)', 'PATCH', '/tickets/{{ticketId}}', {
  auth: 'agentToken',
  body: { status: 'closed' },
  tests: [status(409), errorFormat('INVALID_STATUS_TRANSITION')],
});
req('PATCH status - customer is forbidden (403)', 'PATCH', '/tickets/{{ticketId}}', { auth: 'customerToken', body: { status: 'resolved' }, tests: [status(403), errorFormat('FORBIDDEN')] });
req('POST /tickets/:id/comments - customer comments (201)', 'POST', '/tickets/{{ticketId}}/comments', {
  auth: 'customerToken',
  body: { body: 'Any news? It is still smoking.' },
  tests: [status(201), `pm.test('Comment saved with its author', () => { const c = pm.response.json(); pm.expect(c.body).to.include('still smoking'); pm.expect(c.author.email).to.equal(pm.collectionVariables.get('customerEmail')); });`],
});
req('POST /tickets/:id/comments - empty body (400)', 'POST', '/tickets/{{ticketId}}/comments', { auth: 'agentToken', body: { body: '' }, tests: [status(400), errorFormat('VALIDATION_ERROR')] });
req('GET /tickets/:id/comments', 'GET', '/tickets/{{ticketId}}/comments', {
  auth: 'agentToken',
  tests: [status(200), `pm.test('Has the comment', () => { const b = pm.response.json(); pm.expect(b.data.length).to.equal(1); pm.expect(b.meta.total).to.equal(1); });`],
});
req('PATCH status - agent: in_progress to resolved (200)', 'PATCH', '/tickets/{{ticketId}}', { auth: 'agentToken', body: { status: 'resolved' }, tests: [status(200), `pm.test('Resolved', () => pm.expect(pm.response.json().status).to.equal('resolved'));`] });

// ---------------------------------------------------------------- 4. stats
folder('4. Stats');
req('GET /stats - counts per status', 'GET', '/stats', {
  auth: 'agentToken',
  tests: [status(200), `pm.test('Has a count for every status and a total', () => { const b = pm.response.json(); pm.expect(b.byStatus).to.have.all.keys('open', 'in_progress', 'resolved', 'closed'); pm.expect(b.byStatus.resolved).to.equal(1); pm.expect(b.total).to.equal(Object.values(b.byStatus).reduce((a, c) => a + c, 0)); });`],
});
req('GET /stats - customer sees only own numbers', 'GET', '/stats', { auth: 'customerToken', tests: [status(200), `pm.test('Customer total is 1', () => pm.expect(pm.response.json().total).to.equal(1));`] });

// ---------------------------------------------------------------- 5. tenant isolation
folder('5. Tenant isolation');
req('POST /auth/register - company B + admin', 'POST', '/auth/register', {
  body: { companyName: 'Other Co {{runId}}', name: 'Admin B', email: 'adminb-{{runId}}@pm.test', password: 'Password123!' },
  tests: [status(201), `${save('adminBToken', 'pm.response.json().accessToken')}`],
});
req('GET /tickets/:id of company A as admin of company B (404)', 'GET', '/tickets/{{ticketId}}', { auth: 'adminBToken', tests: [status(404), errorFormat('NOT_FOUND')] });
req('PATCH /tickets/:id of company A as admin of company B (404)', 'PATCH', '/tickets/{{ticketId}}', { auth: 'adminBToken', body: { status: 'closed' }, tests: [status(404), errorFormat('NOT_FOUND')] });
req('GET /tickets as admin of company B - no data of A', 'GET', '/tickets', { auth: 'adminBToken', tests: [status(200), `pm.test('Company B has no tickets', () => pm.expect(pm.response.json().meta.total).to.equal(0));`] });
req('GET /users as admin of company B - only its own user', 'GET', '/users', { auth: 'adminBToken', tests: [status(200), `pm.test('Only 1 user', () => pm.expect(pm.response.json().meta.total).to.equal(1));`] });
req('PATCH /users/:id/role of company A as admin of company B (404)', 'PATCH', '/users/{{customerId}}/role', { auth: 'adminBToken', body: { role: 'admin' }, tests: [status(404), errorFormat('NOT_FOUND')] });

// ---------------------------------------------------------------- 6. errors + logout
folder('6. Errors and logout');
req('GET /tickets without a token (401)', 'GET', '/tickets', { tests: [status(401), errorFormat('UNAUTHORIZED')] });
req('GET /tickets/:id - unknown id (404)', 'GET', '/tickets/ffffffffffffffffffffffff', { auth: 'adminToken', tests: [status(404), errorFormat('NOT_FOUND')] });
req('POST /auth/logout (204)', 'POST', '/auth/logout', { body: { refreshToken: '{{adminRefresh}}' }, tests: [status(204)] });
req('POST /auth/refresh after logout (401)', 'POST', '/auth/refresh', { body: { refreshToken: '{{adminRefresh}}' }, tests: [status(401), errorFormat('UNAUTHORIZED')] });

const collection = {
  info: { name: 'DeskFlow A4 - API contract tests', description: 'Assignment 4. Every request has assertions. Run: npx newman run postman/DeskFlow-A4.postman_collection.json -e postman/DeskFlow-local.postman_environment.json', schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json' },
  variable: [{ key: 'runId', value: '' }],
  item: folders,
};
const environment = {
  id: 'deskflow-local', name: 'DeskFlow local', _postman_variable_scope: 'environment',
  values: [{ key: 'baseUrl', value: 'http://localhost:3000/api/v1', enabled: true }],
};
const out = path.join(__dirname, '..', 'postman');
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'DeskFlow-A4.postman_collection.json'), JSON.stringify(collection, null, 2));
fs.writeFileSync(path.join(out, 'DeskFlow-local.postman_environment.json'), JSON.stringify(environment, null, 2));
console.log('Wrote postman/DeskFlow-A4.postman_collection.json and postman/DeskFlow-local.postman_environment.json');
