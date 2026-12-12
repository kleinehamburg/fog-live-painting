export const US_SOURCES = [
  { name: 'AP', url: 'https://apnews.com/hub/china' },
  { name: 'The New York Times', url: 'https://rss.nytimes.com/services/xml/rss/nyt/World.xml' },
  { name: 'CNN', url: 'https://edition.cnn.com/world/china' },
  { name: 'NPR', url: 'https://feeds.npr.org/1004/rss.xml' },
  { name: 'PBS NewsHour', url: 'https://www.pbs.org/newshour/feeds/rss/world' }
];
const clean = (value='') => value.replace(/<!\[CDATA\[|\]\]>/g,'').replace(/<[^>]+>/g,' ').replace(/&amp;/g,'&').replace(/&#39;|&apos;/g,"'").replace(/&quot;/g,'"').replace(/\s+/g,' ').trim();
function parse(html, baseUrl, sourceName) {
  const out=[]; const seen=new Set();
  for (const m of html.matchAll(/<(item|entry)\b[\s\S]*?<\/\1>/gi)) {
    const block=m[0]; const title=clean(block.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]);
    const link=clean(block.match(/<link[^>]*>([\s\S]*?)<\/link>/i)?.[1] || block.match(/<link[^>]*href=["']([^"']+)/i)?.[1]);
    const summary=clean(block.match(/<(description|summary|content)[^>]*>([\s\S]*?)<\/\1>/i)?.[2] || '');
    const date=clean(block.match(/<(pubDate|published|updated)[^>]*>([\s\S]*?)<\/\1>/i)?.[2] || '');
    if(title.length<8||!link) continue; const key=title.toLowerCase(); if(seen.has(key)) continue; seen.add(key);
    let url; try{url=new URL(link,baseUrl).href;}catch{continue}
    out.push({title,summary,url,sourceName,sourceUrl:baseUrl,publishedAt:Number.isNaN(Date.parse(date))?null:new Date(date).toISOString(),position:out.length});
  }
  if(!out.length) for(const m of html.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)){
    const title=clean(m[2]); if(title.length<8||!/(china|beijing|shanghai|shenzhen)/i.test(title)) continue;
    let url; try{url=new URL(m[1],baseUrl).href;}catch{continue}; if(!/^https?:/.test(url))continue;
    const key=title.toLowerCase(); if(seen.has(key))continue; seen.add(key);
    out.push({title,summary:'',url,sourceName,sourceUrl:baseUrl,publishedAt:null,position:out.length});
    if(out.length>=16)break;
  }
  return out;
}
export async function collectUsNews({sources=US_SOURCES,fetchImpl=fetch,timeoutMs=8000}={}) {
  const settled=await Promise.allSettled(sources.map(async(source)=>{const response=await fetchImpl(source.url,{signal:AbortSignal.timeout(timeoutMs),headers:{'user-agent':'Mozilla/5.0 MirrorCity/2.0'}}); if(!response.ok)throw new Error(`HTTP_${response.status}`); const text=await response.text(); if(text.length>2500000)throw new Error('TOO_LARGE'); return parse(text,source.url,source.name);}));
  const articles=[]; const errors=[]; const seen=new Set();
  settled.forEach((result,i)=>{if(result.status==='rejected'){errors.push({sourceName:sources[i].name,code:'SOURCE_FAILED',message:String(result.reason?.message||'failed').slice(0,120)});return;} for(const a of result.value){const key=a.title.toLowerCase(); if(seen.has(key))continue; seen.add(key); articles.push({...a,position:articles.length});}});
  return {articles,errors};
}
