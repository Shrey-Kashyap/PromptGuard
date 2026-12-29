const assert=require('node:assert/strict'),make=require('./extension/core.js');
const cases=[
 ['Alice emailed Bob. Bob replied to Alice.','[Person_1] emailed [Person_2]. [Person_2] replied to [Person_1].'],
 ['Customer: Mira Shah; Customer ID: SX-729; issue: refund','Customer: [Person_1]; Customer ID: [ID_1]; issue: refund'],
 ['Patient: Ravi Das; DOB: 2000-01-02; MRN: X-22','Patient: [Person_1]; DOB: [DOB_1]; MRN: [ID_1]'],
 ['Address: 42 Fiction Lane, Testville; tracking number: ZX-21','Address: [Address_1]; tracking number: [ID_1]'],
 ['Coordinates: 12.3456, -67.8910','Coordinates: [Location_1]'],
 ['IP=192.0.2.1 status=503','IP=[IP_1] status=503'],
 ['{"password":"example only","userEmail":"test@example.com"}','{"password":"[Secret_1]","userEmail":"[Email_1]"}'],
 ['Bearer fake-demo','Bearer [Secret_1]'],
 ['PAN ABCDE1234Z','PAN [PAN_1]'],
 ['2345 1111 2222','[ID_1]'],
 ['4111 1111 1111 1111','[Card_1]'],
 ['[Email_1] test@example.com','[Email_1] [Email_2]'],
 ['Date: 2026-12-29; HTTP 401; userEmail=null','Date: 2026-12-29; HTTP 401; userEmail=null'],
 ['-----BEGIN PRIVATE KEY-----\nsynthetic\n-----END PRIVATE KEY-----','[Secret_1]'],
 ['Alice emailed alice@example.com twice','[Person_1] emailed [Email_1] twice']
];
for(const [raw,want] of cases){
 const scan=make();
 assert.equal(scan(raw,'a').text,want);
 assert.equal(scan(want,'a').text,want);
}
console.log(cases.length,'exact outputs and rescans passed')
const scan=make(),source='Alice emailed Bob. Bob replied to Alice. token=example';
const first=scan(source,'chat');
const except=scan(source,'chat',first.people[0]);
assert.equal(except.text,'Alice emailed [Person_2]. [Person_2] replied to [Person_1]. token=[Secret_2]');
assert.equal(scan(except.text,'chat',except.kept).n,0);
assert(!scan(source,'chat').text.includes('Alice'));
for(const raw of ['Customer Support','Install Blue River','Upgrade Green Valley','Write about Jane Austen','const userName = getName()'])assert.equal(scan(raw,'x').text,raw);
assert.equal(scan('Contact Mira Rao','y').text,'Contact [Person_1]');
for(const raw of ['password=Alice','Alice@example.com','Bearer Alice']){
 assert.equal(scan(raw,'x',{start:0,end:raw.length}).n,1)
}
console.log('Name exception, reset, hard matches, context model and true negatives passed')
