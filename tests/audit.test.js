const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {EventEmitter} = require('node:events');
const {canTransitionApplyStatus} = require('../utils/ApplyStatus');
const {hasValidSignature} = require('../utils/FileSignature');
const {validateEnv} = require('../utils/Env');
const HttpError = require('../utils/HttpError');
const root = path.join(__dirname,'..');
function loadMock(file, mocks) { const m={exports:{}}; vm.runInThisContext('(function(require,module,exports){'+fs.readFileSync(path.join(root,file),'utf8')+'\n})',{filename:file})(name=>{if(Object.hasOwn(mocks,name))return mocks[name];throw Error('Unexpected import '+name)},m,m.exports); return m.exports; }
const allowed = {pending:['reviewed','approved','rejected'],reviewed:['approved','rejected'],approved:[],rejected:[]};
for (const from of Object.keys(allowed)) for (const to of Object.keys(allowed)) test(`status ${from} -> ${to}`,()=>assert.equal(canTransitionApplyStatus(from,to),allowed[from].includes(to)));
test('unknown status denied',()=>assert.equal(canTransitionApplyStatus('unknown','approved'),false));
for(const [mime,hex] of [['image/jpeg','ffd8ff'],['image/png','89504e470d0a1a0a'],['image/webp','524946460000000057454250'],['application/pdf','25504446'],['application/vnd.ms-excel','d0cf11e0a1b11ae1'],['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','504b0304']]) {
 test(`file signature ${mime}`,()=>assert.equal(hasValidSignature({mimetype:mime,buffer:Buffer.from(hex,'hex')}),true));
 test(`invalid signature ${mime}`,()=>assert.equal(hasValidSignature({mimetype:mime,buffer:Buffer.from('bad')}),false));
}
test('unsupported MIME denied',()=>assert.equal(hasValidSignature({mimetype:'text/plain',buffer:Buffer.from('x')}),false));
test('missing buffer denied',()=>assert.equal(hasValidSignature({mimetype:'image/png'}),false));
const env={JWT_SECRET:'test-a',JWT_REFRESH_SECRET:'test-b',DB_USERNAME:'test',DB_PASSWORD:'test',DB_NAME:'test'};
test('valid test environment',()=>assert.doesNotThrow(()=>validateEnv(env)));
test('missing required environment',()=>assert.throws(()=>validateEnv({}),/Missing required/));
test('production equal secrets rejected',()=>assert.throws(()=>validateEnv({...env,NODE_ENV:'production',JWT_REFRESH_SECRET:'test-a'}),/must be different/));
for(const [name,status] of [['badRequest',400],['unauthorized',401],['forbidden',403],['notFound',404],['conflict',409]])test(`HTTP error ${status}`,()=>assert.equal(HttpError[name]().status,status));
const pagination=loadMock('utils/Pagination.js',{'sequelize':{Op:{or:Symbol.for('or'),iLike:Symbol.for('iLike')}}});
for(const [query,expected] of [[{},{limit:10,offset:0}],[{page:3,limit:5},{limit:5,offset:10}],[{page:-2,limit:-2},{limit:1,offset:0}],[{limit:999},{limit:100,offset:0}]])test('pagination '+JSON.stringify(query),()=>assert.deepEqual(pagination.getPagination(query),expected));
test('pagination metadata',()=>assert.deepEqual(pagination.getPaginationMeta({page:2,limit:10},21),{page:2,limit:10,total:21,total_pages:3}));
const spec=require('../docs/openapi');
const index=fs.readFileSync(path.join(root,'routes/index.js'),'utf8');
const imports=Object.fromEntries([...index.matchAll(/const\s+(\w+)\s*=\s*require\(['"]\.\/(\w+)['"]\)/g)].map(m=>[m[1],m[2]]));
const endpoints=[];
for(const [,prefix,router] of index.matchAll(/router\.use\(['"]([^'"]+)['"]\s*,\s*(\w+)\)/g)){
 const source=fs.readFileSync(path.join(root,'routes',imports[router]+'.js'),'utf8');
 for(const [,method,route] of source.matchAll(/router\.(get|post|put|patch|delete)\s*\(\s*['"]([^'"]+)['"]/g))endpoints.push(method+' '+(prefix+(route==='/'?'':route)).replace(/:(\w+)/g,'{$1}'));
}
const documented=Object.entries(spec.paths).flatMap(([p,ops])=>Object.keys(ops).map(m=>m+' '+p.replace(/\/$/,'')));
test('OpenAPI route inventory matches all mounted routes',()=>{assert.deepEqual([...new Set(endpoints)].sort(),[...new Set(documented)].sort());});
test('OpenAPI internal references resolve',()=>{const missing=[];function walk(obj){if(!obj||typeof obj!=='object')return;for(const [k,v] of Object.entries(obj)){if(k==='$ref'&&v.startsWith('#/')){if(v.slice(2).split('/').reduce((a,b)=>a?.[b],spec)===undefined)missing.push(v);}else walk(v);}}walk(spec);assert.deepEqual(missing,[]);});
function txnFixture(){const calls=[];const transaction={finished:undefined,async commit(){calls.push('commit');this.finished='commit'},async rollback(){calls.push('rollback');this.finished='rollback'},afterCommit(){}}; const middleware=loadMock('middlewares/DBTransactionMiddleware.js',{'../models':{sequelize:{transaction:async()=>transaction}},'../utils/Loggers':{error(){}}}); const req={}; const res=new EventEmitter();res.statusCode=200;res.send=(body)=>{calls.push('send:'+body);return res};return {calls,transaction,middleware,req,res};}
const tick=()=>new Promise(resolve=>setImmediate(resolve));
test('transaction commits before success response (mock)',async()=>{const f=txnFixture();await f.middleware(f.req,f.res,e=>{if(e)throw e});f.res.send('ok');await tick();assert.deepEqual(f.calls,['commit','send:ok']);});
test('transaction rolls back before error response (mock)',async()=>{const f=txnFixture();await f.middleware(f.req,f.res,e=>{if(e)throw e});f.req.onRollback(()=>f.calls.push('cleanup'));f.res.statusCode=400;f.res.send('bad');await tick();assert.deepEqual(f.calls,['rollback','cleanup','send:bad']);});
test('concurrent rollback runs once (mock)',async()=>{const f=txnFixture();await f.middleware(f.req,f.res,e=>{if(e)throw e});await Promise.all([f.middleware.rollbackTransaction(f.req),f.middleware.rollbackTransaction(f.req)]);assert.deepEqual(f.calls,['rollback']);});
console.log('Mounted API operations:',endpoints.length,'Documented operations:',documented.length);
