import assert from "node:assert/strict";
import test from "node:test";
import {NEWS_SOURCES,parseNewsFeed,articlePreviewImage,safeNewsImage,enrichNewsImages} from "../lib/news";
import {reconcileNews} from "../lib/newsReconciliation";
const now=new Date("2026-10-19T12:00:00Z");
const rss=(link:string,date="Sun, 18 Oct 2026 10:00:00 GMT")=>`<rss><channel><item><title><![CDATA[<b>Rugby</b> &amp; clubes]]></title><link>${link}</link><pubDate>${date}</pubDate><description>Never republish full article</description></item></channel></rss>`;
test("RSS keeps headline/date/source, not article content, and removes tracking",()=>{const items=parseNewsFeed(rss("https://uar.com.ar/noticia/?utm_source=feed"),NEWS_SOURCES[0],now);assert.equal(items.length,1);assert.equal(items[0].title,"Rugby & clubes");assert.equal(items[0].href,"https://uar.com.ar/noticia/");assert.equal("description" in items[0],false);});
test("RSS rejects offsite, script, future and invalid feeds",()=>{for(const link of ["javascript:alert(1)","https://uar.com.ar.evil.test/path","http://uar.com.ar/test"]){assert.deepEqual(parseNewsFeed(rss(link),NEWS_SOURCES[0],now),[]);}assert.deepEqual(parseNewsFeed(rss("https://uar.com.ar/test","Mon, 19 Oct 2027 10:00:00 GMT"),NEWS_SOURCES[0],now),[]);assert.throws(()=>parseNewsFeed("<html>not rss</html>",NEWS_SOURCES[0],now));assert.throws(()=>parseNewsFeed('<!DOCTYPE rss [<!ENTITY a "x">]><rss/>',NEWS_SOURCES[0],now));});

test("news preview images accept only publisher image hosts",()=>{assert.equal(articlePreviewImage('<meta property="og:image" content="https://uar.com.ar/photo.jpg">'),"https://uar.com.ar/photo.jpg");assert.equal(safeNewsImage("https://uar.com.ar.evil.test/a.jpg"),undefined);assert.equal(safeNewsImage("http://uar.com.ar/a.jpg"),undefined);});

test("image enrichment never requests an offsite article impersonating a publisher",async()=>{
 const original=globalThis.fetch;let calls=0;
 globalThis.fetch=async()=>{calls++;throw Error('Unexpected request');};
 try{await enrichNewsImages([{id:'forged',title:'Rugby',href:'https://espn.com.evil.test/one',publishedAt:'2026-11-30T10:00:00Z',sourceId:'espn',sourceName:'ESPN',language:'en'}]);assert.equal(calls,0);}
 finally{globalThis.fetch=original;}
});

test("RSS dates must identify a real source calendar day before UTC normalization and reconciliation",()=>{
 const clock="2026-12-01T12:00:00.000Z";
 for(const date of ["2026-11-31T10:00:00.000Z","Tue, 31 Nov 2026 10:00:00 GMT","Tue, 31 Nov 2026 11:00:00 +0100"]){
  const items=parseNewsFeed(rss("https://uar.com.ar/one",date),NEWS_SOURCES[0],new Date(clock));
  const result=reconcileNews({sources:[NEWS_SOURCES[0]],results:[{ok:true,items}],previous:{generatedAt:clock,items:[],feeds:[]},now:clock});
  assert.deepEqual(result.items,[],"an impossible source date must not be converted into a publishable headline");
 }
 for(const source of NEWS_SOURCES) for(const date of ["Mon, 30 Nov 2026 10:00:00 GMT","Mon, 30 Nov 2026 11:00:00 +0100","Mon, 30 Nov 2026 05:00:00 EST","2026-11-30T10:00:00.000Z","2026-11-30T11:00:00+01:00"]){
  const items=parseNewsFeed(rss(`https://${source.hosts[0]}/one`,date),source,new Date(clock));
  assert.equal(items.length,1,`${source.id}: ${date}`);
  assert.equal(items[0].publishedAt,"2026-11-30T10:00:00.000Z");
 }
});
