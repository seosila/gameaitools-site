const prices = {basic:0,premium:29,'featured-7':19,'featured-30':49,'featured-90':119,'guest-post':39,'sponsored-article':69,launch:119};
const enc = new TextEncoder();
const hash = async s => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(s))), x=>x.toString(16).padStart(2,'0')).join('');
const json = (data,status=200) => Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Robots-Tag':'noindex'}});
export async function handleForms(request,env) {
  const url=new URL(request.url), match=url.pathname.match(/^\/api\/forms\/(en)\/(submit|contact)$/);
  if(!match)return json({ok:false},404);
  if(request.method!=='POST')return json({ok:false},405);
  const origin=request.headers.get('Origin');
  if(origin && origin!==url.origin)return json({ok:false},403);
  if(!env.FORMS_DB || !env.FORM_RATE_SECRET)return json({ok:false},503);
  const [,language,kind]=match, db=env.FORMS_DB;
  try {
    const type=request.headers.get('Content-Type')||'';
    if(!/^(multipart\/form-data|application\/x-www-form-urlencoded)(;|$)/i.test(type))return json({ok:false},415);
    if(Number(request.headers.get('Content-Length')||0)>32768)return json({ok:false},413);
    const reader=request.body?.getReader(); if(!reader)return json({ok:false},400);
    const parts=[];let size=0;
    for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>32768){await reader.cancel();return json({ok:false},413);}parts.push(value);}
    const f=await new Response(new Blob(parts),{headers:{'Content-Type':type}}).formData();
    const get=(key,max,required=false)=>{const vals=f.getAll(key);const v=vals[0]??'';if(vals.length>1||typeof v!=='string'||v.length>max||(required&&!v.trim()))throw new Error('validation');return v.trim();};
    const email=get('email',254,true), name=get('name',100,true);
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw new Error('validation');
    const web=(key,required=false)=>{const v=get(key,500,required);if(v){const u=new URL(v);if(!['https:','http:'].includes(u.protocol)||u.username||u.password)throw new Error('validation');}return v;};
    const fields={topic:kind==='submit'?'Tool submission / advertising order':'Contact inquiry',language};
    let product={}, reference=null, websiteKey=null;
    if(kind==='submit'){
      const pkg=get('package',32,true);if(!Object.hasOwn(prices,pkg))throw new Error('validation');
      const price=prices[pkg], paid=price!==null&&price>0;
      if(get('submission_acknowledgement',9,true)!=='Confirmed'||(paid&&get('business_purchase',9,true)!=='Confirmed'))throw new Error('validation');
      reference=get('order_reference',100);if(reference&&!/^GAT-[A-Z0-9-]+$/i.test(reference))throw new Error('validation');
      reference=reference||'GAT-'+crypto.randomUUID().toUpperCase();
      product={tool_name:get('tool_name',120,true),website:web('tool_url',true),category:get('category',150,true),pricing_model:get('pricing_model',100,true),message:get('message',5000,true),media_links:get('media_links',1500)};
      if(product.message.length<20)throw new Error('validation');
      websiteKey=new URL(product.website).hostname.toLowerCase().replace(/^www\./,'');
      Object.assign(fields,{package:pkg,order_reference:reference,amount_eur:String(price),payment_status:paid?'awaiting_payment':'not_required',campaign_notes:get('campaign_notes',2000),submission_acknowledgement:'Confirmed',business_purchase:paid?'Confirmed':''});
    }else { const topic=get('topic',150,true),message=get('message',5000,true);if(!['Correction','General feedback','Partnership enquiry','Other'].includes(topic)||message.length<10)throw new Error('validation');Object.assign(fields,{subject:topic,message}); }
    const acknowledgment=kind==='submit'?'Confirmed':'notice_shown';
    const honeypot=get('_gotcha',1000), now=new Date().toISOString(), bucket=now.slice(0,13);
    const rateKey=await hash(env.FORM_RATE_SECRET+'|'+bucket+'|'+(request.headers.get('CF-Connecting-IP')||'local'));
    const rate=await db.prepare('INSERT INTO form_rate (bucket, hits, expires_at) VALUES (?,1,?) ON CONFLICT(bucket) DO UPDATE SET hits=hits+1 RETURNING hits').bind(rateKey,Date.now()+7200000).first();
    if(rate.hits>60)return json({ok:false},429);
    await db.prepare('DELETE FROM form_rate WHERE expires_at < ?').bind(Date.now()).run();
    const fingerprint=await hash(JSON.stringify([kind,email.toLowerCase(),product,fields.package||'',fields.subject||'',fields.message||'',fields.page||'',fields.campaign_notes||'',fields.relationship||'']));
    const previous=reference?await db.prepare('SELECT id, fingerprint FROM submissions WHERE order_reference = ?').bind(reference).first():null;
    if(previous)return previous.fingerprint===fingerprint?json({ok:true,id:previous.id}):json({ok:false},409);
    const duplicate=await db.prepare('SELECT id FROM submissions WHERE fingerprint=? OR (website_key=? AND kind=?) LIMIT 1').bind(fingerprint,websiteKey,kind).first();
    const id=crypto.randomUUID(), review=honeypot?'suspected':duplicate?'duplicate':'new';
    await db.batch([
      db.prepare('INSERT INTO submissions (id,created_at,language,kind,order_reference,website_key,fingerprint,review_status,duplicate_of,product_json,details_json,email_status) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)').bind(id,now,language,kind,reference,websiteKey,fingerprint,review,duplicate?.id??null,JSON.stringify(product),JSON.stringify(fields),'pending'),
      db.prepare('INSERT INTO submission_contacts (submission_id,name,email,privacy_acknowledged) VALUES (?,?,?,?)').bind(id,name,email,acknowledgment)
    ]);
    try {
      if(!env.EMAIL||!env.FORM_EMAIL_TO)throw new Error('Email not configured');
      await env.EMAIL.send({to:env.FORM_EMAIL_TO,from:'intake@forms.gameaitools.com',subject:'GameAITools '+kind+' / '+language+' / '+review,text:Object.entries({id,created_at:now,review_status:review,duplicate_of:duplicate?.id||'',name,email,...fields,...product,privacy_acknowledged:acknowledgment}).map(([k,v])=>k+': '+v).join('\n')});
      await db.prepare('UPDATE submissions SET email_status=? WHERE id=?').bind('sent',id).run();
    }catch{await db.prepare('UPDATE submissions SET email_status=? WHERE id=?').bind('failed',id).run();}
    return json({ok:true,id});
  }catch(err){return json({ok:false},err.message==='validation'||err instanceof TypeError?400:503);}
}

export default {fetch:handleForms};
