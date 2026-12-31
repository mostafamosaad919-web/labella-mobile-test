/* LA BELLA - first screen V1: same for every visitor, shown until the store content is ready */
(function(){
if(window.__lbFirst)return;window.__lbFirst=1;
var D=document,st=D.createElement('style');
st.textContent='.p_details_container{opacity:1!important}'+
'#lb-first{position:fixed;top:0;right:0;bottom:0;left:0;z-index:99990;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:28px 22px;box-sizing:border-box;direction:rtl;text-align:center;color:#F7EBD1;font-family:Cairo,Tahoma,Arial,sans-serif;background:#1d0728;background:radial-gradient(120% 70% at 50% 0,#5b1470 0,#2a0b36 52%,#16051d 100%);transition:opacity .25s}'+
'#lb-first.lbf-off{opacity:0;pointer-events:none}'+
'#lb-first .lbf-n{font-family:Georgia,"Times New Roman",serif;font-size:44px;line-height:1.1;letter-spacing:.12em;color:#E3C772;direction:ltr;margin:0 0 0 .12em}'+
'#lb-first .lbf-p{font-size:12px;letter-spacing:.42em;color:#CDB9D6;direction:ltr;margin:8px 0 0 .42em}'+
'#lb-first .lbf-t{font-size:17px;line-height:1.7;margin:26px 0 24px;max-width:300px}'+
'#lb-first .lbf-b{width:100%;max-width:330px;display:grid;grid-template-columns:1fr 1fr;gap:12px}'+
'#lb-first a{display:block;padding:15px 8px;border-radius:14px;font-size:17px;font-weight:700;text-decoration:none;color:#F7EBD1;border:1px solid rgba(227,199,114,.5);background:rgba(255,255,255,.05)}'+
'#lb-first a.lbf-m{grid-column:1/-1;color:#2a0b36;border:0;background:linear-gradient(90deg,#D4AF37,#EBDCA9)}'+
'#lb-first .lbf-l{margin-top:28px;font-size:14px;color:#CDB9D6}'+
'#lb-first .lbf-r{width:130px;height:3px;margin:10px auto 0;border-radius:3px;overflow:hidden;background:rgba(227,199,114,.2)}'+
'#lb-first .lbf-r i{display:block;width:40%;height:100%;border-radius:3px;background:#E3C772;animation:lbf 1.3s ease-in-out infinite alternate}'+
'@keyframes lbf{from{transform:translateX(0)}to{transform:translateX(-150%)}}'+
'@media (prefers-reduced-motion:reduce){#lb-first .lbf-r i{animation:none;width:100%}}';
(D.head||D.documentElement).appendChild(st);
if(location.pathname!=='/'||/lbstage=1|lbpreview/.test(location.search)||!D.body)return;
var b=D.createElement('div');b.id='lb-first';
b.innerHTML='<div class="lbf-n">LA BELLA</div><div class="lbf-p">PERFUME</div><div class="lbf-t">أهلًا بيك في لابيلا، تحب تبدأ بإيه؟</div>'+
'<div class="lbf-b"><a class="lbf-m" href="/collections/bundles">شوف العروض</a><a href="/collections/Men-perfumes">عطور رجالي</a><a href="/collections/Women-perfumes">عطور حريمي</a></div>'+
'<div class="lbf-l">المتجر بيجهز<div class="lbf-r"><i></i></div></div>';
D.body.appendChild(b);
function ready(){var l=D.querySelectorAll('main section, .lb-mob-offers, #lbQuiz');for(var i=0;i<l.length;i++)if(l[i].offsetHeight>40)return true;return false}
var t=setInterval(function(){if(location.pathname!=='/'||ready()){clearInterval(t);b.className='lbf-off';setTimeout(function(){b.remove()},300)}},150);
})();
