const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const crypto = require('node:crypto');
const code = fs.readFileSync('assets/js/submission-checkout-v2.js', 'utf8');
const plans = {'basic':0,'premium':29,'featured-7':19,'featured-30':49,'featured-90':119,'guest-post':39,'sponsored-article':69,'launch':119};
function fake(plan, responseOk, valid=true) {
  function elem() {return {hidden:true,disabled:false,dataset:{},textContent:'',value:'',addEventListener(e,fn){this[e]=fn},querySelector(){return this.child},replaceChildren(){},append(){},setAttribute(){},focus(){}}}
  const els = Object.fromEntries(['tool-submission-form','package','contact-status','order-summary','checkout-panel','checkout-link','business-consent','checkout-details','checkout-reference'].map(x=>[x,elem()]));
  const form=els['tool-submission-form'], select=els.package, button=elem(), businessField=elem();
  const values=Object.fromEntries(['_gotcha','order_reference','amount_eur','payment_status'].map(x=>[x,{value:''}]));
  form.hidden=false; form.elements=values; form.child=button; form.action='https://gameaitools.com/api/forms/en/submit'; form.reportValidity=()=>valid; form.reset=()=>{select.value='basic'; for(const v of Object.values(values)) v.value=''};
  els['business-consent'].child=businessField; select.value='basic'; Object.defineProperty(select,'selectedOptions',{get(){return [{textContent:select.value}]}});
  let sent=[];
  const ctx={document:{getElementById:x=>els[x],createElement:elem},location:{search:'?plan='+plan},URLSearchParams,crypto,FormData:class{constructor(f){this.data=Object.fromEntries(Object.entries(f.elements).map(([k,v])=>[k,v.value]));this.data.package=select.value;}},fetch:async(url,opt)=>{sent.push({url,...opt.body.data});return {ok:responseOk}}};
  vm.runInNewContext(code,ctx);
  return {els,form,select,button,businessField,sent};
}
(async()=>{
  for(const [plan,amount] of Object.entries(plans)){
    const {els,form,select,businessField,sent}=fake(plan,true);
    assert.equal(select.value,plan); assert.equal(businessField.required,amount>0);
    await form.submit({preventDefault(){}});
    assert.equal(sent.length,1); assert.equal(sent[0].amount_eur,String(amount)); assert.equal(sent[0].package,plan);
    assert.match(sent[0].order_reference,/^GAT-[0-9A-F-]{36}$/);
    if(amount){assert.equal(form.hidden,true);assert.equal(els['checkout-panel'].hidden,false);assert.match(els['checkout-link'].href,/^https:\/\/checkout\.revolut\.com\/pay\/[0-9a-f-]{36}$/);assert.match(els['checkout-link'].textContent,new RegExp('€'+amount+' '));}
    else {assert.equal(els['checkout-panel'].hidden,true);assert.equal(els['contact-status'].dataset.state,'success');}
  }
  const fail=fake('premium',false);await fail.form.submit({preventDefault(){}});assert.equal(fail.els['checkout-panel'].hidden,true);assert.equal(fail.els['contact-status'].dataset.state,'error');
  const invalid=fake('premium',true,false);await invalid.form.submit({preventDefault(){}});assert.equal(invalid.sent.length,0);
  const unknown=fake('__proto__',true);assert.equal(unknown.select.value,'basic');
  console.log('Passed: 8 plans, references, free flow, failed submission, invalid fields, unknown plan.');
})().catch(e=>{console.error(e);process.exit(1)});
