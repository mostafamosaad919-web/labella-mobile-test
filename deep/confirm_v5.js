/* LA BELLA - confirm order V5: review popup + clear missing-data messages + no WhatsApp bubble on checkout */
(function(){
if(window.__lbConfirmInit2)return;window.__lbConfirmInit2=true;window.__lbConfirmInit=true;
var css='.lbc-bg{position:fixed;top:0;right:0;bottom:0;left:0;background:rgba(10,4,16,.72);z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:16px;direction:rtl;font-family:inherit}'+
'.lbc-box{background:linear-gradient(160deg,#2a0b36,#14061b);color:#F7EBD1;border:1px solid rgba(212,175,55,.45);border-radius:18px;max-width:420px;width:100%;max-height:90vh;overflow:auto;padding:22px 20px;box-shadow:0 20px 60px rgba(0,0,0,.5)}'+
'.lbc-t{font-size:19px;font-weight:700;margin:0 0 4px;color:#D4AF37;text-align:center}'+
'.lbc-s{font-size:13px;opacity:.75;text-align:center;margin:0 0 14px}'+
'.lbc-r{display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid rgba(247,235,209,.12);font-size:14px}'+
'.lbc-r span:first-child{opacity:.7;white-space:nowrap}.lbc-r span:last-child{font-weight:600;text-align:left;word-break:break-word}'+
'.lbc-tot{font-size:17px;color:#D4AF37;border-bottom:0;padding-top:12px}'+
'.lbc-b{display:flex;flex-direction:column;gap:10px;margin-top:18px}'+
'.lbc-ok,.lbc-ed{border-radius:999px;padding:13px;font-size:16px;font-weight:700;cursor:pointer;font-family:inherit}'+
'.lbc-ok{background:linear-gradient(90deg,#D4AF37,#E8D9A8);color:#2a0b36;border:0}'+
'.lbc-ed{background:transparent;color:#F7EBD1;border:1px solid rgba(247,235,209,.4)}'+
'.lbc-msg,form p.text-red-600{display:block;margin:6px 0 2px!important;padding:8px 12px!important;border-radius:10px;background:#C62828!important;color:#fff!important;font-size:14px!important;font-weight:700!important;line-height:1.5!important;text-align:right;direction:rtl}'+
'.lbc-bad p.text-red-600,.lbc-bad .lbp-err{display:none!important}'+
'.lbc-bad input,.lbc-bad select{border:2px solid #E53935!important;box-shadow:0 0 0 3px rgba(229,57,53,.35)!important}'+
'.lbc-top{position:fixed;top:0;left:0;right:0;z-index:2147482000;background:#C62828;color:#fff;direction:rtl;text-align:center;padding:12px 14px;font-family:inherit;box-shadow:0 6px 24px rgba(0,0,0,.35)}'+
'.lbc-top b{display:block;font-size:16px;line-height:1.5}'+
'.lbc-chips{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-top:8px}'+
'.lbc-chips button{background:#fff;color:#A31515;border:0;border-radius:999px;padding:8px 14px;font-size:14px;font-weight:700;font-family:inherit;cursor:pointer}'+
'html.lb-on-checkout .labella-whatsapp{display:none!important}';
var st=document.createElement('style');st.textContent=css;(document.head||document.documentElement).appendChild(st);

/* WhatsApp bubble: hidden for everyone on the checkout page only */
function pageClass(){
var on=location.pathname.replace(/\/+$/,'')==='/checkout',h=document.documentElement;
if(h.classList.contains('lb-on-checkout')!==on)h.classList.toggle('lb-on-checkout',on);
if(!on&&topBar)clearAll();
}

function fld(f,n){return f.querySelector('[name="'+n+'"]')}
function val(f,n){var e=fld(f,n);return e?(e.value||'').trim():''}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function digits(s){return String(s).replace(/[\u0660-\u0669]/g,function(c){return c.charCodeAt(0)-0x660}).replace(/[\u06F0-\u06F9]/g,function(c){return c.charCodeAt(0)-0x6F0}).replace(/\D/g,'')}
function phoneErr(v){
var d=digits(v);
if(/^(20|0020)/.test(d))return 'اكتب الرقم من غير كود مصر (20)، ويبدأ بـ 01';
if(d.length>=11&&!/^01[0125][0-9]{8}$/.test(d))return 'الرقم لازم يكون 11 رقم ويبدأ بـ 010 أو 011 أو 012 أو 015';
if(d.length<11)return 'الرقم ناقص: مكتوب '+d.length+' رقم والمفروض 11 رقم';
return '';
}
var LABEL={full_name:'الاسم',phone:'رقم الموبايل',phone_alt:'رقم الواتساب / البديل',government:'المحافظة',address:'العنوان بالتفصيل'};
var ORDER=['full_name','phone','phone_alt','government','address'];
function check(f,n){
var e=fld(f,n);if(!e)return '';
var v=(e.value||'').trim();
if(n==='full_name')return !v?'اكتب اسمك بالكامل':(v.length<3?'الاسم قصير، اكتب اسمك بالكامل':'');
if(n==='phone')return !v?'اكتب رقم موبايلك (11 رقم)':phoneErr(v);
if(n==='phone_alt')return v?phoneErr(v):'';
if(n==='government')return !v?'اختار محافظتك من القايمة':'';
if(n==='address')return !v?'اكتب عنوانك بالتفصيل (المنطقة، الشارع، رقم العمارة)':(v.length<3?'العنوان قصير، اكتبه بالتفصيل':'');
return '';
}
function wrapOf(e){var r=e.closest('.relative')||e.parentElement;var p=r.parentElement;return p&&p.querySelectorAll('input,select,textarea').length===1?p:r}
function mark(f,n,msg){
var e=fld(f,n);if(!e)return;
var w=wrapOf(e),m=w.querySelector('.lbc-msg');
if(!msg){if(m)m.remove();w.classList.remove('lbc-bad');return}
if(!m){m=document.createElement('div');m.className='lbc-msg';m.setAttribute('role','alert');w.appendChild(m)}
if(m.textContent!=='⚠ '+msg)m.textContent='⚠ '+msg;
w.classList.add('lbc-bad');
}
var topBar=null,active=null;
function clearAll(){if(topBar){topBar.remove();topBar=null}if(active)ORDER.forEach(function(n){mark(active,n,'')});active=null}
function goTo(f,n){var e=fld(f,n);if(!e)return;e.scrollIntoView({block:'center'});try{e.focus({preventScroll:true})}catch(x){}}
function bar(f,bad){
if(!topBar){topBar=document.createElement('div');topBar.className='lbc-top';topBar.setAttribute('role','alert');document.body.appendChild(topBar)}
topBar.innerHTML='<b>'+(bad.length===1?'طلبك لسه ماتبعتش، فاضل حاجة واحدة:':'طلبك لسه ماتبعتش، فاضل '+(bad.length===2?'حاجتين':bad.length+' حاجات')+':')+'</b><div class="lbc-chips">'+bad.map(function(n){return '<button type="button" data-n="'+n+'">'+esc(LABEL[n])+'</button>'}).join('')+'</div>';
[].forEach.call(topBar.querySelectorAll('button'),function(b){b.onclick=function(){goTo(f,b.getAttribute('data-n'))}});
}
function setV(e,v){Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,v);e.dispatchEvent(new Event('input',{bubbles:true}))}
/* a pasted or auto-filled +20 / 0020 / 20 number is longer than 11 digits and the store drops it: turn it into 01.. before the store reads it */
window.addEventListener('input',function(e){var t=e.target;if(!t||(t.name!=='phone'&&t.name!=='phone_alt'))return;var d=digits(t.value),n=d.replace(/^(0020|20)(?=1[0125][0-9]{8}$)/,'0');if(n!==d)Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(t,n)},true);
window.addEventListener('beforeinput',function(e){var t=e.target;if(!t||(t.name!=='phone'&&t.name!=='phone_alt')||!e.data)return;var v=t.value,a=t.selectionStart,b=t.selectionEnd;if(a==null){a=b=v.length}var d=digits(v.slice(0,a)+e.data+v.slice(b)),n=d.replace(/^(0020|20)(?=1[0125][0-9]{8}$)/,'0');if(n===d)return;e.preventDefault();e.stopImmediatePropagation();setV(t,n)},true);
function fixPhones(f){['phone','phone_alt'].forEach(function(n){var e=fld(f,n);if(!e||!e.value)return;var d=digits(e.value).replace(/^(0020|20)?(?=1[0125][0-9]{8}$)/,'0');/* +20 10.. or 10.. -> 010.. */if(d!==e.value&&d.length===11)setV(e,d)})}
function validate(f){return ORDER.filter(function(n){return check(f,n)})}
function showBad(f,bad){active=f;ORDER.forEach(function(n){mark(f,n,check(f,n))});bar(f,bad);goTo(f,bad[0])}
function onEdit(e){
if(!active||!e.target||!e.target.name||!active.contains(e.target))return;
var bad=validate(active);
if(!bad.length){clearAll();return}
mark(active,e.target.name,check(active,e.target.name));bar(active,bad);
}
document.addEventListener('input',onEdit,true);document.addEventListener('change',onEdit,true);

function govText(f){var s=fld(f,'government');if(s&&s.tagName==='SELECT')return s.value&&s.selectedIndex>-1?s.options[s.selectedIndex].text.trim():'';if(s)return (s.value||'').trim();var g=f.querySelector('[class*="single-value"],[class*="singleValue"]');return g?g.textContent.trim():''}
function rowsOfDl(f){var out=[];var c=[f.querySelector('dl')].concat([].slice.call(document.querySelectorAll('dl')));var dl=null;for(var i=0;i<c.length;i++){if(c[i]&&c[i].offsetParent&&c[i].querySelector('dt')){dl=c[i];break}}if(!dl)return out;[].forEach.call(dl.querySelectorAll('dt'),function(dt){var dd=dt.nextElementSibling;if(dd&&dd.tagName==='DD'&&dd.offsetParent){out.push([dt.innerText.trim(),dd.innerText.replace(/\s+/g,' ').trim()])}});return out}
function product(){
if(/\/products\//.test(location.pathname)){var h=document.querySelector('h1');var name=h?h.innerText.trim():'';
var v=[];[].forEach.call(document.querySelectorAll('input[type=radio]:checked, [role=radio][aria-checked=true], [role=radio][data-state=checked]'),function(r){var t=(r.getAttribute('aria-label')||r.value||r.innerText||'').trim();if(t&&t!=='on'&&v.indexOf(t)<0)v.push(t)});
return name+(v.length?' — '+v.join('، '):'')}
return '';
}
/* after sending: if the store itself refuses a field, say which one */
function afterSend(form){
[500,1500].forEach(function(t){setTimeout(function(){
if(!document.body.contains(form)||active)return;
var bad=ORDER.filter(function(n){var e=fld(form,n);return e&&(/border-red-500/.test(e.className)||wrapOf(e).querySelector('p.text-red-600'))});
if(bad.length){active=null;bar(form,bad);goTo(form,bad[0]);active=form}
},t)});
}
function show(btn,form){
var rows=[['الاسم',val(form,'full_name')],['رقم الهاتف',val(form,'phone')],['رقم بديل / واتساب',val(form,'phone_alt')],['المحافظة',govText(form)],['العنوان',val(form,'address')],['ملاحظات',val(form,'note')]].filter(function(r){return r[1]});
var p=product();if(p)rows.unshift(['المنتج',p]);
if(!p){var items=[];[].forEach.call(document.querySelectorAll('.checkout_cart_item'),function(li){if(!li.offsetParent)return;var n=li.querySelector('p.font-medium'),vr=li.querySelector('p.text-xs'),qt=li.querySelector('p.text-center');var t=(n?n.textContent.trim():'')+(vr&&vr.textContent.trim()?' — '+vr.textContent.trim():'')+(qt&&qt.textContent.trim()?' × '+qt.textContent.trim():'');if(t.trim())items.push(['المنتج',t])});rows=items.concat(rows)}
var q=form.querySelector('input[type=number]');if(q&&q.value)rows.splice(p?1:0,0,['الكمية',q.value]);
var money=rowsOfDl(form);
var h='<div class="lbc-box" role="dialog" aria-modal="true"><p class="lbc-t">راجع طلبك قبل التأكيد</p><p class="lbc-s">اتأكد إن بياناتك صحيحة عشان الطلب يوصلك من غير تأخير</p>';
rows.forEach(function(r){h+='<div class="lbc-r"><span>'+esc(r[0])+'</span><span>'+esc(r[1])+'</span></div>'});
money.forEach(function(r,i){h+='<div class="lbc-r'+(i===money.length-1?' lbc-tot':'')+'"><span>'+esc(r[0])+'</span><span>'+esc(r[1])+'</span></div>'});
h+='<div class="lbc-b"><button type="button" class="lbc-ok">تأكيد الطلب ✓</button><button type="button" class="lbc-ed">تعديل البيانات</button></div></div>';
var bg=document.createElement('div');bg.className='lbc-bg';bg.innerHTML=h;document.body.appendChild(bg);
var prevOverflow=document.body.style.overflow;document.body.style.overflow='hidden';
function close(){bg.remove();document.body.style.overflow=prevOverflow;document.removeEventListener('keydown',k)}
function k(e){if(e.key==='Escape')close()}
document.addEventListener('keydown',k);
var born=Date.now();/* a double tap must not close the window or confirm it unseen */
bg.addEventListener('click',function(e){if(Date.now()-born<700){e.preventDefault();e.stopImmediatePropagation();return}if(e.target===bg)close()},true);
bg.querySelector('.lbc-ed').onclick=close;
bg.querySelector('.lbc-ok').onclick=function(){close();if(window.__lbDryRun){window.__lbDryRunResult='WOULD_SUBMIT';return}window.__lbConfirmed2=true;try{btn.click()}finally{setTimeout(function(){window.__lbConfirmed2=false},0)}afterSend(form)};
bg.querySelector('.lbc-ok').focus();
}
function formOf(e){
if(window.__lbConfirmed2)return null;
var btn=e.target.closest&&e.target.closest('button,input[type=submit]');if(!btn||btn.type!=='submit')return null;
var form=btn.form||btn.closest('form');
if(!form&&/للشراء|الطلب/.test(btn.innerText||'')){var ph=document.querySelector('form [name=phone]');form=ph&&ph.form}
if(!form)return null;
var seen=form.querySelector('[name=phone]')||form.querySelector('[name=full_name]');
if(!seen||!seen.offsetHeight)return null; /* hidden form on product pages: leave the buy button alone */
if(!/للشراء|الطلب/.test(btn.innerText||btn.value||''))return null;
return {btn:btn,form:form};
}
/* 1) missing data first: runs before the older phone / tester / minimum-order checks */
(window.__lbtChecks=window.__lbtChecks||[]).unshift(function(e){
var x=formOf(e);if(!x)return;
fixPhones(x.form);var bad=validate(x.form);
if(bad.length){e.preventDefault();e.stopImmediatePropagation();showBad(x.form,bad)}
});
/* 2) then the review popup */
document.addEventListener('click',function(e){
var x=formOf(e);if(!x)return;var form=x.form,btn=x.btn;
e.preventDefault();e.stopImmediatePropagation();
var bad=validate(form);
if(bad.length){showBad(form,bad);return}
clearAll();show(btn,form);
},true);
pageClass();setInterval(pageClass,400);
})();
