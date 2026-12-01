import fs from "node:fs";
import {NEWS_SOURCES,fetchNewsSource,enrichNewsImages,type NewsData} from "../lib/news";
import {reconcileNews} from "../lib/newsReconciliation";
async function main(){
 const previous=JSON.parse(fs.readFileSync("data/news-snapshot.json","utf8")) as NewsData;
 const now=new Date().toISOString();const results=await Promise.allSettled(NEWS_SOURCES.map(fetchNewsSource));
 let failures=0;
 const reconciled=reconcileNews({sources:NEWS_SOURCES,results:results.map(result=>result.status==="fulfilled"?{ok:true,items:result.value}:{ok:false}),previous,now});
 for(const feed of reconciled.feeds){if(!feed.ok)failures++;console.log(`${feed.sourceId}: ${feed.status}`);}
 if(failures===NEWS_SOURCES.length)throw Error("All news feeds failed; snapshot preserved");
 const illustrated=await enrichNewsImages(reconciled.items.map(item=>({...item,image:item.image||previous.items.find(p=>p.href===item.href)?.image})));
 fs.writeFileSync("data/news-snapshot.json",JSON.stringify({...reconciled,items:illustrated},null,2)+"\n");
 console.log(`${illustrated.filter(i=>i.image).length}/${illustrated.length} source preview images`);
 if(failures)process.exitCode=1;
}
main().catch(e=>{console.error(e instanceof Error?e.message:"News update failed");process.exitCode=1;});
