const assert=require('node:assert/strict');
global.makeRedactor=require('./extension/core.js');
const nodes={};
global.document={getElementById:id=>nodes[id]??={value:'',focus(){}}};
require('./extension/panel.js');
nodes.sample.onclick();
assert.equal(nodes.result.value,'Compare [Email_1] with [Email_2].\nPassword="[Secret_1]"');
nodes.clear.onclick();
assert.equal(nodes.result.value,'');
assert(nodes.copy.disabled);
nodes.draft.value='a'.repeat(40001);
nodes.draft.oninput();
assert(nodes.copy.disabled);
console.log('Panel example, clear, size guard passed')
