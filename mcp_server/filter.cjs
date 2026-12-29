const make = require('../extension/core.js');
const raw = require('node:fs').readFileSync(0,'utf8');
const scan = make();
const {text,n,summary} = scan(raw,'one');
if(scan(text,'one').n) process.exit(2);
process.stdout.write(JSON.stringify({text,masked:n,categories:summary}));
