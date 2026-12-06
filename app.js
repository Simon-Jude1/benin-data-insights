const DATA_URL = "data/prix_demo.csv";
let observations = [];
let trendChart = null;
let productChart = null;
const money = value => new Intl.NumberFormat("fr-FR", {maximumFractionDigits: 0}).format(Math.round(value)) + " FCFA";
const monthLabel = value => {
  const [year, month] = value.split("-");
  const names = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
  return `${names[Number(month)-1] || month} ${year}`;
};
const clean = value => String(value ?? "").trim();
function parseCSV(text) {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter(line => line.trim());
  if (!lines.length) throw new Error("Le fichier est vide.");
  const delimiter = (lines[0].match(/;/g) || []).length > (lines[0].match(/,/g) || []).length ? ";" : ",";
  const split = line => {
    const out=[]; let cell="", quoted=false;
    for(let i=0;i<line.length;i++){
      const ch=line[i];
      if(ch === '"' && line[i+1] === '"' && quoted){cell+='"';i++;}
      else if(ch === '"') quoted=!quoted;
      else if(ch === delimiter && !quoted){out.push(cell.trim());cell="";}
      else cell+=ch;
    }
    out.push(cell.trim()); return out;
  };
  const headers=split(lines[0]).map(h=>h.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/\s+/g,"_"));
  const required=["date","produit","marche","prix_fcfa"];
  const indexes=required.map(k=>headers.indexOf(k));
  if(indexes.some(i=>i<0)) throw new Error("Colonnes requises : date, produit, marche, prix_fcfa.");
  const rows=[];
  for(let i=1;i<lines.length;i++){
    const cells=split(lines[i]);
    const date=clean(cells[indexes[0]]), product=clean(cells[indexes[1]]), market=clean(cells[indexes[2]]);
    const price=Number(clean(cells[indexes[3]]).replace(/\s/g,"").replace(",","."));
    if(date && product && market && Number.isFinite(price) && price>0) rows.push({date, produit:product, marche:market, prix_fcfa:price});
  }
  if(!rows.length) throw new Error("Aucune ligne valide trouvée. Vérifie les dates et les prix.");
  return rows;
}
function uniqueValues(key){return [...new Set(observations.map(d=>d[key]))].sort((a,b)=>a.localeCompare(b,"fr"));}
function fillSelect(id, values, firstLabel, includeAll=false){
  const select=document.getElementById(id); const previous=select.value;
  select.innerHTML="";
  if(includeAll){const opt=document.createElement("option");opt.value="Tous";opt.textContent=firstLabel;select.appendChild(opt);}
  values.forEach(value=>{const opt=document.createElement("option");opt.value=value;opt.textContent=value;select.appendChild(opt);});
  if([...select.options].some(o=>o.value===previous))select.value=previous;
}
function selectedRows(){
  const market=document.getElementById("market-filter").value;
  const product=document.getElementById("product-filter").value;
  return observations.filter(d=>(market==="Tous"||d.marche===market)&&(product==="Tous"||d.produit===product));
}
function average(rows){return rows.length?rows.reduce((s,d)=>s+d.prix_fcfa,0)/rows.length:0;}
function groupAverage(rows,key){
  const groups={};
  rows.forEach(d=>{(groups[d[key]]??=[]).push(d.prix_fcfa);});
  return Object.fromEntries(Object.entries(groups).map(([k,v])=>[k,v.reduce((a,b)=>a+b,0)/v.length]));
}
function renderKPIs(rows){
  document.getElementById("avg-price").textContent=rows.length?money(average(rows)):"—";
  const groups=groupAverage(rows,"produit"), entries=Object.entries(groups).sort((a,b)=>a[1]-b[1]);
  document.getElementById("highest-product").textContent=entries.length?entries.at(-1)[0]:"—";
  document.getElementById("highest-price").textContent=entries.length?money(entries.at(-1)[1]):"Aucune donnée";
  document.getElementById("lowest-product").textContent=entries.length?entries[0][0]:"—";
  document.getElementById("lowest-price").textContent=entries.length?money(entries[0][1]):"Aucune donnée";
  document.getElementById("observation-count").textContent=rows.length.toLocaleString("fr-FR");
}
function renderTable(rows){
  const body=document.getElementById("data-table");body.innerHTML="";
  [...rows].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,8).forEach(d=>{
    const tr=document.createElement("tr");
    [d.date,d.produit,d.marche,money(d.prix_fcfa)].forEach((v,i)=>{const td=document.createElement("td");td.textContent=v;if(i===3)td.className="right";tr.appendChild(td);});
    body.appendChild(tr);
  });
  document.getElementById("table-count").textContent=`${rows.length} lignes au total`;
}
function renderCharts(rows){
  const monthly={};rows.forEach(d=>{const key=d.date.slice(0,7);(monthly[key]??=[]).push(d.prix_fcfa);});
  const labels=Object.keys(monthly).sort();
  const trendData=labels.map(k=>average(monthly[k]));
  const ctx=document.getElementById("trendChart");
  if(trendChart)trendChart.destroy();
  trendChart=new Chart(ctx,{type:"line",data:{labels:labels.map(monthLabel),datasets:[{label:"Prix moyen",data:trendData,borderColor:"#176b52",backgroundColor:"rgba(23,107,82,.10)",fill:true,tension:.35,borderWidth:2.5,pointRadius:3,pointBackgroundColor:"#176b52"}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false},tooltip:{callbacks:{label:c=>money(c.raw)}}},scales:{x:{grid:{display:false},ticks:{color:"#9aa49f",font:{size:9}}},y:{beginAtZero:false,grid:{color:"#edf1ee"},ticks:{color:"#9aa49f",font:{size:9},callback:v=>money(v)}}}}});
  const products=groupAverage(rows,"produit");const productNames=Object.keys(products).sort((a,b)=>products[b]-products[a]);
  if(productChart)productChart.destroy();
  productChart=new Chart(document.getElementById("productChart"),{type:"bar",data:{labels:productNames,datasets:[{data:productNames.map(p=>products[p]),backgroundColor:["#176b52","#76a98e","#e6a15e","#9bacc0","#b4c6b9","#c4a7a0"],borderRadius:5,maxBarThickness:34}]},options:{indexAxis:"y",responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false},tooltip:{callbacks:{label:c=>money(c.raw)}}},scales:{x:{grid:{color:"#edf1ee"},ticks:{color:"#9aa49f",font:{size:9}}},y:{grid:{display:false},ticks:{color:"#64736c",font:{size:10}}}}}});
}
function refresh(){
  const rows=selectedRows();renderKPIs(rows);renderTable(rows);renderCharts(rows);
}
function linearRegression(rows){
  const sorted=[...rows].sort((a,b)=>a.date.localeCompare(b.date));
  const monthly={};sorted.forEach(d=>{const k=d.date.slice(0,7);(monthly[k]??=[]).push(d.prix_fcfa);});
  const points=Object.keys(monthly).sort().map((k,i)=>({x:i,y:average(monthly[k]),month:k}));
  if(points.length<2)throw new Error("Il faut au moins deux mois distincts de données pour calculer une tendance.");
  const n=points.length,meanX=points.reduce((s,p)=>s+p.x,0)/n,meanY=points.reduce((s,p)=>s+p.y,0)/n;
  const numerator=points.reduce((s,p)=>s+(p.x-meanX)*(p.y-meanY),0);
  const denominator=points.reduce((s,p)=>s+(p.x-meanX)**2,0);
  const slope=denominator?numerator/denominator:0,intercept=meanY-slope*meanX;
  return {points,slope,intercept,predict:x=>Math.max(0,intercept+slope*x)};
}
function addMonths(ym,amount){
  const [y,m]=ym.split("-").map(Number);const date=new Date(y,m-1+amount,1);
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}`;
}
function runForecast(){
  const product=document.getElementById("forecast-product").value,market=document.getElementById("forecast-market").value;
  const rows=observations.filter(d=>d.produit===product&&d.marche===market);
  try{
    const model=linearRegression(rows),last=model.points.length-1;
    const future=[1,2,3].map(step=>({month:addMonths(model.points.at(-1).month,step),price:model.predict(last+step)}));
    document.getElementById("forecast-empty").hidden=true;document.getElementById("forecast-output").hidden=false;
    document.getElementById("next-price").textContent=money(future[0].price);
    document.getElementById("forecast-caption").textContent=`${product} · ${market} · ${monthLabel(future[0].month)}`;
    document.getElementById("prediction-list").innerHTML=future.map(item=>`<div class="prediction-item"><span>${monthLabel(item.month)}</span><strong>${money(item.price)}</strong></div>`).join("");
    const direction=model.slope>0.5?"à la hausse":model.slope<-.5?"à la baisse":"globalement stable";
    document.getElementById("method-note").textContent=`Tendance estimée : ${direction} (variation moyenne d'environ ${money(Math.abs(model.slope))} par mois). Modèle linéaire calculé sur ${model.points.length} mois. Les variations saisonnières, les chocs et d'autres facteurs ne sont pas pris en compte.`;
  }catch(error){document.getElementById("upload-message").textContent=error.message;}
}
function init(){
  document.getElementById("today-label").textContent=new Intl.DateTimeFormat("fr-FR",{month:"long",year:"numeric"}).format(new Date());
  fetch(DATA_URL).then(r=>{if(!r.ok)throw new Error("Impossible de charger le CSV");return r.text();}).then(text=>{
    observations=parseCSV(text);populateFilters();refresh();
  }).catch(err=>{document.getElementById("upload-message").textContent="Chargement du fichier de démonstration impossible. Vérifie que le dossier data est bien présent. "+err.message;});
}
function populateFilters(){
  fillSelect("market-filter",uniqueValues("marche"),"Tous les marchés",true);
  fillSelect("product-filter",uniqueValues("produit"),"Tous les produits",true);
  fillSelect("forecast-product",uniqueValues("produit"),"");
  fillSelect("forecast-market",uniqueValues("marche"),"");
}
document.getElementById("market-filter").addEventListener("change",refresh);
document.getElementById("product-filter").addEventListener("change",refresh);
document.getElementById("forecast-button").addEventListener("click",runForecast);
document.getElementById("csv-file").addEventListener("change",async event=>{
  const file=event.target.files[0];if(!file)return;
  const message=document.getElementById("upload-message");
  try{
    const text=await file.text();const rows=parseCSV(text);
    observations=rows;populateFilters();refresh();
    message.textContent=`✓ ${rows.length} observations importées. Les analyses utilisent maintenant ton fichier.`;
  }catch(error){message.textContent="Erreur : "+error.message;}
  event.target.value="";
});
init();
