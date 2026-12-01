import {unstable_cache} from "next/cache";
import snapshot from "@/data/news-snapshot.json";
import {NEWS_SOURCES,fetchNewsSource,safeNewsImage,type NewsData,type NewsItem} from "./news";
import {reconcileNews} from "./newsReconciliation";
export const loadNews=unstable_cache(async():Promise<NewsData>=>{
 const checkedAt=new Date().toISOString();const results=await Promise.allSettled(NEWS_SOURCES.map(fetchNewsSource));
 const reconciled=reconcileNews({sources:NEWS_SOURCES,results:results.map(result=>result.status==="fulfilled"?{ok:true,items:result.value}:{ok:false}),previous:snapshot as NewsData,now:checkedAt});
 return {...reconciled,items:reconciled.items.map(item=>({...item,image:item.image||safeNewsImage((snapshot.items as NewsItem[]).find(p=>p.href===item.href)?.image)}))};
},["rugby-news-v1"],{revalidate:900});
