const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const MONTHS = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const MONTH_OPTIONS = MONTHS.map((name, i) => ({name, value:String(i + 1).padStart(2, '0')}));
const TEMPLATE = {
  id:'consumo-doble', title:'Nota de crédito por consumo duplicado', kind:'NOTA DE CRÉDITO',
  fields:[
    {id:'date',label:'Fecha del memorándum',type:'date',group:'Datos del memorándum'},
    {id:'recipient',label:'Destinatario',placeholder:'Nombre o departamento',default:'Lic. Dulce Torres',group:'Datos del memorándum'},
    {id:'sender',label:'Remitente',placeholder:'Nombre y cargo',default:'Calvin Fernández Almonte',group:'Datos del memorándum'},
    {id:'invoiceId',label:'Número de factura',placeholder:'Número de factura',group:'Datos del cliente'},
    {id:'clientId',label:'ID de cliente',placeholder:'ID del cliente',group:'Datos del cliente'},
    {id:'contractNumber',label:'Número de contrato',placeholder:'Número de contrato',group:'Datos del cliente'},
    {id:'invoicePaid',label:'Estado de pago',type:'checkbox',default:false,group:'Datos del cliente'},
    {id:'correctMonth',label:'Mes correcto',type:'month',group:'Consumo correcto'},
    {id:'correctYear',label:'Año correcto',type:'year',group:'Consumo correcto'},
    {id:'correctKilos',label:'Consumo correcto (kW)',type:'quantity',group:'Consumo correcto'},
    {id:'carriedMonth',label:'Mes acarreado',type:'month',group:'Consumo duplicado'},
    {id:'carriedYear',label:'Año del mes acarreado',type:'year',group:'Consumo duplicado'},
    {id:'incorrectKilos',label:'Consumo del mes acarreado (kW)',type:'quantity',group:'Consumo duplicado'},
    {id:'firstTierPrice',label:'Precio de los primeros 300 kW (RD$/kW)',type:'money',default:'8.26',hint:'Valor inicial: RD$ 8.26',group:'Tarifas'},
    {id:'remainingTierPrice',label:'Precio del consumo sobre 300 kW (RD$/kW)',type:'money',default:'13.84',hint:'Valor inicial: RD$ 13.84',group:'Tarifas'},
    {id:'fixedCharge',label:'Cargo fijo (RD$)',type:'money',default:'128.16',hint:'Valor inicial: RD$ 128.16',group:'Tarifas'},
    {id:'attachments',label:'Soporte anexo',default:'Ver soporte anexo',placeholder:'Detalle del soporte',full:true,group:'Anexos'}
  ]
};
const TWO_MONTH_TEMPLATE={id:'dos-meses-juntos',title:'Nota de crédito por meses juntos',kind:'NOTA DE CRÉDITO · VARIOS MESES',fields:[
  {id:'date',label:'Fecha del memorándum',type:'date',group:'Datos del memorándum'},
  {id:'recipient',label:'Destinatario',placeholder:'Nombre o departamento',default:'Lic. Dulce Torres',group:'Datos del memorándum'},
  {id:'sender',label:'Remitente',placeholder:'Nombre y cargo',default:'Calvin Fernández Almonte',group:'Datos del memorándum'},
  {id:'invoiceId',label:'Número de factura',placeholder:'Número de factura',group:'Datos del cliente'},
  {id:'clientId',label:'ID de cliente',placeholder:'ID del cliente',group:'Datos del cliente'},
  {id:'contractNumber',label:'Número de contrato',placeholder:'Número de contrato',group:'Datos del cliente'},
  {id:'invoiceMonth',label:'Mes de factura',type:'month',group:'Consumos mensuales'},
  {id:'invoiceYear',label:'Año de factura',type:'year',group:'Consumos mensuales'},
  {id:'invoiceKilos',label:'Consumo del mes de factura (kW)',type:'quantity',group:'Mes de factura'},
  {id:'invoicePaid',label:'Estado de pago',type:'checkbox',default:false,group:'Consumos mensuales'},

  {id:'firstTierPrice',label:'Precio de los primeros 300 kW (RD$/kW)',type:'money',default:'8.26',hint:'Valor inicial: RD$ 8.26',group:'Tarifas'},
  {id:'remainingTierPrice',label:'Precio del consumo sobre 300 kW (RD$/kW)',type:'money',default:'13.84',hint:'Valor inicial: RD$ 13.84',group:'Tarifas'},
  {id:'fixedCharge',label:'Cargo fijo mensual (RD$)',type:'money',default:'128.16',hint:'Valor inicial: RD$ 128.16',group:'Tarifas'},
  {id:'attachments',label:'Soporte anexo',default:'Ver soporte anexo',placeholder:'Detalle del soporte',full:true,group:'Anexos'}
]};
const DUPLICATE_INVOICE_TEMPLATE={id:'factura-duplicada',title:'Nota de crédito por factura duplicada',kind:'NOTA DE CRÉDITO · FACTURA DUPLICADA',fields:[
  {id:'date',label:'Fecha del memorándum',type:'date',group:'Datos del memorándum'},
  {id:'recipient',label:'Destinatario',placeholder:'Nombre o departamento',default:'Lic. Dulce Torres',group:'Datos del memorándum'},
  {id:'sender',label:'Remitente',placeholder:'Nombre y cargo',default:'Calvin Fernández Almonte',group:'Datos del memorándum'},
  {id:'clientId',label:'ID de cliente',placeholder:'ID del cliente',group:'Datos del cliente'},
  {id:'contractNumber',label:'Número de contrato',placeholder:'Número de contrato',group:'Datos del cliente'},
  {id:'invoiceId',label:'Número de factura duplicada',placeholder:'Número de factura duplicada',group:'Datos de la factura'},
  {id:'invoiceAmount',label:'Monto de la factura (RD$)',type:'money',group:'Datos de la factura'},
  {id:'invoiceMonth',label:'Mes de factura',type:'month',group:'Datos de la factura'},
  {id:'correctInvoiceId',label:'Número de la factura correcta',placeholder:'Número de la factura correcta',group:'Datos de la factura'},
  {id:'invoicePaid',label:'Estado de pago',type:'checkbox',default:false,group:'Datos de la factura'},
  {id:'attachments',label:'Soporte anexo',default:'Ver Soporte Anexos',placeholder:'Detalle del soporte',full:true,group:'Anexos'}
]};
let activeTemplate=TEMPLATE;
let documents = [];
let lastDocument = null;
let toastTimer;
function esc(value){return String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function moneyCents(value){const n=Number(String(value ?? '').trim().replace(/\s|RD\$|\$/gi,'').replace(/,/g,''));return Number.isFinite(n)&&n>=0?Math.round(n*100):null}
function money(cents){return cents===null||cents===undefined?'—':new Intl.NumberFormat('es-DO',{style:'currency',currency:'DOP',minimumFractionDigits:2,maximumFractionDigits:2}).format(cents/100)}
function qty(value){return new Intl.NumberFormat('es-DO',{maximumFractionDigits:2}).format(value)}
function dateText(value){if(!value)return '—';const [y,m,d]=value.split('-').map(Number);return `${d} de ${MONTHS[m-1]} de ${y}`}
function monthText(value){return MONTH_OPTIONS.find(item=>item.value===value)?.name ?? '—'}
function toast(message){const el=$('#toast');el.textContent=message;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2800)}
function calculate(v){
  if(activeTemplate===TWO_MONTH_TEMPLATE)return calculateTwoMonths(v);
  if(activeTemplate===DUPLICATE_INVOICE_TEMPLATE)return {};
  const good=Math.max(0,Number(v.correctKilos)||0), bad=Math.max(0,Number(v.incorrectKilos)||0);
  const billed=good+bad;
  const p1=moneyCents(v.firstTierPrice),p2=moneyCents(v.remainingTierPrice),fixed=moneyCents(v.fixedCharge);
  const firstGood=Math.min(good,300),restGood=Math.max(good-300,0),firstBad=Math.min(billed,300),restBad=Math.max(billed-300,0);
  if([p1,p2,fixed].some(x=>x===null))return {firstGood,restGood,firstBad,restBad,billed,goodTotal:null,badTotal:null,credit:null};
  const total=(first,rest)=>Math.round(first*p1+rest*p2+fixed);
  const goodTotal=total(firstGood,restGood),badTotal=total(firstBad,restBad);
  return {firstGood,restGood,firstBad,restBad,billed,goodTotal,badTotal,credit:badTotal-goodTotal};
}
function calculateTwoMonths(v){
  const invoice=Math.max(0,Number(v.invoiceKilos)||0),previous=v.previousMonths||[v.previousKilos||''],allKilos=[...previous.map(value=>Math.max(0,Number(value)||0)),invoice],combined=allKilos.reduce((sum,kilos)=>sum+kilos,0);
  const p1=moneyCents(v.firstTierPrice),p2=moneyCents(v.remainingTierPrice),fixed=moneyCents(v.fixedCharge),months=allKilos.map((kilos,index)=>{const offset=allKilos.length-index-1,date=previousMonth(v.invoiceMonth,v.invoiceYear,offset);return {name:date.name,year:date.year,kilos,first:Math.min(kilos,300),rest:Math.max(kilos-300,0)}});
  const firstCombined=Math.min(combined,300),restCombined=Math.max(combined-300,0);
  if([p1,p2,fixed].some(x=>x===null))return {invoice,previous:allKilos.slice(0,-1).reduce((a,b)=>a+b,0),combined,months,firstCombined,restCombined,totalCalculated:null,jointTotal:null,creditBase:null,credit:null};
  const monthTotal=(first,rest,kilos)=>kilos>0?Math.round(first*p1+rest*p2+fixed):0;
  months.forEach(item=>item.total=monthTotal(item.first,item.rest,item.kilos));const totalCalculated=months.reduce((sum,item)=>sum+item.total,0),jointTotal=monthTotal(firstCombined,restCombined,combined);
  const flags=v.previousMonthBilled||previous.map(()=>!!v.previousMonthsBilled);
  months.forEach((item,i)=>item.alreadyBilled=i<previous.length&&!!flags[i]);
  const billedTotal=months.reduce((sum,item)=>sum+(item.alreadyBilled?item.total:0),0),creditBase=totalCalculated-billedTotal;
  return {invoice,previous:allKilos.slice(0,-1).reduce((a,b)=>a+b,0),combined,months,firstCombined,restCombined,totalCalculated,jointTotal,creditBase,billedTotal,credit:jointTotal-creditBase};
}
function previousMonth(month,year,offset=1){const date=new Date(Number(year)||new Date().getFullYear(),(Number(month)||1)-1-offset,1);return {month:String(date.getMonth()+1).padStart(2,'0'),year:String(date.getFullYear()),name:MONTHS[date.getMonth()]}}
function currentValues(){const values=Object.fromEntries(activeTemplate.fields.map(f=>{const input=$(`[name="${f.id}"]`,$('#documentForm'));return [f.id,input?(f.type==='checkbox'?input.checked:input.value.trim()):f.default??'']}));if(activeTemplate===TWO_MONTH_TEMPLATE){values.previousMonths=Array.from(document.querySelectorAll('#formFields [data-previous-kilos]')).map(input=>input.value.trim());values.previousMonthBilled=Array.from(document.querySelectorAll('#formFields [data-previous-billed]')).map(input=>input.checked)}return values}
function fieldHTML(f, values){
  let value=values?.[f.id]??f.default??'';
  if(f.id==='date'&&!value)value=new Date().toISOString().slice(0,10);
  if(f.id==='invoiceMonth'&&!value)value=String(new Date().getMonth()+1).padStart(2,'0');
  if(f.type==='year'&&!value)value=new Date().getFullYear();
  const id=`field-${f.id}`, required=f.type==='checkbox'?'':'required';
  let control;
  if(f.type==='checkbox'){const checked=value===true||value==='true'||value==='on';control=`<input id="${id}" name="${f.id}" type="checkbox" value="true" ${checked?'checked':''}>`}
  else if(f.type==='month')control=`<select id="${id}" name="${f.id}" ${required}>${MONTH_OPTIONS.map(o=>`<option value="${o.value}" ${value===o.value?'selected':''}>${o.name[0].toUpperCase()+o.name.slice(1)}</option>`).join('')}</select>`;
  else {const type=f.type==='money'?'text':f.type==='quantity'?'number':f.type==='year'?'number':f.type==='date'?'date':'text';control=`<input id="${id}" name="${f.id}" type="${type}" ${required} ${f.type==='quantity'?'min="0" step="1"':''} ${f.type==='year'?'min="1900" max="2200" step="1"':''} ${f.type==='money'?'inputmode="decimal"':''} ${f.placeholder?`placeholder="${esc(f.placeholder)}"`:''} value="${esc(value)}">`}
  return `<label class="field ${f.full?'field-full':''}" for="${id}"><span class="field-label">${f.label}${f.type==='checkbox'?'':'<span class="required-mark"> *</span>'}</span><span class="input-wrap ${f.type==='money'?'money-input':''} ${f.type==='checkbox'?'checkbox-wrap':''}">${f.type==='money'?'<span class="currency-prefix">RD$</span>':''}${control}${f.type==='checkbox'?`<span class="checkbox-copy">${f.checkboxCopy||'El cliente pagó la totalidad de la factura'}</span>`:''}${f.type==='date'||f.type==='month'?'<i data-lucide="calendar-days"></i>':''}</span>${f.hint?`<span class="field-hint">${f.hint}</span>`:''}<span class="field-error"></span></label>`;
}
function drawTemplate(){
  const variants=[TEMPLATE,TWO_MONTH_TEMPLATE,DUPLICATE_INVOICE_TEMPLATE];
  $('#templateGrid').innerHTML=variants.map((item,index)=>`<button class="template-card ${index?'':'featured'}" data-template="${item.id}" type="button"><span class="template-art ${index?'art-blue':'art-mint'}"><span class="art-shape"></span><i data-lucide="receipt-text"></i><span class="art-paper"></span></span><span class="template-meta"><span class="tag ${index?'tag-blue':'tag-green'}"><span></span> NOTA DE CRÉDITO</span><span class="template-arrow"><i data-lucide="arrow-up-right"></i></span></span><strong>${item.title}</strong><span class="template-description">${index?'El cliente pagó la totalidad del consumo duplicado; el crédito queda a su favor.':'Regularización de una factura con consumo duplicado no pagado.'}</span><span class="template-foot">Tarifas iniciales 8.26 / 13.84 + cargo fijo <i data-lucide="calculator"></i></span></button>`).join('');
  const duplicateCard=$('#templateGrid [data-template="consumo-doble"]');if(duplicateCard)$('.template-description',duplicateCard).textContent='Corrige un consumo duplicado; indica si la factura ya fue pagada.';
  const twoMonthCard=$('#templateGrid [data-template="dos-meses-juntos"]');if(twoMonthCard){$('.template-description',twoMonthCard).textContent='Una factura reúne consumos de varios meses; indica si ya fue pagada.';$('.template-foot',twoMonthCard).firstChild.textContent='Tarifas iniciales 8.26 / 13.84 + cargo fijo mensual ';}
  const duplicateInvoiceCard=$('#templateGrid [data-template="factura-duplicada"]');if(duplicateInvoiceCard){$('.template-description',duplicateInvoiceCard).textContent='Solicita crédito por una factura duplicada; registra si el cliente ya la pagó.';$('.template-foot',duplicateInvoiceCard).firstChild.textContent='Solo campos variables · Sin cálculos ';}
  if(window.lucide)lucide.createIcons();
}
function openForm(doc=null,variant=TEMPLATE){
  lastDocument=doc;
  activeTemplate=doc?([TEMPLATE,TWO_MONTH_TEMPLATE,DUPLICATE_INVOICE_TEMPLATE].find(t=>t.id===doc.template)||TEMPLATE):variant;
  $('#modalTitle').textContent=doc?'Editar nota de crédito':activeTemplate.title;
  let group='';$('#formFields').innerHTML=activeTemplate.fields.map(f=>{const heading=f.group!==group?`<div class="field-group-title field-full">${f.group}</div>`:'';group=f.group;const dynamicMonths=activeTemplate===TWO_MONTH_TEMPLATE&&f.id==='invoiceKilos'?'<div class="field-group-title field-full">Meses anteriores</div><div id="previousMonthsFields" class="field-full previous-month-list"></div><button class="button button-outline field-full add-previous-month" type="button" data-add-previous-month>+ Agregar otro mes anterior</button>':'';return heading+fieldHTML(f,doc?.values)+dynamicMonths}).join('');
  if(activeTemplate===TWO_MONTH_TEMPLATE)renderPreviousMonthFields(doc?.values?.previousMonths??(doc?.values?.previousKilos!==undefined?[doc.values.previousKilos]:['']),doc?.values);
  $('#calculationPanel').hidden=activeTemplate===DUPLICATE_INVOICE_TEMPLATE;$('#formIntro').textContent=activeTemplate===DUPLICATE_INVOICE_TEMPLATE?'Completa los datos variables de la factura duplicada.':'Completa los datos de la factura; los importes se calculan automáticamente.';
  $('#formError').textContent='';$('#modalBackdrop').hidden=false;document.body.classList.add('modal-open');
  $('#documentForm').oninput=event=>{if(activeTemplate===TWO_MONTH_TEMPLATE&&['field-invoiceMonth','field-invoiceYear'].includes(event.target.id)){renderPreviousMonthFields(currentValues().previousMonths,currentValues());}refreshCalculations()};$('#documentForm').onchange=event=>{if(activeTemplate===TWO_MONTH_TEMPLATE&&['field-invoiceMonth','field-invoiceYear'].includes(event.target.id)){renderPreviousMonthFields(currentValues().previousMonths,currentValues());}refreshCalculations()};
  $$('.money-input input').forEach(input=>input.addEventListener('blur',()=>{const n=moneyCents(input.value);if(n!==null)input.value=(n/100).toFixed(2)}));
  refreshCalculations();$$( 'input[type="number"]', $('#formFields') ).forEach(input=>input.addEventListener('wheel',event=>event.preventDefault(),{passive:false}));
  if(window.lucide)lucide.createIcons();setTimeout(()=>($('#field-invoiceId')||$('#field-invoiceMonth'))?.focus(),40);
}
function refreshCalculations(){
  if(activeTemplate===DUPLICATE_INVOICE_TEMPLATE)return;
  const c=calculate(currentValues());
  if(activeTemplate===TWO_MONTH_TEMPLATE){const rows=c.months.flatMap(item=>[[`Consumo de ${item.name} ${item.year}`,`${qty(item.kilos)} kW`],...(item.rest>0?[[`kW restantes de ${item.name}`,`${qty(item.rest)} kW`]]:[]),[`Total de ${item.name}`,money(item.total)]]);rows.push(['Kilos correspondientes',`${qty(c.combined)} kW`],['Total calculado por separado',money(c.totalCalculated)],['Importe calculado junto',money(c.jointTotal)]);if(c.billedTotal>0)rows.push(['Meses anteriores ya facturados',money(c.billedTotal)],['Monto correcto pendiente de facturar',money(c.creditBase)]);rows.push(['Crédito solicitado',money(c.credit)]);$('#calculationResults').innerHTML=`<div class="calc-grid calc-grid-two">${rows.map((r,i)=>`<div class="calc-result ${i>=rows.length-(c.billedTotal>0?3:1)?'calc-total':''}"><span>${r[0]}</span><strong>${r[1]}</strong></div>`).join('')}</div>`;return}
  const rows=[['Primeros 300 kW correctos',`${qty(c.firstGood)} kW`],...(c.restGood>0?[['kW restantes correctos',`${qty(c.restGood)} kW`]]:[]),['Primeros 300 kW facturados',`${qty(c.firstBad)} kW`],...(c.restBad>0?[['kW restantes facturados',`${qty(c.restBad)} kW`]]:[]),['Monto correcto',money(c.goodTotal)],['Monto incorrecto',money(c.badTotal)],['Crédito solicitado',money(c.credit)]];
  $('#calculationResults').innerHTML=`<div class="calc-grid calc-grid-two">${rows.map((r,i)=>`<div class="calc-result ${i>=rows.length-3?'calc-total':''}"><span>${r[0]}</span><strong>${r[1]}</strong></div>`).join('')}</div>`;
}
function validate(){let ok=true;$$('.field',$('#formFields')).forEach(label=>{const input=$('input,select',label);let error='';if(!input.value.trim())error='Este campo es obligatorio.';else if(input.type==='number'&&(!Number.isFinite(Number(input.value))||Number(input.value)<Number(input.min||0)||Number(input.value)>Number(input.max||Infinity)||(input.step==='1'&&!Number.isInteger(Number(input.value)))))error=input.step==='1'?'Escribe un número entero válido.':'Escribe un valor válido.';else if(input.inputMode==='decimal'&&moneyCents(input.value)===null)error='Escribe un monto válido.';$('.field-error',label).textContent=error;label.classList.toggle('invalid',!!error);if(error)ok=false});$('#formError').textContent=ok?'':'Revisa los campos marcados para continuar.';return ok}
function renderPreviousMonthFields(values=[''],documentValues={}){
  const host=$('#previousMonthsFields');if(!host)return;const entries=Array.isArray(values)&&values.length?values:[''];
  host.innerHTML=entries.map((value,index)=>{const date=previousMonth(documentValues.invoiceMonth||$('#field-invoiceMonth')?.value,documentValues.invoiceYear||$('#field-invoiceYear')?.value,entries.length-index),label=date.name+' '+date.year;const billed=documentValues.previousMonthBilled?.[index]??!!documentValues.previousMonthsBilled;return '<div class="previous-month-entry"><label class="field"><span class="field-label">'+label+' (kW) *</span><span class="input-wrap"><input type="number" min="0" step="1" required data-previous-kilos value="'+esc(value)+'"></span><span class="field-error"></span></label><label class="previous-billed-label"><input type="checkbox" data-previous-billed '+(billed?'checked':'')+'> Ya facturado</label>'+(entries.length>1?'<button class="icon-button remove-previous-month" type="button" data-remove-previous-month="'+index+'" aria-label="Quitar '+label+'">×</button>':'')+'</div>'}).join('');
  $$('[data-previous-kilos]',host).forEach(input=>input.addEventListener('wheel',event=>event.preventDefault(),{passive:false}));
}
function twoMonthMemoHTML(v,c){
  if(c.months?.length>0){const p1=money(moneyCents(v.firstTierPrice)),p2=money(moneyCents(v.remainingTierPrice)),fixed=money(moneyCents(v.fixedCharge)),tier=item=>item.rest>0?`los primeros 300 kW a ${p1} pesos y los ${qty(item.rest)} kW restantes a ${p2} pesos`:`los ${qty(item.kilos)} kW a ${p1} pesos`,monthDescription=c.months.map(item=>`<strong>${item.name} de ${item.year}</strong> (<strong>${qty(item.kilos)} kW</strong>)`).join(', '),calculationDescription=c.months.map(item=>`En ${item.name} de ${item.year}, ${tier(item)}, más el cargo fijo mensual de ${fixed} pesos, para un total de RD $<strong>${money(item.total)}</strong> pesos`).join('; '),monthRows=c.months.map(item=>`<div><span>${item.name} de ${item.year}</span><b>${qty(item.kilos)} kW · ${money(item.total)}</b></div>`).join('');return `<header class="source-memo-heading"><img src="logo-empresa.jpg" alt="Puerto Plata de Electricidad S.A.S."><h2>MEMORÁNDUM</h2></header><div class="source-memo-meta"><p><strong>Fecha:</strong> ${esc(dateText(v.date))}</p><p><strong>Para:</strong> ${esc(v.recipient)}</p><p><strong>De:</strong> ${esc(v.sender)}</p><p><strong>Asunto:</strong> SOLICITUD NOTA DE CRÉDITO ID-${esc(v.clientId)}, C-${esc(v.contractNumber)}</p></div><div class="memo-rule"></div><div class="source-memo-body"><p>Por medio del presente solicito una nota de crédito a la siguiente factura–<strong>${esc(v.invoiceId)}</strong> por valor de RD $<strong>${money(c.credit)}</strong> pesos. El cliente reclama, ya que en el mes de <strong>${monthText(v.invoiceMonth)}</strong> de <strong>${esc(v.invoiceYear)}</strong> le están cobrando varios meses juntos y solicita que se le cobre como debió ser facturado en cada mes. Los consumos correspondientes suman <strong>${qty(c.combined)} kW</strong>, distribuidos así: ${monthDescription}. ${calculationDescription}. El total correcto de todos los meses es RD $<strong>${money(c.totalCalculated)}</strong> pesos.</p></div><div class="source-memo-calcs"><strong>DESGLOSE DE CÁLCULO</strong>${monthRows}<div><span>Kilos correspondientes</span><b>${qty(c.combined)} kW</b></div><div><span>Total calculado por separado</span><b>${money(c.totalCalculated)}</b></div><div><span>Importe incorrecto calculado junto</span><b>${money(c.jointTotal)}</b></div><div class="source-credit"><span>Crédito solicitado</span><b>${money(c.credit)}</b></div></div><footer class="source-memo-footer">${esc(v.sender)}</footer><p class="source-attachments source-attachments-final">(${esc(v.attachments)}.)</p>`}
  const p1=money(moneyCents(v.firstTierPrice)),p2=money(moneyCents(v.remainingTierPrice)),fixed=money(moneyCents(v.fixedCharge)),month=monthText(v.invoiceMonth),previous=c.previousMonth.name;
  const tier=(kilos,first,rest)=>rest>0?`los primeros 300 kW a ${p1} pesos y los ${qty(rest)} kW restantes a ${p2} pesos`:`los ${qty(kilos)} kW a ${p1} pesos`;
  const priorTier=tier(c.previous,c.firstPrevious,c.restPrevious),invoiceTier=tier(c.invoice,c.firstInvoice,c.restInvoice);
  return `<header class="source-memo-heading"><img src="logo-empresa.jpg" alt="Puerto Plata de Electricidad S.A.S."><h2>MEMORÁNDUM</h2></header><div class="source-memo-meta"><p><strong>Fecha:</strong> ${esc(dateText(v.date))}</p><p><strong>Para:</strong> ${esc(v.recipient)}</p><p><strong>De:</strong> ${esc(v.sender)}</p><p><strong>Asunto:</strong> SOLICITUD NOTA DE CRÉDITO ID-${esc(v.clientId)}, C-${esc(v.contractNumber)}</p></div><div class="memo-rule"></div><div class="source-memo-body"><p>Por medio del presente solicito una nota de crédito a la siguiente factura–<strong>${esc(v.invoiceId)}</strong> por valor de RD $<strong>${money(c.credit)}</strong> pesos. El cliente reclama, ya que en el mes de <strong>${month}</strong> de <strong>${esc(v.invoiceYear)}</strong> le están cobrando dos meses juntos y solicita que se le cobre como debió ser facturado en ambos meses. Los consumos correspondientes suman <strong>${qty(c.combined)} kW</strong>, distribuidos entre <strong>${previous} de ${esc(c.previousMonth.year)}</strong> (<strong>${qty(c.previous)} kW</strong>) y <strong>${month} de ${esc(v.invoiceYear)}</strong> (<strong>${qty(c.invoice)} kW</strong>). En ${previous}, ${priorTier}, más el cargo fijo mensual de ${fixed} pesos, para un total de RD $<strong>${money(c.previousTotal)}</strong> pesos; y en ${month}, ${invoiceTier}, más el cargo fijo mensual de ${fixed} pesos, para un total de RD $<strong>${money(c.invoiceTotal)}</strong> pesos. El total correcto de ambos meses es RD $<strong>${money(c.totalCalculated)}</strong> pesos.</p></div><div class="source-memo-calcs"><strong>DESGLOSE DE CÁLCULO</strong><div><span>${previous} de ${esc(c.previousMonth.year)}</span><b>${qty(c.previous)} kW · ${money(c.previousTotal)}</b></div><div><span>${month} de ${esc(v.invoiceYear)}</span><b>${qty(c.invoice)} kW · ${money(c.invoiceTotal)}</b></div><div><span>Kilos correspondientes</span><b>${qty(c.combined)} kW</b></div><div><span>Total calculado por separado</span><b>${money(c.totalCalculated)}</b></div><div><span>Importe calculado junto</span><b>${money(c.jointTotal)}</b></div><div class="source-credit"><span>Crédito solicitado</span><b>${money(c.credit)}</b></div></div><footer class="source-memo-footer">${esc(v.sender)}</footer><p class="source-attachments source-attachments-final">(${esc(v.attachments)}.)</p>`;
}
function twoMonthMemoHTML(v,c){
  const p1=money(moneyCents(v.firstTierPrice)),p2=money(moneyCents(v.remainingTierPrice)),fixed=money(moneyCents(v.fixedCharge));
  const tier=item=>item.rest>0?`los primeros 300 kW a ${p1} pesos y los ${qty(item.rest)} kW restantes a ${p2} pesos`:`los ${qty(item.kilos)} kW a ${p1} pesos`;
  const monthDescription=c.months.map(item=>`<strong>${item.name} de ${item.year}</strong> (<strong>${qty(item.kilos)} kW</strong>)`).join(', '),calculationDescription=c.months.map(item=>`En ${item.name} de ${item.year}, ${tier(item)}, más el cargo fijo mensual de ${fixed} pesos, para un total de RD $<strong>${money(item.total)}</strong> pesos`).join('; '),monthRows=c.months.map(item=>`<div><span>${item.name} de ${item.year}</span><b>${qty(item.kilos)} kW · ${money(item.total)}</b></div>`).join('');
  return `<header class="source-memo-heading"><img src="logo-empresa.jpg" alt="Puerto Plata de Electricidad S.A.S."><h2>MEMORÁNDUM</h2></header><div class="source-memo-meta"><p><strong>Fecha:</strong> ${esc(dateText(v.date))}</p><p><strong>Para:</strong> ${esc(v.recipient)}</p><p><strong>De:</strong> ${esc(v.sender)}</p><p><strong>Asunto:</strong> SOLICITUD NOTA DE CRÉDITO ID-${esc(v.clientId)}, C-${esc(v.contractNumber)}</p></div><div class="memo-rule"></div><div class="source-memo-body"><p>Por medio del presente solicito una nota de crédito a la siguiente factura–<strong>${esc(v.invoiceId)}</strong> por valor de RD $<strong>${money(c.credit)}</strong> pesos. El cliente reclama, ya que en el mes de <strong>${monthText(v.invoiceMonth)}</strong> de <strong>${esc(v.invoiceYear)}</strong> le están cobrando varios meses juntos y solicita que se le cobre como debió ser facturado en cada mes. Los consumos correspondientes suman <strong>${qty(c.combined)} kW</strong>, distribuidos así: ${monthDescription}. ${calculationDescription}. El total correcto de todos los meses es RD $<strong>${money(c.totalCalculated)}</strong> pesos.</p></div><div class="source-memo-calcs"><strong>DESGLOSE DE CÁLCULO</strong>${monthRows}<div><span>Kilos correspondientes</span><b>${qty(c.combined)} kW</b></div><div><span>Total calculado por separado</span><b>${money(c.totalCalculated)}</b></div><div><span>Importe incorrecto calculado junto</span><b>${money(c.jointTotal)}</b></div><div class="source-credit"><span>Crédito solicitado</span><b>${money(c.credit)}</b></div></div><footer class="source-memo-footer">${esc(v.sender)}</footer><p class="source-attachments source-attachments-final">(${esc(v.attachments)}.)</p>`;
}
function duplicateInvoiceMemoHTML(v){
  const cents=moneyCents(v.invoiceAmount),amount=cents===null?'—':new Intl.NumberFormat('es-DO',{minimumFractionDigits:2,maximumFractionDigits:2}).format(cents/100);
  return `<header class="source-memo-heading"><img src="logo-empresa.jpg" alt="Puerto Plata de Electricidad S.A.S."><h2>MEMORÁNDUM</h2></header><div class="source-memo-meta"><p><strong>Fecha:</strong> ${esc(dateText(v.date))}</p><p><strong>Para:</strong> ${esc(v.recipient)}</p><p><strong>De:</strong> ${esc(v.sender)}</p><p><strong>Asunto:</strong> SOLICITUD NOTA DE CRÉDITO AL ID-${esc(v.clientId)}, C-${esc(v.contractNumber)}</p></div><div class="memo-rule"></div><div class="source-memo-body"><p>Por medio del presente solicito una nota de crédito por concepto de reclamación del cliente a la factura duplicada <strong>${esc(v.invoiceId)}</strong>, por valor de RD $<strong>${amount}</strong> pesos, ya que para el mes de <strong>${monthText(v.invoiceMonth)}</strong> de 2026 esta factura se duplicó con la factura correcta <strong>${esc(v.correctInvoiceId)}</strong>.</p></div><footer class="source-memo-footer">${esc(v.sender)}</footer><p class="source-attachments source-attachments-final">(${esc(v.attachments)}.)</p>`;
}
function memoHTML(v,c){
  if(activeTemplate===DUPLICATE_INVOICE_TEMPLATE)return duplicateInvoiceMemoHTML(v);
  if(activeTemplate===TWO_MONTH_TEMPLATE)return twoMonthMemoHTML(v,c);
  const p1=money(moneyCents(v.firstTierPrice)),p2=money(moneyCents(v.remainingTierPrice)),fixed=money(moneyCents(v.fixedCharge));
  const restGood=c.restGood>0?`, más <strong>${qty(c.restGood)} kW restantes</strong> a ${p2} pesos`:'';
  const firstTierPhrase=c.restGood>0?'primeros 300 kW':`${qty(c.firstGood)} kW`;
  return `<header class="source-memo-heading"><img src="logo-empresa.jpg" alt="Puerto Plata de Electricidad S.A.S."><h2>MEMORÁNDUM</h2></header><div class="source-memo-meta"><p><strong>Fecha:</strong> ${esc(dateText(v.date))}</p><p><strong>Para:</strong> ${esc(v.recipient)}</p><p><strong>De:</strong> ${esc(v.sender)}</p><p><strong>Asunto:</strong> SOLICITUD NOTA DE CRÉDITO ID-${esc(v.clientId)}, C-${esc(v.contractNumber)}</p></div><div class="memo-rule"></div><div class="source-memo-body"><p>Por medio del presente solicito, nota de crédito por concepto por duplicidad de consumo a la siguiente factura–<strong>${esc(v.invoiceId)}</strong>. Por valor de RD $<strong>${money(c.credit)}</strong> pesos, ya que en el mes de <strong>${monthText(v.correctMonth)}</strong> del <strong>${esc(v.correctYear)}</strong>, este cliente debió ser facturado con <strong>${qty(Number(v.correctKilos))} kW</strong> y estos ser cobrados de la siguiente manera: los <strong>${firstTierPhrase}</strong> a ${p1} pesos${restGood}, más el cargo fijo de ${fixed} pesos, para un total a pagar de RD $<strong>${money(c.goodTotal)}</strong> pesos, pero el sistema arrastró el consumo correspondiente al mes de <strong>${monthText(v.carriedMonth)}</strong> <strong>${esc(v.carriedYear)}</strong>, con ${qty(Number(v.incorrectKilos))} kW adicionales que, sumados a los ${qty(Number(v.correctKilos))} kW correctos, totalizan ${qty(c.billed)} kW facturados; por esta razón se duplicó la factura a un monto en dinero de RD $<strong>${money(c.badTotal)}</strong> pesos.</p></div><div class="source-memo-calcs"><strong>DESGLOSE DE CÁLCULO</strong><div><span>Precio primeros 300 kW</span><b>${p1}</b></div>${c.restGood>0?`<div><span>Consumo restante correcto</span><b>${qty(c.restGood)} kW × ${p2}</b></div>`:''}<div><span>Cargo fijo</span><b>${fixed}</b></div><div><span>Monto correcto</span><b>${money(c.goodTotal)}</b></div><div><span>Monto incorrecto</span><b>${money(c.badTotal)}</b></div><div class="source-credit"><span>Crédito solicitado</span><b>${money(c.credit)}</b></div></div><footer class="source-memo-footer">${esc(v.sender)}</footer><p class="source-attachments source-attachments-final">(${esc(v.attachments)}.)</p>`;
}
function memoBodyParagraph(){return $('.source-memo-body p:not(.paid-notice):not(.billed-months-notice):not(.joint-amount-note)')}
function addPaidNotice(isPaid){if(!isPaid)return;const body=$('.source-memo-body');if(!body||body.querySelector('.paid-notice'))return;const note=document.createElement('p');note.className='paid-notice';note.innerHTML='<strong>La factura fue pagada en su totalidad.</strong> El crédito queda a favor del cliente.';body.prepend(note)}
function addBilledMonthsNotice(c){const billed=c?.months?.filter(item=>item.alreadyBilled)||[];if(!billed.length)return;const body=$('.source-memo-body');if(!body)return;const note=document.createElement('p');note.className='paid-notice billed-months-notice';note.textContent='Meses ya facturados por separado: '+billed.map(item=>item.name+' de '+item.year).join(', ')+'. El crédito incluye sus importes.';body.append(note)}
function addJointAmountNotice(doc){if(doc.template!==TWO_MONTH_TEMPLATE.id)return;const body=$('.source-memo-body');if(!body||body.querySelector('.joint-amount-note'))return;const note=document.createElement('p');note.className='joint-amount-note';note.innerHTML=`El importe incorrecto, al calcular juntos todos los kW de los meses incluidos en una sola factura, asciende a <strong>${money(doc.calculations.jointTotal)}</strong> pesos.`;const attachments=$('.source-attachments',body);body.insertBefore(note,attachments||null)}
function preview(){const v=currentValues(),c=calculate(v),name=`ID-${v.clientId}, C-${v.contractNumber}`;lastDocument=Object.assign(lastDocument||{id:Date.now()},{title:activeTemplate.title,kind:activeTemplate.kind,template:activeTemplate.id,filename:name,values:v,calculations:c,date:new Date().toISOString()});document.title=name;$('#previewTitle').textContent=`${name} · ${activeTemplate.title}`;$('#memoPage').innerHTML=memoHTML(v,c);if(lastDocument.customBody){const body=memoBodyParagraph();if(body)body.textContent=lastDocument.customBody}addPaidNotice(!!v.invoicePaid);addBilledMonthsNotice(c);addJointAmountNotice(lastDocument);$('#memoPage').classList.add('template-memo-page');$('#modalBackdrop').hidden=true;$('#previewBackdrop').hidden=false;if(window.lucide)lucide.createIcons()}
function updateParagraphXml(paragraph, v, c, customBody, paid=false) {
  const nodes=[...paragraph.getElementsByTagNameNS('http://schemas.openxmlformats.org/wordprocessingml/2006/main','t')];
  if(!nodes.length)return;
  let original=nodes.map(node=>node.textContent).join('');
  if(paid)original=original.replace('Por medio del presente solicito, nota de crédito por concepto por duplicidad de consumo a la siguiente','Por medio del presente hago constar que la factura fue pagada en su totalidad y solicito una nota de crédito a favor del cliente, correspondiente a la siguiente');
  if(paid&&customBody&&original.startsWith('Por medio del presente')){const notice='La factura fue pagada en su totalidad. El crédito queda a favor del cliente. ';const finalBody=`${notice}${customBody}`;nodes.forEach((node,index)=>{node.textContent=index===0?finalBody:''});return}
  if(customBody&&original.startsWith('Por medio del presente')){const text=v.invoicePaid?`La factura fue pagada en su totalidad. El crédito queda a favor del cliente. ${customBody}`:customBody;nodes.forEach((node,index)=>{node.textContent=index===0?text:''});return}
  const p1=moneyCents(v.firstTierPrice)/100,p2=moneyCents(v.remainingTierPrice)/100,fixed=moneyCents(v.fixedCharge)/100;
  const rest=c.restGood>0?`, más ${qty(c.restGood)} kW restantes a ${p2.toFixed(2)} pesos`:'';
  const firstTierPhrase=c.restGood>0?'primeros 300 kW':`${qty(c.firstGood)} kW`;
  const correctRateSentence=`los ${firstTierPhrase} a ${p1.toFixed(2)} pesos${rest}`;
  const replacements=[
    ['(Fecha de hoy)',dateText(v.date)],['(Destinatario)',v.recipient],['(Remitente)',v.sender],
    ['(ID de cliente)',v.clientId],['(Número de contrato)',v.contractNumber],['(ID de factura)',v.invoiceId],
    ['-Crédito-',(c.credit/100).toFixed(2)],['(mes correcto)',monthText(v.correctMonth)],['(año correcto)',v.correctYear],
    ['(kilos correctos) kilos',`${qty(Number(v.correctKilos))} kW`],
    ['los -primeros 300 kilos correctos- kilos a (precio de los primeros 300 kilos) pesos, más -kilos restantes- kilos a (precio de los kilos restantes) pesos',correctRateSentence],
    ['(precio de los primeros 300 kilos)',p1.toFixed(2)],['-kilos restantes-',c.restGood>0?qty(c.restGood):''],
    ['(precio de los kilos restantes)',p2.toFixed(2)],['(cargo fijo)',fixed.toFixed(2)],
    ['-monto correcto-',(c.goodTotal/100).toFixed(2)],['(mes acarreado)',monthText(v.carriedMonth)],
    ['(año del mes acarreado)',v.carriedYear],['(kilos del mes acarreado) kilos',`${qty(Number(v.incorrectKilos))} kW adicionales; sumados a los ${qty(Number(v.correctKilos))} kW correctos, totalizan ${qty(c.billed)} kW`],
    ['-monto incorrecto-',(c.badTotal/100).toFixed(2)],['(Ver Soporte Anexos.)',`(${v.attachments}.)`]
  ];
  const matches=[];
  for(const [needle,value] of replacements){let from=0,index;while((index=original.indexOf(needle,from))!==-1){if(!matches.some(m=>index<m.end&&index+needle.length>m.start))matches.push({start:index,end:index+needle.length,value:String(value)});from=index+needle.length}}
  matches.sort((a,b)=>a.start-b.start);
  const outputs=nodes.map(()=>''), ends=[];let cumulative=0;for(const node of nodes){cumulative+=node.textContent.length;ends.push(cumulative)}
  let run=0;
  for(let i=0;i<original.length;){while(run<ends.length-1&&i>=ends[run])run++;const match=matches.find(m=>m.start===i);if(match){outputs[run]+=match.value;i=match.end;continue}outputs[run]+=original[i];i++}
  nodes.forEach((node,index)=>{node.textContent=outputs[index];if(outputs[index].startsWith(' ')||outputs[index].endsWith(' '))node.setAttributeNS('http://www.w3.org/XML/1998/namespace','xml:space','preserve')});
}
function updateTwoMonthParagraphXml(paragraph,v,c,customBody){
  const nodes=[...paragraph.getElementsByTagNameNS('http://schemas.openxmlformats.org/wordprocessingml/2006/main','t')];if(!nodes.length)return;
  const original=nodes.map(node=>node.textContent).join('');
  if(customBody&&original.startsWith('Por medio del presente')){const paidNotice=v.invoicePaid?'La factura fue pagada en su totalidad. El crédito queda a favor del cliente. ':'';const jointNotice=`El importe incorrecto, al calcular juntos todos los kW de ambos meses en una sola factura, asciende a RD$ ${(c.jointTotal/100).toFixed(2)} pesos.`;const body=`${paidNotice}${customBody} ${jointNotice}`;nodes.forEach((node,index)=>{node.textContent=index===0?body:''});return}
  const p1=(moneyCents(v.firstTierPrice)/100).toFixed(2),p2=(moneyCents(v.remainingTierPrice)/100).toFixed(2),fixed=(moneyCents(v.fixedCharge)/100).toFixed(2),month=monthText(v.invoiceMonth),previous=c.previousMonth.name;
  let text=original.startsWith('Por medio del presente')&&v.invoicePaid?`La factura fue pagada en su totalidad. El crédito queda a favor del cliente. ${original}`:original;
  const replaceSequential=(source,needle,values)=>{let offset=0,result=source;for(const value of values){const at=result.indexOf(needle,offset);if(at<0)break;const replacement=String(value);result=result.slice(0,at)+replacement+result.slice(at+needle.length);offset=at+replacement.length}return result};
  text=text.replace('de 2026','de '+v.invoiceYear);
  text=text.replace('Los kilos correspondientes a facturar son -kilos correspondientes- kilos','Los consumos de ambos meses suman '+qty(c.combined)+' kW');
  text=text.replace('-mes anterior al mes de factura-',previous).replace('(mes anterior)',previous).replace('(mes de factura)',month);
  text=text.replace('(Fecha de hoy)',dateText(v.date)).replace('(Destinatario)',v.recipient).replace('(Remitente)',v.sender);
  text=text.replace('(cliente)',v.clientId).replace('(contrato)',v.contractNumber).replace('(número de factura)',v.invoiceId).replace('(crédito)',(c.credit/100).toFixed(2));
  text=text.replace('(kilos de mes anterior) kilos',`${qty(c.previous)} kW`).replace('(kilos de mes de factura) kilos',`${qty(c.invoice)} kW`);
  text=text.replace('los primeros 300 kilos',c.restPrevious>0?'los primeros 300 kW':`los ${qty(c.firstPrevious)} kW`);
  text=text.replace('los primero 300 kilos',c.restInvoice>0?'los primeros 300 kW':`los ${qty(c.firstInvoice)} kW`);
  text=text.replace('a (precio de primeros 300 kilos)',`a ${p1} pesos`).replace('(precio de primeros 300 kilos)',p1).replace('(precio de kilos restantes)',p2);
  text=text.replace('(cargo fijo) pesos',`${fixed} pesos, total de ${previous}: RD$ ${(c.previousTotal/100).toFixed(2)}`);
  text=text.replace('(cargo fijo),',`${fixed} pesos, total de ${month}: RD$ ${(c.invoiceTotal/100).toFixed(2)},`);
  text=replaceSequential(text,' y los -kilos restantes de mes anterior- kilos restantes al precio de '+p2+' pesos',[c.restPrevious>0?` y los ${qty(c.restPrevious)} kW restantes al precio de ${p2} pesos`:'',c.restInvoice>0?` y los ${qty(c.restInvoice)} kW restantes al precio de ${p2} pesos`:'']);
  text=text.replace('-kilos restantes de mes anterior-',c.restPrevious>0?qty(c.restPrevious):'').replace('-total calculado-',`${(c.totalCalculated/100).toFixed(2)} pesos. El importe incorrecto, al calcular juntos todos los kW de ambos meses en una sola factura, asciende a RD$ ${(c.jointTotal/100).toFixed(2)} pesos.`);
  text=text.replace('(Ver Soporte Anexos.)',v.attachments).replace('(Ver soporte anexo.)',v.attachments);
  const originalLength=original.length,textLength=text.length,width=textLength+1,table=new Uint16Array((originalLength+1)*width);
  for(let i=1;i<=originalLength;i++)for(let j=1;j<=textLength;j++){const cell=i*width+j;table[cell]=original[i-1]===text[j-1]?table[(i-1)*width+j-1]+1:Math.max(table[(i-1)*width+j],table[i*width+j-1])}
  const aligned=new Int32Array(textLength);aligned.fill(-1);let i=originalLength,j=textLength;
  while(i>0&&j>0){if(original[i-1]===text[j-1]){aligned[j-1]=i-1;i--;j--}else if(table[(i-1)*width+j]>=table[i*width+j-1])i--;else j--}
  let preceding=0;for(let index=0;index<textLength;index++){if(aligned[index]>=0)preceding=aligned[index];else aligned[index]=preceding}
  const starts=[],ends=[];let cumulative=0;for(const node of nodes){starts.push(cumulative);cumulative+=node.textContent.length;ends.push(cumulative)}
  const outputs=nodes.map(()=>[]);let run=0;for(let index=0;index<textLength;index++){while(run<ends.length-1&&aligned[index]>=ends[run])run++;outputs[run].push(text[index])}
  nodes.forEach((node,index)=>{node.textContent=outputs[index].join('');if(node.textContent.startsWith(' ')||node.textContent.endsWith(' '))node.setAttributeNS('http://www.w3.org/XML/1998/namespace','xml:space','preserve')});
}
const WORD_NS='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
function wordElement(doc,name){return doc.createElementNS(WORD_NS,`w:${name}`)}
function wordAttr(element,name,value){element.setAttributeNS(WORD_NS,`w:${name}`,String(value))}
function addWordRun(doc,parent,text,{bold=false,italic=false,size=22}={}){if(!text)return;const run=wordElement(doc,'r'),props=wordElement(doc,'rPr'),fonts=wordElement(doc,'rFonts');fonts.setAttributeNS(WORD_NS,'w:ascii','Arial');fonts.setAttributeNS(WORD_NS,'w:hAnsi','Arial');props.appendChild(fonts);if(bold)props.appendChild(wordElement(doc,'b'));if(italic)props.appendChild(wordElement(doc,'i'));const sz=wordElement(doc,'sz');wordAttr(sz,'val',size);props.appendChild(sz);run.appendChild(props);const value=wordElement(doc,'t');value.setAttributeNS('http://www.w3.org/XML/1998/namespace','xml:space','preserve');value.textContent=text;run.appendChild(value);parent.appendChild(run)}
function addWordInline(doc,parent,node,style={}){if(node.nodeType===Node.TEXT_NODE){addWordRun(doc,parent,node.nodeValue,style);return}if(node.nodeType!==Node.ELEMENT_NODE)return;if(node.tagName==='BR'||(['DIV','P'].includes(node.tagName)&&node.previousSibling)){const run=wordElement(doc,'r');run.appendChild(wordElement(doc,'br'));parent.appendChild(run)}const next={...style,bold:style.bold||node.tagName==='STRONG'||node.tagName==='B',italic:style.italic||node.tagName==='EM'||node.tagName==='I'};for(const child of node.childNodes)addWordInline(doc,parent,child,next)}
function wordParagraph(doc,{align='left',before=0,after=100,line=276,border=null,fill=null}={}){const p=wordElement(doc,'p'),props=wordElement(doc,'pPr');if(border){const pBdr=wordElement(doc,'pBdr'),b=wordElement(doc,border.side||'bottom');wordAttr(b,'val','single');wordAttr(b,'sz',border.size||8);wordAttr(b,'space',border.space||1);wordAttr(b,'color',border.color||'000000');pBdr.appendChild(b);props.appendChild(pBdr)}if(fill){const shd=wordElement(doc,'shd');wordAttr(shd,'val','clear');wordAttr(shd,'fill',fill);props.appendChild(shd)}const spacing=wordElement(doc,'spacing');wordAttr(spacing,'before',before);wordAttr(spacing,'after',after);wordAttr(spacing,'line',line);wordAttr(spacing,'lineRule','auto');props.appendChild(spacing);const jc=wordElement(doc,'jc');wordAttr(jc,'val',align);props.appendChild(jc);p.appendChild(props);return p}
function wordParagraphFromHtml(doc,source,options={}){const isPaid=source.classList.contains('paid-notice'),isAttachment=source.classList.contains('source-attachments'),p=wordParagraph(doc,{...options,border:isPaid?{side:'left',size:14,color:'555555',space:6}:options.border,fill:isPaid?'EDEDED':options.fill});for(const child of source.childNodes)addWordInline(doc,p,child,{size:options.size||22,bold:isAttachment});return p}
function wordCell(doc,source,{width=4680,span=1,fill=null,align='left'}={}){const cell=wordElement(doc,'tc'),props=wordElement(doc,'tcPr'),w=wordElement(doc,'tcW');wordAttr(w,'w',width);wordAttr(w,'type','dxa');props.appendChild(w);if(span>1){const grid=wordElement(doc,'gridSpan');wordAttr(grid,'val',span);props.appendChild(grid)}if(fill){const shade=wordElement(doc,'shd');wordAttr(shade,'fill',fill);wordAttr(shade,'val','clear');props.appendChild(shade)}cell.appendChild(props);if(source)cell.appendChild(wordParagraphFromHtml(doc,source,{size:20,after:40,line:240,align}));else cell.appendChild(wordParagraph(doc,{after:40,line:240}));return cell}
function wordTable(doc,rows,{widths=[6300,3060],fill=null,borders=false}={}){const table=wordElement(doc,'tbl'),props=wordElement(doc,'tblPr'),tableW=wordElement(doc,'tblW');wordAttr(tableW,'w',widths.reduce((a,b)=>a+b,0));wordAttr(tableW,'type','dxa');props.appendChild(tableW);const tableBorders=wordElement(doc,'tblBorders');for(const edge of ['top','left','bottom','right','insideH','insideV']){const b=wordElement(doc,edge);wordAttr(b,'val',borders?'single':'nil');if(borders){wordAttr(b,'sz',edge==='left'?16:4);wordAttr(b,'color',edge==='left'?'555555':'C8C8C8')}tableBorders.appendChild(b)}props.appendChild(tableBorders);const layout=wordElement(doc,'tblLayout');wordAttr(layout,'type','fixed');props.appendChild(layout);const margins=wordElement(doc,'tblCellMar');for(const [edge,value] of [['top',90],['left',120],['bottom',90],['right',120]]){const m=wordElement(doc,edge);wordAttr(m,'w',value);wordAttr(m,'type','dxa');margins.appendChild(m)}props.appendChild(margins);table.appendChild(props);const grid=wordElement(doc,'tblGrid');for(const width of widths){const col=wordElement(doc,'gridCol');wordAttr(col,'w',width);grid.appendChild(col)}table.appendChild(grid);for(const row of rows){const tr=wordElement(doc,'tr');for(let i=0;i<row.length;i++)tr.appendChild(wordCell(doc,row[i].source,{width:row[i].width||widths[i]||widths[0],span:row[i].span||1,fill:row[i].fill||fill,align:row[i].align||'left'}));table.appendChild(tr)}return table}
function addPreviewToWord(doc){
  const body=doc.getElementsByTagNameNS(WORD_NS,'body')[0];if(!body)throw new Error('No se encontró el cuerpo de la plantilla Word.');
  const children=[...body.childNodes],section=children.find(node=>node.nodeType===Node.ELEMENT_NODE&&node.localName==='sectPr'),paras=children.filter(node=>node.nodeType===Node.ELEMENT_NODE&&node.localName==='p'),logo=paras.find(p=>p.getElementsByTagNameNS(WORD_NS,'drawing').length),title=paras.find(p=>([...p.getElementsByTagNameNS(WORD_NS,'t')].map(t=>t.textContent).join('')).toUpperCase().includes('MEMOR'));
  const header=[];if(logo){const logoIndex=children.indexOf(logo),titleIndex=title?children.indexOf(title):logoIndex;for(const node of children.slice(0,titleIndex+1))if(node!==section)header.push(node.cloneNode(true))}else if(title)header.push(title.cloneNode(true));
  const titleNode=header.find(p=>p.localName==='p'&&[...p.getElementsByTagNameNS(WORD_NS,'t')].length&&[...p.getElementsByTagNameNS(WORD_NS,'t')].map(t=>t.textContent).join('').toUpperCase().includes('MEMOR'));
  if(titleNode){const titleTexts=[...titleNode.getElementsByTagNameNS(WORD_NS,'t')];titleTexts.forEach((t,i)=>t.textContent=i===0?'MEMORÁNDUM':'')}
  while(body.firstChild)body.removeChild(body.firstChild);for(const node of header)body.appendChild(node);
  const memo=$('#memoPage'),meta=$('.source-memo-meta',memo),metaPs=meta?[...meta.querySelectorAll('p')]:[];
  if(metaPs.length){const rows=[[{source:metaPs[0],width:6300},{source:metaPs[1],width:3060}],[{source:metaPs[2],width:6300},{source:null,width:3060}],[{source:metaPs[3],width:9360,span:2}]];body.appendChild(wordTable(doc,rows,{widths:[6300,3060]}))}
  body.appendChild(wordParagraph(doc,{after:180,border:{side:'bottom',size:8,color:'000000'}}));
  const memoBody=$('.source-memo-body',memo);if(memoBody)for(const p of memoBody.querySelectorAll(':scope > p'))body.appendChild(wordParagraphFromHtml(doc,p,{align:'both',after:150,line:300,size:22}));
  const calculation=$('.source-memo-calcs',memo);if(calculation){const heading=calculation.querySelector(':scope > strong');if(heading){const p=wordParagraph(doc,{before:120,after:70});addWordRun(doc,p,heading.textContent,{bold:true,size:18});body.appendChild(p)}const rows=[...calculation.querySelectorAll(':scope > div')].map(row=>{const cells=[...row.children];return [{source:cells[0],width:6300,fill:'EDEDED'},{source:cells[1],width:3060,fill:'EDEDED',align:'right'}]});if(rows.length)body.appendChild(wordTable(doc,rows,{widths:[6300,3060],fill:'EDEDED',borders:true}))}
  const footer=$('.source-memo-footer',memo);if(footer){const p=wordParagraph(doc,{before:220,after:0,border:{side:'top',size:5,color:'555555'}});addWordRun(doc,p,footer.textContent,{size:20});body.appendChild(p)}
  const attachment=$('.source-attachments-final',memo);if(attachment)body.appendChild(wordParagraphFromHtml(doc,attachment,{before:180,after:0,size:20}));
  if(section)body.appendChild(section);
}
function saveMemoText(){
  const paragraph=memoBodyParagraph();
  if(!paragraph||!paragraph.isContentEditable||!lastDocument)return;
  const text=paragraph.innerText.trim();
  if(text)lastDocument.customBody=text;
  paragraph.contentEditable='false';paragraph.classList.remove('memo-editable');
  const button=$('#editMemoText');if(button)button.textContent='Editar contenido';
}
function toggleMemoText(){
  const paragraph=memoBodyParagraph();if(!paragraph)return;
  if(paragraph.isContentEditable){saveMemoText();toast('Contenido actualizado.');}
  else{paragraph.contentEditable='true';paragraph.classList.add('memo-editable');$('#editMemoText').textContent='Guardar contenido';paragraph.focus();}
}
async function downloadWord(){
  const templateData=lastDocument?.template===TWO_MONTH_TEMPLATE.id?window.MEMO_TWO_MONTH_TEMPLATE_DOCX:lastDocument?.template===DUPLICATE_INVOICE_TEMPLATE.id?window.MEMO_FACTURA_DUPLICADA_DOCX:window.MEMO_TEMPLATE_DOCX;
  if(!window.JSZip||!templateData){toast('No se pudo cargar el generador Word.');return}
  saveMemoText();const suggestedName=`${lastDocument.filename}.docx`;
  try{
    const fileHandle=window.showSaveFilePicker?await window.showSaveFilePicker({suggestedName,types:[{description:'Documento de Microsoft Word',accept:{'application/vnd.openxmlformats-officedocument.wordprocessingml.document':['.docx']}}]}):null;
    const zip=await JSZip.loadAsync(Uint8Array.from(atob(templateData),c=>c.charCodeAt(0)));
    const xml=await zip.file('word/document.xml').async('string');
    const doc=new DOMParser().parseFromString(xml,'application/xml');
    if(doc.querySelector('parsererror'))throw new Error('La plantilla Word no se pudo leer.');
    addPreviewToWord(doc);
    zip.file('word/document.xml',new XMLSerializer().serializeToString(doc));
    const blob=await zip.generateAsync({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
    if(fileHandle){const writable=await fileHandle.createWritable();await writable.write(blob);await writable.close();toast('Documento Word guardado en la ubicación seleccionada.');}
    else{const link=document.createElement('a'),url=URL.createObjectURL(blob);link.href=url;link.download=suggestedName;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Documento descargado. Activa “Preguntar dónde guardar cada archivo” en el navegador para elegir la ubicación.');}
  }catch(error){if(error.name==='AbortError')return;console.error(error);toast('No se pudo generar el documento Word.');}
}
function renderDocuments(){const now=new Date();const count=documents.filter(d=>{const x=new Date(d.date);return x.getFullYear()===now.getFullYear()&&x.getMonth()===now.getMonth()}).length;$('#monthCount').textContent=String(count).padStart(2,'0');$('#templateCount').textContent='03';$('#emptyState').hidden=documents.length>0;$('#recentRows').innerHTML=documents.map(d=>`<tr><td><span class="table-file"><span class="table-file-icon"><i data-lucide="file-text"></i></span><span><strong>${esc(d.filename)}</strong><small>${esc(d.title)}${d.values.invoicePaid?' · Factura pagada':''}${d.values.previousMonthBilled?.some(Boolean)?' · Meses anteriores ya facturados':''}</small></span></span></td><td>${esc(d.values.recipient)}</td><td>${dateText(d.date.slice(0,10))}</td><td><span class="status-pill"><span></span> Listo</span></td><td><button class="row-menu" data-doc-id="${d.id}" aria-label="Abrir documento"><i data-lucide="arrow-up-right"></i></button></td></tr>`).join('');if(window.lucide)lucide.createIcons()}
function closeForm(){$('#modalBackdrop').hidden=true;document.body.classList.remove('modal-open')}
function saveDocument(closePreview=false){if(!lastDocument)return;saveMemoText();const i=documents.findIndex(d=>d.filename===lastDocument.filename&&d.template===lastDocument.template&&!!d.values.invoicePaid===!!lastDocument.values.invoicePaid&&JSON.stringify(d.values.previousMonthBilled||[])===JSON.stringify(lastDocument.values.previousMonthBilled||[]));if(i>=0)documents.splice(i,1);documents.unshift(lastDocument);documents=documents.slice(0,20);try{localStorage.setItem('memo.documents',JSON.stringify(documents))}catch{}renderDocuments();if(closePreview){$('#previewBackdrop').hidden=true;document.body.classList.remove('modal-open')}toast('Memorándum guardado en el historial.')}
function showSaved(doc){lastDocument=doc;activeTemplate=[TEMPLATE,TWO_MONTH_TEMPLATE,DUPLICATE_INVOICE_TEMPLATE].find(t=>t.id===doc.template)||TEMPLATE;$('#previewTitle').textContent=`${doc.filename} · ${doc.title}`;$('#memoPage').innerHTML=memoHTML(doc.values,doc.calculations);if(doc.customBody){const body=memoBodyParagraph();if(body)body.textContent=doc.customBody}addPaidNotice(!!doc.values.invoicePaid);addBilledMonthsNotice(doc.calculations);addJointAmountNotice(doc);$('#previewBackdrop').hidden=false}
document.addEventListener('DOMContentLoaded',()=>{
  $('#formFields').addEventListener('click',event=>{const add=event.target.closest('[data-add-previous-month]'),remove=event.target.closest('[data-remove-previous-month]');if(!add&&!remove)return;const data=currentValues(),values=data.previousMonths,flags=data.previousMonthBilled;if(add){values.unshift('');flags.unshift(false)}else if(values.length>1){values.splice(Number(remove.dataset.removePreviousMonth),1);flags.splice(Number(remove.dataset.removePreviousMonth),1)}renderPreviousMonthFields(values,{...data,previousMonthBilled:flags});refreshCalculations()});
  try{documents=JSON.parse(localStorage.getItem('memo.documents')||'[]');documents=documents.map(d=>{const legacyPaid=d.template==='consumo-doble-pagado';if(legacyPaid||d.template==='consumo-doble-sin-pago'){d.template=TEMPLATE.id;d.title=TEMPLATE.title;d.kind=TEMPLATE.kind;d.values=Object.assign({},d.values,{invoicePaid:legacyPaid||!!d.values.invoicePaid})}return d});localStorage.removeItem('memo.templates')}catch{documents=[]}
  documents=documents.map(d=>{if(d.template===TWO_MONTH_TEMPLATE.id){if(!Array.isArray(d.values.previousMonths))d.values.previousMonths=[d.values.previousKilos??''];if(!Array.isArray(d.values.previousMonthBilled))d.values.previousMonthBilled=d.values.previousMonths.map(()=>!!d.values.previousMonthsBilled);d.calculations=calculateTwoMonths(d.values)}return d});
  drawTemplate();renderDocuments();$('#newDocument').addEventListener('click',()=>openForm());$('#templateGrid').addEventListener('click',event=>{const card=event.target.closest('[data-template]');if(card)openForm(null,[TEMPLATE,TWO_MONTH_TEMPLATE,DUPLICATE_INVOICE_TEMPLATE].find(t=>t.id===card.dataset.template)||TEMPLATE)});$('#closeModal').addEventListener('click',closeForm);$('#cancelModal').addEventListener('click',closeForm);$('#modalBackdrop').addEventListener('click',e=>{if(e.target===$('#modalBackdrop'))closeForm()});$('#documentForm').addEventListener('submit',e=>{e.preventDefault();if(validate())preview()});$('#closePreview').addEventListener('click',()=>{saveMemoText();$('#previewBackdrop').hidden=true;document.body.classList.remove('modal-open')});$('#previewBackdrop').addEventListener('click',e=>{if(e.target===$('#previewBackdrop'))$('#closePreview').click()});$('#editMemoText').addEventListener('click',toggleMemoText);$('#editDocument').addEventListener('click',()=>{saveMemoText();$('#previewBackdrop').hidden=true;openForm(lastDocument)});$('#downloadDocx').addEventListener('click',downloadWord);$('#printDocument').addEventListener('click',()=>{saveDocument();setTimeout(()=>window.print(),120)});$('#templatesNav').addEventListener('click',()=>$('#templateSection').scrollIntoView({behavior:'smooth'}));$('#historyNav').addEventListener('click',()=>$('#recentSection').scrollIntoView({behavior:'smooth'}));$('#recentRows').addEventListener('click',e=>{const b=e.target.closest('[data-doc-id]');const d=documents.find(x=>String(x.id)===b?.dataset.docId);if(d)showSaved(d)});$('#settingsNav').addEventListener('click',()=>toast('La configuración del espacio estará disponible próximamente.'));document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(!$('#previewBackdrop').hidden)$('#closePreview').click();else if(!$('#modalBackdrop').hidden)closeForm()}});if(window.lucide)lucide.createIcons();
});
