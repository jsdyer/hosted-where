import test from 'node:test';
import assert from 'node:assert/strict';
import {hostname,normalizeDNS,hints,compareSnapshots,routingHint} from '../web/network-model.mjs';
test('hostname validation excludes URLs, addresses and private names',()=>{
 assert.equal(hostname(' DAL.CA. '),'dal.ca');
 for(const v of ['https://dal.ca','user@dal.ca','127.0.0.1','printer.local','dal.ca/path','dal.ca:443','a..ca','-a.ca','localhost'])assert.throws(()=>hostname(v));
});
test('DNS states distinguish empty, unavailable and NXDOMAIN',()=>{
 assert.deepEqual(normalizeDNS('MX',{Status:0,Answer:[{type:15,data:'0 Mail.Example.ca.'},{type:5,data:'other.ca.'}]}),{status:'ok',answers:['0 mail.example.ca.']});
 assert.equal(normalizeDNS('AAAA',{Status:0}).status,'NODATA');
 assert.equal(normalizeDNS('A',{Status:3}).status,'NXDOMAIN');
 assert.equal(normalizeDNS('A',{Status:2}).status,'unavailable');
});
test('network hints are limited to real suffix boundaries and named roles',()=>{
 assert.match(hints('NS',['foo.ns.cloudflare.com.'])[0],/authoritative DNS/);
 assert.deepEqual(hints('CNAME',['cloudfront.net.evil.ca.']),[]);
 assert.match(hints('CNAME',['d123.cloudfront.net.'])[0],/CDN/);
 assert.match(routingHint('CLOUDFLARENET'),/not established/);
});
test('compare only successfully observed types',()=>{
 const a={records:{A:{status:'ok',answers:['1.2.3.4']},MX:{status:'ok',answers:['0 old.ca.']},NS:{status:'ok',answers:['ns.ca.']}}};
 const b={records:{A:{status:'unavailable',answers:[]},MX:{status:'ok',answers:['0 new.ca.']}}};
 assert.deepEqual(compareSnapshots(a,b),[{type:'MX',added:['0 new.ca.'],removed:['0 old.ca.'],before:'ok',after:'ok'}]);
});
