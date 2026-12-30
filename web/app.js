'use strict';
const $ = id => document.getElementById(id);
const number = n => new Intl.NumberFormat('en-IN',{maximumFractionDigits:0}).format(n);
const money = n => `₹${number(n)}`;
const compact = n => new Intl.NumberFormat('en-IN',{notation:'compact',maximumFractionDigits:1}).format(n);
const escape = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let data=[],tab='Overview';
const metric = name => data.filter(r=>r.metric===name);
const ranked = name => metric(name).sort((a,b)=>b.value-a.value);
const daily = () => metric('DAY').sort((a,b)=>a.name.localeCompare(b.name)).map((r,i,rows)=>({...r,change:i?(r.value/rows[i-1].value-1)*100:null}));
function bars(rows,currency=true){
 if(!rows.length)return '<p class="empty">No categories selected. Select a category to show revenue.</p>';
 const max=Math.max(...rows.map(r=>Math.abs(r.value)),1);
 return rows.map(r=>`<div class="bar-row"><span class="bar-label">${escape(r.name)}</span><div class="bar-track"><div class="bar-fill" style="width:${Math.abs(r.value)/max*100}%;${r.value<0?'background:#d97706':''}"></div></div><span class="bar-value" title="${currency?money(r.value):number(r.value)}">${currency?'₹':''}${compact(r.value)}</span></div>`).join('');
}
function line(rows){
 if(!rows.length)return '<p class="empty">No data in this date range. Adjust the dates to see daily sales.</p>';
 const w=850,h=250,left=65,right=20,top=18,bottom=38,max=Math.max(...rows.map(r=>r.value),1)*1.08;
 const x=i=>left+(w-left-right)*(rows.length===1?.5:i/(rows.length-1));
 const y=v=>h-bottom-(h-top-bottom)*v/max;
 const points=rows.map((r,i)=>`${x(i)},${y(r.value)}`).join(' ');
 let grid='';for(let i=0;i<5;i++){const value=max*i/4;grid+=`<line x1="${left}" x2="${w-right}" y1="${y(value)}" y2="${y(value)}" stroke="#e8eff3"/><text x="${left-10}" y="${y(value)+4}" text-anchor="end">${compact(value)}</text>`;}
 const marks=rows.map((r,i)=>`<circle cx="${x(i)}" cy="${y(r.value)}" r="4" fill="#176b87"><title>${escape(r.name)}: ${money(r.value)}</title></circle>${i%Math.max(1,Math.ceil(rows.length/8))===0?`<text x="${x(i)}" y="${h-10}" text-anchor="middle">${escape(r.name.length===10?r.name.slice(5):r.name+':00')}</text>`:''}`).join('');
 return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Revenue chart with ${rows.length} data points"><title>Revenue in INR</title>${grid}<polygon points="${x(0)},${h-bottom} ${points} ${x(rows.length-1)},${h-bottom}" fill="#eaf4f7"/><polyline points="${points}" fill="none" stroke="#176b87" stroke-width="2.5"/>${marks}</svg>`;
}
function card(title,subtitle,body){return `<section class="card"><h2>${title}</h2><p class="card-sub">${subtitle}</p>${body}</section>`;}
function table(rows,currency=true,changes=false){return `<div class="table-wrap"><table><thead><tr><th>${changes?'Date':'Name'}</th><th>${currency?'Revenue (INR)':'Units sold'}</th>${changes?'<th>Daily change</th>':''}</tr></thead><tbody>${rows.map(r=>`<tr><td>${escape(r.name)}</td><td>${currency?money(r.value):number(r.value)}</td>${changes?`<td>${r.change===null?'—':r.change.toFixed(2)+'%'}</td>`:''}</tr>`).join('')}</tbody></table></div>`;}
const downloadButton=(id,label)=>`<button class="download" data-download="${id}">${label}</button>`;
function render(){
 const top=Number($('top').value);$('top-value').textContent=top;
 const days=daily(),filtered=days.filter(r=>r.name>=$('start').value&&r.name<=$('end').value);
 const alerts=days.filter(r=>r.change!==null&&r.change<=-10);
 const selected=[...document.querySelectorAll('#categories input:checked')].map(e=>e.value);
 const stores=ranked('STORE'),products=ranked('PRODUCT'),revenues=ranked('PRODUCT_REVENUE');
 const total=metric('TOTAL'),revenue=total.find(r=>r.name==='Revenue').value,transactions=total.find(r=>r.name==='Transactions').value;
 $('metrics').innerHTML=[['Total revenue',`₹${compact(revenue)}`,money(revenue)],['Transactions',number(transactions),'Across all retail stores'],['Average transaction',money(revenue/transactions),'Revenue per transaction'],['Sales drop alerts',alerts.length,'Daily decline of 10% or more']].map(([label,value,note])=>`<article class="metric"><div class="metric-label">${label}</div><div class="metric-value">${value}</div><div class="metric-note">${note}</div></article>`).join('');
 $('status').textContent=$('start').value>$('end').value?'The start date must be on or before the end date.':'';
 const dailyCard=card('Daily sales','Revenue across the selected dates',line(filtered));
 if(tab==='Overview')$('content').innerHTML=`<div class="grid">${card('Revenue by category','Selected categories · INR',bars(ranked('CATEGORY').filter(r=>selected.includes(r.name))))}${card('Top stores by revenue',`Top ${Math.min(top,stores.length)} stores · INR`,bars(stores.slice(0,top)))}</div>${dailyCard}`;
 if(tab==='Trends')$('content').innerHTML=card('Revenue by hour of day','All dates · 24-hour clock',line(metric('HOUR').sort((a,b)=>a.name.localeCompare(b.name))))+dailyCard+card('Daily sales performance','Change compared with the previous day in the full dataset',filtered.length?table(filtered,true,true):'<p class="empty">No daily data in this date range.</p>');
 if(tab==='Stores')$('content').innerHTML=`<div class="grid">${card('Top stores',`Highest revenue · Top ${top}`,table(stores.slice(0,top))+downloadButton('stores','Download top stores CSV'))}${card('Bottom stores',`Lowest revenue · Bottom ${top}`,table([...stores].reverse().slice(0,top)))}</div>`;
 if(tab==='Products')$('content').innerHTML=`<div class="grid">${card('Top products by units sold','Best-selling products',bars(products.slice(0,top),false)+table(products.slice(0,top),false))}${card('Top products by revenue','Revenue contribution · INR',bars(revenues.slice(0,top))+table(revenues.slice(0,top)))}</div>`;
 if(tab==='Alerts')$('content').innerHTML=card('Daily sales drop alerts','Daily revenue declines of 10% or more · Full dataset',alerts.length?table(alerts,true,true)+downloadButton('alerts','Download alerts CSV'):'<div class="success">No daily sales drop of 10% or more detected.</div>');
 document.querySelectorAll('[data-download]').forEach(button=>button.addEventListener('click',()=>{
 const isAlert=button.dataset.download==='alerts',rows=isAlert?alerts:stores.slice(0,top);
 const quote=v=>'"'+String(v).replaceAll('"','""')+'"';
 const csv=[isAlert?['Date','Value','Change_Percent']:['Metric','Name','Value'],...rows.map(r=>isAlert?[r.name,r.value,r.change]:[r.metric,r.name,r.value])].map(row=>row.map(quote).join(',')).join('\r\n');
 const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=isAlert?'sales_alerts.csv':'top_stores.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }));
}
function reset(){const days=daily();$('top').value=10;for(const [id,value] of [['start',days[0].name],['end',days.at(-1).name]]){const input=$(id);input.min=days[0].name;input.max=days.at(-1).name;input.value=value;}document.querySelectorAll('#categories input').forEach(e=>e.checked=true);render();}
async function init(){try{const response=await fetch('data.json');if(!response.ok)throw new Error('Data unavailable');data=await response.json();if(!metric('DAY').length||!metric('TOTAL').length)throw new Error('Incomplete dataset');$('categories').innerHTML=ranked('CATEGORY').map(r=>`<label class="category"><input type="checkbox" value="${escape(r.name)}" checked>${escape(r.name)}</label>`).join('');const days=daily();$('period').textContent=`${days[0].name} — ${days.at(-1).name}`;reset();['top','start','end','categories'].forEach(id=>$(id).addEventListener('input',render));$('reset').addEventListener('click',reset);document.querySelectorAll('[data-tab]').forEach(button=>button.addEventListener('click',()=>{tab=button.dataset.tab;document.querySelectorAll('[data-tab]').forEach(b=>{b.classList.toggle('active',b===button);b.setAttribute('aria-pressed',b===button?'true':'false');});render();}));}catch(error){$('period').textContent='Data unavailable';$('status').textContent='Unable to load dashboard data. Refresh the page to try again.';console.error(error);}}
init();
