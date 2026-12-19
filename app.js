
'use strict'
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)]
const rows=EVIDENCE.rows,byID=Object.fromEntries(rows.map(r=>[r.row,r]))
const num=(n,k=2)=>(+n).toFixed(k),pp=n=>(+n>0?'+':'')+num(n),fmt=n=>(+n).toLocaleString('en-GB')
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const ic=(k,n=18)=>`<svg aria-hidden="true" width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${ICONS[k]||ICONS.CircleDot}</svg>`
const groups={
 A:['Other travellers','UsersRound','Can examples from other people help predict all eight trips?','1,033 people minus the examples · 3 repetitions','A complete example includes a person’s profile, eight trips and eight answers. Random selection samples the full pool. Coverage cycles through groups defined by area, age band, gender and micromobility use. Batches limit how many target people appear in each request.'],
 B:['City transfer','MapPin','Do examples travel from one area to another?','All remaining local respondents · 3 repetitions','Treat one area as the target. Share either all the complete surveys from both other areas or none. Vary local examples and the supply of target-area totals independently. The prompt uses batches of about 10% of the target area.'],
 C:['Personal history','UserRound','How much do a traveller’s own answers help?','300 travellers · 5,400 predictions per setting','Hold out a short and a long trip. Show zero, three or six of the other answers alongside 103 complete examples. Repeat with three question pairs and three sets of examples. The same 300 people appear throughout.'],
 D:['Shuffled answers','Shuffle','Does it matter which answer belongs to which trip?','300 travellers · first pair · 1,800 predictions','Keep each person’s six answers but shuffle which trips they belong to. This preserves their mode frequencies. Compare these results only with the first question pair and the same three donor draws.'],
 E:['Induced demand','TrendingUp','Can examples predict changes in weekly trips?','120 travellers · 4 questions each · exploratory','Estimate probabilities for ordered changes in trip frequency. Only 3 of 72 original batches were valid. A repair discarded impossible categories and rescaled the probabilities in 65 more. Four failures received the worst ranked probability score.'],
 F:['Choosing people','Users','Which completed surveys should we request?','1,033 travellers · repeated splits','Select local respondents at random, for demographic coverage, by disagreement between the language models or by statistical uncertainty. Use their full answers to predict the other half of the sample. With zero local examples, compare expected shares with and without calibration.'],
 G:['Choosing questions','ListChecks','Which three questions should we ask first?','300 travellers · two hidden trips','Compare random questions with questions selected by similarity in trip attributes or language model predictions. Train the statistical methods using both other areas. The zero and six answer settings serve as controls.'],
 H:['Local context','Map','Does a short note about local transport help?','300 travellers · 2,400 trips · 3 orders','Compare no note, a generic note, and local transport information. Predict all eight trips with or without examples from both other areas. This separate experiment uses 100 travellers per area. Eligible groups cover 68.66% of tasks.'],
 I:['Astra follow-up','Layers','Do results hold with different examples and trips?','300 travellers · first pair or all 9 combinations','The first comparison uses 600 choices and includes both Astra services. Only the Codex route was extended across all nine combinations, along with two ways to use history logit. The follow-up includes the original comparison.'],
 J:['Model design','BrainCircuit','Can AI help design a statistical model?','300 travellers · 1,800 choices per answer level','Each model chose three interactions from 18 candidates using variable definitions only. A logit model was fitted to human answers in two areas, then tested in the third. We also examined individual terms, pairs, votes and probability blends.'],
 K:['Robustness','Scale','Does the way we tune the model matter?','300 travellers · 1,800 choices per answer level','Tune the logit penalty by holding out an entire source area. Compare with a statistical search over candidate terms using a fixed penalty. The target area is held out of model fitting.'],
 P:['Calibration','SlidersHorizontal','If we match the totals, do the groups match too?','1,033 travellers · 8,264 choices','Pool three predictions from each small model per trip and add half a vote per mode. Iterative proportional fitting (IPF) rescales the probabilities until they sum to one per trip and reproduce each area’s mode totals. These six rows also appear in study F.']
}
const meta={accuracy_pct:['Accuracy','How often did the predicted mode match the recorded choice? Missing predictions count as errors.'],group_overlap_pct:['Group overlap','How closely do the shares of each mode match within age and micromobility-use groups? 100% is a perfect match.'],city_overlap_pct:['Area overlap','How close are the predicted and recorded mode shares for the whole area?'],valid_pct:['Valid output','The fraction of requested predictions that passed the format and validity checks.'],other_value:['Log loss','Lower values mean the model assigned more probability to the recorded answers.'],group_deviation_error_pp:['Gap error','Mean absolute error in how far each group’s shares depart from its area, in percentage points. Lower is better.']}
const methods={ 'Astra via Codex':'Astra · Codex','Astra via OpenRouter':'Astra · OpenRouter','Qwen3.5-35B-A3B':'Qwen3.5 35B','History logit, max':'History logit','Mode frequencies, max':'Mode frequency','Smoothed LLM votes':'LLM votes','Logit + LLM votes':'Hybrid logit','Personal logit + LLM votes':'Personal logit + votes','GPT-4.1 mini, repaired':'GPT mini · repaired','GPT-4.1 mini, raw':'GPT mini · raw'}
const name=r=>methods[r.method]||r.method
const metrics=['accuracy_pct','group_overlap_pct','city_overlap_pct','valid_pct','other_value','group_deviation_error_pp']
function value(r,m){
 if(r[m]===''||r[m]==null)return '—'
 if(m==='other_value')return num(r[m],['Log loss','Ranked probability score'].includes(r.other_measure)?4:2)+(r.other_measure.includes('%')?'%':'')
 return num(r[m])+(m.includes('_pp')?' pp':'%')
}
const settings={
 C:{own_answers:'6',format:'structured'},A:{examples:'103',selection:'random',request_size:'103',total_setting:'No'},B:{target:'Athens',examples:'0',other_cities:'No',total_setting:'No'},H:{other_cities:'Yes',format:'none'},P:{total_setting:'No'},D:{format:'structured'},E:{examples:'0',format:'No mode examples'},F:{examples:'15',other_cities:'Yes',selection:'coverage',total_setting:'No'},G:{own_answers:'3',selection:'Random'},I:{own_answers:'6',scope:'First pair'},J:{own_answers:'6',selection:'Penalty 0.01',total_setting:'No'},K:{own_answers:'6'}
}
let mode='C',s={...settings.C},metric='accuracy_pct',expanded=false,menu=false
const options={
 personal:[['structured','Numbers','Hash'],['wording','Wording','Type'],['visual','Survey cards','Image']],
 own:['0','3','6'],YN:[['No','No'],['Yes','Yes']]
}
const letters=Object.keys(groups).filter(x=>x!=='P')
const classify=r=>r.row[0]
const matches=(r,f)=>Object.keys(f).every(k=>r[k]===f[k])
const follow=r=>r.experiment==='I Repeated pairs'
const labRows=()=>{
 let rr=rows.filter(r=>classify(r)===mode)
 switch(mode){
 case 'C':
    rr=rows.filter(r=>(classify(r)==='C'||follow(r))&&r.own_answers===s.own_answers&&(!r.format||r.format===s.format))
    return rr.sort((a,b)=>rank(a)-rank(b))
 case 'D':return rr.filter(r=>!r.format||r.format===s.format)
 case 'A':return rr.filter(r=>matches(r,{...s,request_size:r.request_size?s.request_size:''}))
 case 'P':return rows.filter(r=>classify(r)==='F'&&r.examples==='0'&&r.total_setting===s.total_setting).reverse()
 case 'F':return rr.filter(r=>matches(r,s))
 case 'H':return rr.filter(r=>r.other_cities===s.other_cities&&(r.format===s.format||r.row>='H025'))
 case 'I':return rr.filter(r=>r.own_answers===s.own_answers&&follow(r)===(s.scope==='All pairs'))
 default:return rr.filter(r=>matches(r,s))
 }
}
function rank(r){let x=['Astra · Codex','GPT-4.1 mini','Qwen3.5 35B','History logit','Mode frequency','History logit, draw'].indexOf(name(r));return x<0?10:x}
function color(r){
 const a=r.method
 return a.includes('Astra')?(a.includes('Codex')?'teal':'blue'):a.includes('GPT')?'blue':a.includes('Qwen')?'orange':a.includes('votes')?'orange':a.includes('requenc')?'slate':a.includes('draw')?'slate':'purple'
}
const icons={teal:'Sparkles',blue:'BrainCircuit',orange:'Layers',slate:'ChartColumn',purple:'ChartSpline'}
const hero=()=>`<section class="hero"><div class="wrap banner"><div class="lead">
<div class="eyebrow"><i></i> PHOEBE &nbsp; / &nbsp; Travel survey research</div>
<h1>Can AI predict<br><em>how we travel?</em></h1>
<p>Choose what the model sees. Discover how well it predicts people’s travel choices.</p>
<div class="facts">${ic('UsersRound',17)}<span><b>1,033</b> travellers</span><i></i>${ic('MapPin',17)}<span><b>3</b> areas</span><i></i>${ic('Route',17)}<span><b>8,264</b> choices</span></div></div>
<img id="skyline" src="assets/journeys.png" alt="Illustration of the Parthenon, Valencia’s City of Arts and Sciences and a West Midlands canal, with a cyclist, pedestrians, bus and car."></div></section>`
const navm=['C','A','B','H','P']
function tabs(){
 const item=m=>`<button data-mode="${m}" aria-pressed="${m===mode}">${ic(groups[m][1],19)}${groups[m][0]}</button>`
 return `<div class="modes">${navm.map(item).join('')}<button id="more" aria-expanded="${menu}" class="${navm.includes(mode)?'':'extra'}">${ic('LayoutGrid')} ${navm.includes(mode)?'More tests':groups[mode][0]}${ic('ChevronDown',14)}</button></div>${menu?`<div id="more-menu">${letters.filter(x=>!navm.includes(x)).map(item).join('')}</div>`:''}`
}
function choice(key,title,choices,cls=''){
 return `<div class="choice ${cls}"><div class="lbl">${title}</div><div class="segments" role="group" aria-label="${title}">${choices.map(x=>{
 const [v,label,icon]=Array.isArray(x)?x:[x,x];return `<button data-key="${key}" data-val="${v}" aria-pressed="${s[key]===v}">${icon?ic(icon,17):''}${label}</button>`}).join('')}</div></div>`
}
const localCounts={'Athens':['0','35','70'],'Valencia':['0','37','75'],'West Midlands':['0','31','61']}
function tools(){
 const c=choice,y=options.YN,totals=c('total_setting','Supply local mode totals',y),outside=c('other_cities','Examples from both other areas',y)
 const personal=c('own_answers','Answers revealed per traveller',options.own)
 const reveal=+s.own_answers
 const format=c('format','Prompt format',options.personal,'types')
 const t=['CarFront','BusFront','Bike','CarFront','PersonStanding','BusFront']
 const tiles=`<div class="trips" aria-label="Illustration of eight questions">${Array.from({length:8},(_,i)=>i>=6?'<i class="unknown">?</i>':i<reveal?`<i class="shown">${ic(t[i],21)}</i>`:`<i class="ghost">${ic('EyeOff',16)}</i>`).join('')}</div><div class="smallkey"><span>${reveal} shown</span>${reveal!==6?`<span>${6-reveal} hidden</span>`:''}<span>2 to predict</span></div>`
 switch(mode){
 case 'C':return personal+tiles+format
 case 'A':return c('examples','Completed surveys',['0','52','103','207','517'])+(+s.examples?c('selection','How examples are selected',[['random','Random'],['coverage','Group coverage']]):'')+c('request_size','Travellers per request',['103','207','All'])+totals
 case 'B':return c('target','Target area',Object.keys(localCounts))+c('examples','Local examples',localCounts[s.target])+outside+totals
 case 'H':return outside+c('format','Transport note',[['none','None'],['generic','Generic'],['local','Local']])+`<p class="note">Local notes cover speed and frequency in Athens, comfort and fares in Valencia, and reliability in the West Midlands.</p>`
 case 'P':return c('total_setting','Match observed totals after prediction',[['No','Unadjusted'],['Yes','Calibrated']])+`<p class="note">Both small models voted on each trip. We adjusted the probabilities to match observed local totals using iterative proportional fitting (IPF).</p><a class="link" href="#findings">Who chose shared vehicles? ${ic('ArrowRight')}</a>`
 case 'I':return personal+c('scope','Question pairs and donor sets',['First pair','All pairs'])+`<p class="note">${s.scope==='First pair'?'One question pair and one set of complete surveys. Includes both Astra services.':'Three pairs × three sets of complete surveys. Only Astra via Codex and history logit were extended.'}</p>`
 case 'D':return format+`<p class="note">We mixed up which trips went with each person’s six answers. The number of times each mode was chosen stayed the same.</p>`
 case 'E':return c('examples','Trip-change examples',['0','52'])+c('format','Mode choice history',['No mode examples','With mode examples'])+`<p class="note">Four questions about changes in trip frequency. Repaired rows reuse the raw predictions. Only 3 of 72 raw batches passed validation.</p>`
 case 'F':return c('examples','Local surveys per fit',['5','15','30'])+outside+c('selection','Who provides examples?',['random','coverage','LLM disagreement',...(s.other_cities==='Yes'?['Logit uncertainty']:[])].map(v=>[v,v[0].toUpperCase()+v.slice(1)]),'grid2')+'<p class="note">Use Calibration for the six conditions without local examples.</p>'
 case 'G':return personal+(reveal===3?c('selection','Question selection',['Random','Trip similarity','LLM similarity']):'')+'<p class="note">Select three of the six available answers, or use none or all six. Models learn from the other two areas.</p>'
 case 'J':return personal+c('selection','Choose the penalty',[['Penalty 0.01','Fixed at 0.01'],['Grouped validation','By respondent']])+(s.selection==='Grouped validation'?c('total_setting','Calibrate to area totals',y):'')+'<p class="note">Language models only proposed terms. The bars score the fitted logit models. Expand the list to inspect individual terms and pairs.</p>'
 case 'K':return personal+`<p class="note">Tune the penalty by source area. The statistical screen uses a fixed penalty of 0.01. Open a row to check its settings.</p>`
 }
}

function insight(rr){
 const g=metric==='group_overlap_pct'
 if(mode==='C'){
 if(s.format!=='structured')return 'Only GPT-4.1 mini and Qwen saw wording and images. Neither format reliably improved their accuracy. Statistical models use the same inputs as before.'
 if(g)return 'With six answers, Astra reached 87.44% group overlap. History logit reached 84.20% by picking the most likely mode and 87.09% by drawing from the probabilities.'
 if(s.own_answers==='0')return 'Even with no personal answers, the models still see trip details and examples from 103 other travellers.'
 if(s.own_answers==='3')return 'The first three answers raised Astra’s accuracy by 13.46 percentage points. Three more added just 1.98 points.'
 return 'Six answers raised Astra’s accuracy by 15.44 percentage points. History logit still led by 4.15 points.'
 }
 if(mode==='B'){
 const find=b=>rows.find(r=>r.method==='GPT-4.1 mini'&&classify(r)==='B'&&matches(r,{...s,other_cities:b}))
 return `Adding both source areas changed GPT-4.1 mini’s ${meta[metric][0].toLowerCase()} in ${s.target==='West Midlands'?'the ':''}${s.target} by ${pp(find('Yes')[metric]-find('No')[metric])} percentage points.`
 }
 return {A:'The test population shrinks as more completed surveys are shown. Compare methods within the same setting. Models labelled “draw” sample a mode from their probabilities.',D:'The two smallest models responded differently to shuffling. The evidence that they used the link between a trip and its answer was mixed.',E:'Lower ranked probability scores are better. Adding mode examples helped mainly when no trip-change examples were available. Treat this small pilot cautiously.',F:'Selecting people by model disagreement did not outperform demographic coverage at a budget of 15 local surveys.',G:'With three answers, personal logit reached 53.78% accuracy with random selection, 52.78% with trip similarity and 53.50% with model similarity.',H:'None of the four services reliably improved accuracy with a local note compared with a generic one. Controls ignore notes.',I:'The first pair is exploratory. The repeated test reuses it and covers eight more combinations. Only the repeated test supports the main Astra comparison.',J:'Both Astra services suggested letting time and cost vary with trip length. A statistical search independently selected the same two interactions.',K:'Choice of penalty mattered. In the paper, changing the penalty shifted plain logit’s loss more than adding Astra’s suggested terms.',P:'Matching area totals can still hide differences between groups. Check the West Midlands example in Key findings.'}[mode]
}
function lab(){
 const g=groups[mode],rr=labRows(),shown=expanded?rr:rr.slice(0,5)
 const available=mode==='E'?['other_value','accuracy_pct','valid_pct']:['J','F','K'].includes(mode)?['other_value','accuracy_pct','group_overlap_pct']:mode==='G'?['accuracy_pct','other_value']:mode==='P'?['accuracy_pct','group_overlap_pct','city_overlap_pct']:['accuracy_pct','group_overlap_pct']
 const mlabel=m=>m==='other_value'?(mode==='E'?'Ranked score':mode==='G'?'Switching':'Log loss'):meta[m][0]
 if(!available.includes(metric))metric=available[0]
 const help=metric==='other_value'?(mode==='E'?'Lower is better. Errors count more when predictions are further from the observed category.':mode==='G'?'Fraction of pairs where predicted modes differ. People switched on 61.44% of pairs.':meta.other_value[1]):mode==='E'&&metric==='accuracy_pct'?'How often did the most likely trip-change category match the response?':meta[metric][1]
 const denom=metric==='other_value'&&mode!=='G'?Math.max(1,...rr.map(r=>+r[metric])):100
 const label=mode==='C'||mode==='I'||mode==='G'?'What does the model see?':g[0]
 const subtitle=['A','B'].includes(mode)?`${fmt(rr[0].people_per_test)} target travellers · 3 repetitions`:mode==='I'&&s.scope==='All pairs'?'300 travellers · 5,400 predictions per setting':mode==='I'?'300 travellers · 600 predictions per setting':g[3]
 $('#board').innerHTML=`${tabs()}<div class="workspace"><div class="setup"><div class="headline"><h2>${label}</h2><button class="plain" id="reset" title="Reset setup" aria-label="Reset setup">${ic('RotateCcw',17)}</button></div>
 ${tools()}<button id="preview" class="link">${ic(['P','D','F','G','K'].includes(mode)?'BookOpen':'Code',18)}${['P','D','F','G','K'].includes(mode)?'How it works':'View prompt'} ${ic('ArrowUpRight',15)}</button></div>
 <div class="compare"><div class="headline"><h2>Model comparison</h2><div class="metrics" role="group" aria-label="Select score">${available.map(m=>`<button data-metric="${m}" aria-pressed="${metric===m}">${mlabel(m)}</button>`).join('')}</div></div>
 <div class="explain">${subtitle}<button class="plain" data-help="score" aria-label="How is this measured?" title="${help}">${ic('Info',15)}</button></div>
 <div class="barlist" aria-live="polite">${shown.map(r=>`<button data-id="${r.row}" class="barrow ${color(r)}" title="Inspect ${r.row} · ${r.method}"><span class="model"><i>${ic(icons[color(r)],16)}</i><span>${name(r)}</span></span><span class="track"><i style="width:${Math.min(100,+r[metric]*100/denom)}%"></i></span><strong>${value(r,metric)}</strong>${ic('ChevronRight',15)}</button>`).join('')}</div>
 ${rr.length>5?`<button class="link expand" id="expand">${expanded?'Show fewer methods':'Show all '+rr.length+' methods'} ${ic(expanded?'ArrowUp':'ChevronDown',15)}</button>`:''}
 <div class="insight">${ic('Lightbulb',20)}<span>${insight(rr)}</span></div></div></div>`
 $('#below').innerHTML=`<div class="below"><span>${ic('Database',15)} Recorded results · No live model calls</span><button class="link" data-library="${mode==='P'?'F':mode}">Open study ${mode==='P'?'F':mode} in the library ${ic('ArrowRight',17)}</button></div>
 <div class="deep"><div><div class="eyebrow">${ic('FlaskConical')} Experiment ${mode==='P'?'F':mode}</div><h2>${g[2]}</h2><p>${g[4]}</p></div><div><h3>Reading the chart</h3><p>${help} Select any bar for its full results and source.</p><a class="link" href="#study">Read the study guide ${ic('ArrowRight',15)}</a></div></div>`
 $('#below').insertAdjacentHTML('beforeend',across())
 $('[data-help]').onclick=()=>openModal('Reading the scores',`<h3>${mlabel(metric)}</h3><p>${help}</p><p>${g[4]}</p><p>${subtitle}. ${['A','B'].includes(mode)?'Some controls ignore the totals even when provided.':''}</p><a href="#study" class="link">See all definitions ${ic('ArrowRight')}</a>`)
}
function across(){
 const [dimension,keys,title]=({
 C:['own_answers',['0','3','6'],'Personal answers shown'],
 A:['request_size',['103','207','All'],'Travellers per request'],
 B:['other_cities',['No','Yes'],'Examples from other areas'],
 D:['shuffle',['Linked','Shuffled'],'Answers linked to the right trips'],
 E:['format',['No mode examples','With mode examples'],'Mode choice context'],
 F:['examples',['5','15','30'],'Local surveys per fit'],
 G:['selection',['Random','Trip similarity','LLM similarity'],'Asking for three answers'],
 H:['format',['none','generic','local'],'Type of transport note'],
 I:['own_answers',['0','3','6'],'Personal answers shown'],
 J:['own_answers',['0','3','6'],'Personal answers shown'],
 K:['own_answers',['0','3','6'],'Personal answers shown'],
 P:['total_setting',['No','Yes'],'Calibrated to observed totals']
 })[mode]
 const m=mode==='D'?'accuracy_pct':metric
 const measure=m==='other_value'?(mode==='G'?'Switching (%)':mode==='E'?'Ranked probability score':'Log loss'):meta[m][0]
 const saved=s
 const variants=keys.map(v=>{
   s={...saved,[dimension]:v}
   if(mode==='G')s.own_answers='3'
   return labRows()
 })
 s=saved
 const ref=mode==='G'?variants[0]:labRows()
 const lines=ref.map(r=>{
   if(mode==='A'&&!r.request_size)return ''
   const matches=variants.map((rr,j)=>mode==='D'&&!j?{...r,accuracy_pct:r.linked_accuracy_pct}:rr.find(a=>a.method===r.method&&a.format===(dimension==='format'?keys[j]:r.format)))
   if(matches.some(a=>!a))return ''
   const delta=matches.at(-1)[m]-matches[0][m],loss=m==='other_value'&&mode!=='G'
   const diff=(loss?(delta>0?'+':'')+num(delta,4):pp(delta)+' pp')
   return '<tr><td>'+name(r)+'</td>'+matches.map((a,j)=>'<td class="'+(keys[j]===s[dimension]||mode==='D'&&j?'chosen':'')+'">'+value(a,m)+'</td>').join('')+'<td>'+diff+'</td></tr>'
 }).join('')
 const caption=mode==='G'?'This comparison always uses three answers.':mode==='D'?'Both columns use the first trip pair and three example draws. Linked scores come from personal_mc/control.csv.':mode==='A'?'Only the two language models were batched.':'All other settings are held constant within each row.'
 return `<div class="matched sheet"><div class="kicker">${ic('GitCompareArrows')} Side by side</div><h2>${title}</h2><p>${measure} · ${caption} Change compares the last column of scores with the first. ${m==='other_value'&&mode!=='G'?'Lower is better.':'pp = percentage points.'}</p><div class="scroll"><table><thead><tr><th>Method</th>${keys.map(k=>'<th>'+k[0].toUpperCase()+k.slice(1)+'</th>').join('')}<th>Change</th></tr></thead><tbody>${lines}</tbody></table></div></div>`
}
function setMode(m){
 mode=m;s={...settings[m]};metric=['P','B'].includes(m)?'group_overlap_pct':['J','K','E'].includes(m)?'other_value':'accuracy_pct'
 if(m==='B')metric='accuracy_pct'
 menu=expanded=false;lab()
}
function adapt(key,val){
 s[key]=val
 if(mode==='A'&&key==='examples')s.selection=val==='0'?'none':s.selection==='none'?'random':s.selection
 if(mode==='B'&&key==='target')s.examples='0'
 if(mode==='F'&&s.other_cities==='No'&&s.selection==='Logit uncertainty')s.selection='coverage'
 if(mode==='G'&&key==='own_answers')s.selection=({'0':'None','3':'Random','6':'All six'})[val]
 if(mode==='J'&&s.selection==='Penalty 0.01')s.total_setting='No'
 expanded=false;lab()
}
function promptView(){
 const g=groups[mode],no=['D','F','G','K','P'].includes(mode),n=+s.own_answers
 const personal=['C','I'].includes(mode),terms=mode==='J'
 const sample=personal?`<div class="sample"><b>Illustrative traveller</b> · age 25–34 · Athens · current user<br>Trip 1 to 8, simplified for display<div class="mini-cards">${['Car','Bus','Walk','Car','Walk','Bus','?','?'].map((a,i)=>`<span class="${i>=6?'score':i>=n?'dim':''}">${i>=6?'?':i<n?a:'—'}</span>`).join('')}</div>Predict the last two trips here. The real test rotated the held-out pair.</div>`:''
 const instruction=personal?'Predict how each person answered two hidden travel survey questions. Predict actual choices, not recommendations.':terms?'Choose three additional utility interactions for a penalised multinomial logit predicting actual stated travel choices in a previously unseen European city.':mode==='E'?'Estimate probabilities for how the number of weekly trips changes under each scenario.':'Reconstruct missing stated-preference travel choices for the requested survey respondents.'
 const f={visual:'Trip numbers, local wording, option order and original questionnaire images.',wording:'Trip numbers, original local wording and the order of options.',structured:'Trip attributes in numeric columns for cost, access, time and relative risk.'}
 const txt=personal?`Use 103 complete surveys and ${n} known choices for each target person. ${f[s.format||'structured']} Return two mode digits per person, short trip first.`:terms?'Select three distinct terms from 18 candidates by name. No respondent answers are shown. Fit and score the resulting specification separately.':mode==='E'?`${s.examples} complete trip-change surveys. ${s.format}. Return a probability vector for each question.`:mode==='H'?`${s.other_cities==='Yes'?'Examples from both source areas.':'No examples.'} ${s.format==='none'?'No transport note.':s.format==='local'?'Area-specific transport note.':'Generic transport note.'} Predict eight choices for each of 100 people per target area.`:`Use ${s.examples} ${mode==='B'?'local':s.selection==='none'?'':s.selection==='random'?'randomly chosen':'demographically selected'} complete surveys. ${mode==='B'?`Target area: ${s.target}. ${s.other_cities==='Yes'?'Include both other areas in full.':'No other areas.'}`:''} ${s.total_setting==='Yes'?'Include observed totals and the counts left for the remaining travellers.':'No population totals.'} Predict eight choices for ${mode==='A'?(s.request_size==='All'?'the entire remaining sample':'up to '+s.request_size+' people per batch'):'each target traveller'}.`
 openModal(no?'How it works':'Inside the prompt',`<div class="kicker">${g[0]}</div>${no?`<h3>${g[2]}</h3><p>${g[4]}</p><p>${insight(labRows())}</p>`:`<h3>${mode==='E'?'Task summary':'Instruction excerpt'}</h3><blockquote>${instruction}</blockquote><h3>Current setup · simplified</h3><p>${txt}</p>${sample}<p class="muted">An abbreviated teaching example. Original requests contained coded task dictionaries and strict output rules. No participant records are displayed.</p>`}
 ${personal?'<details><summary>See the response format</summary><p>Each of 20 people in a batch receives two digits. A digit from 0 to 4 identifies a mode in that area. The sequence follows the two requested positions.</p><code>{"choices":["01","24","30",…]}</code><p class="muted">Invented, shortened output. No probability vectors were requested in this test.</p></details>':''}
 ${mode==='H'&&s.format!=='none'?'<h3>Example of the '+s.format+' note'+(s.format==='local'?' · Athens':'')+'</h3><blockquote>'+(s.format==='local'?'In a local survey, bus and trolleybus passengers rated travel speed more favourably than service frequency or conditions during the journey.':'When considering a bus journey, people may think about comfort, fares and speed. Service frequency and reliable arrival times can also matter.')+'</blockquote>':''}
 <button class="solid" data-close>Back to comparison</button>`)
}
function openModal(title,body,wide=false){
 const d=$('#modal');d.className=wide?'wide':''
 $('#inside').innerHTML=`<div class="modalhead"><h2>${title}</h2><button class="plain" aria-label="Close dialog" data-close>${ic('X',24)}</button></div>${body}`
 d.setAttribute('aria-label',title)
 if(!d.open)d.showModal()
 d.scrollTop=0
}
function details(r){
 const f=classify(r)
 const pairs=[['Experiment',r.experiment],['Method',r.method],['Target area',r.target],['People per test',fmt(r.people_per_test)],['Other areas supplied',r.other_cities],['Complete examples',r.examples],['Selection or validation',r.selection],['Area totals available',r.total_setting],['Uses area totals',r.uses_totals],['Batch size',r.request_size],['Own answers',r.own_answers],['Presentation',r.format],['Output',r.output_type]]
 openModal(`${r.row} · ${name(r)}`,`<p>${groups[f][2]}</p><div class="scores">${metrics.filter(k=>r[k]!=='').map(k=>`<div><small>${k==='other_value'?r.other_measure:meta[k][0]}</small><b>${value(r,k)}</b></div>`).join('')}</div>
 <dl>${pairs.filter(a=>a[1]!=='').map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl><p>${r.notes||groups[f][4]}</p><div class="source">Aggregate source &nbsp; / &nbsp; ${r.source_file}</div><button data-library="${f}" class="link">See study ${f} in the library ${ic('ArrowRight')}</button>`)
}
const initLib=()=>({q:'',cat:'',method:'',metric:'accuracy_pct',sort:'row',asc:true,page:0})
let lib=initLib()
const select=(key,values,v,aria)=>`<select aria-label="${aria}" id="${key}">${values.map(([id,n])=>`<option value="${esc(id)}" ${id===v?'selected':''}>${esc(n)}</option>`).join('')}</select>`
function topTitle(sub,title,p){return `<div class="pagetitle"><div class="eyebrow"><i></i>${sub}</div><h1>${title}</h1><p>${p}</p></div>`}
function library(){
 const pool=lib.cat?rows.filter(r=>classify(r)===lib.cat):rows
 let meth=[...new Set(pool.map(r=>r.method))].sort()
 if(!meth.includes(lib.method))lib.method=''
 $('#content').innerHTML=`<div class="wrap inside">${topTitle('Ablation explorer','All experiments','Explore 853 configurations across 11 studies. Rows include shared controls, rescoring and follow-up checks. They are not independent trials.')}
 <div class="sheet"><div class="filters"><label>${ic('Search')}<input type="search" id="search" placeholder="Search rows or methods" aria-label="Search rows or methods" value="${esc(lib.q)}"></label>
 ${select('cat',[['','All studies'],...letters.map(k=>[k,k+' · '+groups[k][0]])],lib.cat,'Study')}
 ${select('meth',[['','All methods'],...meth.map(n=>[n,n])],lib.method,'Method')}
 <button id="csv" class="solid">${ic('Download',16)} Export CSV</button></div>
 ${lib.cat?`<div class="library-info"><strong>${groups[lib.cat][2]}</strong> ${groups[lib.cat][4]}</div>`:''}<div id="grid"></div></div>
 <p class="muted">Select a row for the full setup. A dash means that the measure does not apply or was not reported. Each CSV includes all fields for the filtered rows.</p></div>`
 $('#search').oninput=e=>{lib.q=e.target.value;lib.page=0;table()}
 $('#cat').onchange=e=>{lib.cat=e.target.value;lib.method='';lib.page=0;library()}
 $('#meth').onchange=e=>{lib.method=e.target.value;lib.page=0;table()}
 table()
}
function currentRows(){
 const words=lib.q.toLowerCase().trim().split(/\s+/)
 return rows.filter(r=>(!lib.cat||classify(r)===lib.cat)&&(!lib.method||lib.method===r.method)&&words.every(w=>([r.row,r.experiment,r.method,r.target,r.selection,r.format,name(r),description(r)].join(' ')).toLowerCase().includes(w))).sort((a,b)=>{
 const m=lib.sort
 if(!a[m]||!b[m])return Number(!a[m])-Number(!b[m])
 return (lib.asc?1:-1)*(metrics.includes(m)?+a[m]-b[m]:a[m].localeCompare(b[m]))
 })
}
function description(r){
 const k=classify(r)
 const texts=[r.target!=='All'?r.target:'',r.examples&&!isNaN(+r.examples)&&k!=='C'?r.examples+' examples':'',r.other_cities==='Yes'?'both areas':'',r.own_answers?r.own_answers+' own':'',r.selection&&r.selection!=='none'?r.selection:'',r.format&&r.format!=='Logit'?r.format:'',r.request_size?'batch '+r.request_size:'',r.total_setting==='Yes'?r.uses_totals==='Yes'?'totals':'totals ignored':'',follow(r)?'9 combinations':'']
 return texts.filter(Boolean).join(' · ')||r.output_type
}
function table(){
 const rs=currentRows(),n=12,pages=Math.max(1,Math.ceil(rs.length/n)),p=lib.page=Math.max(0,Math.min(lib.page,pages-1))
 const head=(key,nm)=>`<th><button data-sort="${key}">${nm}${ic(lib.sort===key?lib.asc?'ArrowUp':'ArrowDown':'ArrowUpDown',13)}</button></th>`
 $('#grid').innerHTML=`<div class="meta"><span><b>${rs.length}</b> of 853 configurations</span><button class="link" id="clear">${ic('RotateCcw',14)} Clear filters</button></div>
 <div class="scroll"><table><thead><tr>${head('row','ID')}${head('method','Method')}<th>Setup</th>${head('accuracy_pct','Accuracy')}${head('group_overlap_pct','Group overlap')}${head('city_overlap_pct','Area overlap')}<th>Other measure</th><th></th></tr></thead><tbody>${rs.slice(n*p,n*p+n).map(r=>`<tr data-id="${r.row}"><td><button class="id" aria-label="Inspect ${r.row}">${r.row}</button></td><td><strong>${r.method}</strong></td><td>${description(r)}</td>${metrics.slice(0,3).map(m=>`<td>${value(r,m)}</td>`).join('')}<td>${r.other_measure?`<b>${value(r,'other_value')}</b> <small>${r.other_measure}</small>`:'—'}</td><td>${ic('ChevronRight',14)}</td></tr>`).join('')}</tbody></table></div>${rs.length?'':'<p class="empty">No results for this combination. Try another method or clear the filters.</p>'}
 <div class="pager"><button class="plain" aria-label="Previous page" data-page="-1" ${p===0?'disabled':''}>${ic('ChevronLeft')}</button>Page ${p+1} of ${pages}<button class="plain" aria-label="Next page" data-page="1" ${p+1>=pages?'disabled':''}>${ic('ChevronRight')}</button></div>`
 $('#csv').disabled=!rs.length
}
function csvExport(){
 let lines=currentRows()
 const csv=[Object.keys(rows[0]),...lines.map(r=>Object.values(r))].map(l=>l.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')
 const link=document.createElement('a'); link.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));link.download='ChoiceLab-'+(lib.cat||'all')+'-'+lines.length+'.csv'; link.click(); setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}

let place='West Midlands'
function gap(){
 const item=EVIDENCE.gap.find(r=>r.area===place), count=+item.observed_user_choices + +item.observed_nonuser_choices
 const cal=EVIDENCE.cal.filter(x=>x.city===place)
 const actual=+item.observed_nonuser_choices,llm=+item.calibrated_LLM_expected_nonuser_choices
 const bar=(label,a)=>`<div class="stack"><b>${label}</b><div><i style="width:${a*100/count}%">${num(a,Number.isInteger(a)?0:1)}</i><i style="flex:1">${num(count-a,Number.isInteger(a)?0:1)}</i></div></div>`
 $('#gap').innerHTML=`<div class="headline"><div class="kicker">The planning question</div>${select('area',Object.keys(localCounts).map(a=>[a,a]),place,'Area')}</div>
 <h2>Who would choose shared vehicles?</h2><p>Of ${fmt(+item.user_tasks + +item.nonuser_tasks)} hypothetical trips in ${place==='West Midlands'?'the ':''}${place}, people chose shared micromobility ${count} times. How many of those choices came from people who did not already use micromobility?</p>
 <div class="legend"><span>Non-users</span><span>Current users</span></div>
 ${bar('Survey',actual)}${bar('Calibrated AI',llm)}
 <div class="insight">${ic('Lightbulb',21)}<span>The totals agree. The model assigned <b>${num(llm,1)}</b> expected choices to non-users. They actually chose shared vehicles <b>${actual}</b> times. The user minus non-user rate gap was <b>${pp(cal[0].observed_shared_gap)} points</b> in the survey and <b>${pp(cal.find(r=>r.method==='votes').expected_shared_gap)} points</b> after calibrating AI predictions.</span></div>`
 $('#area').onchange=e=>{place=e.target.value;gap()}
}
function findings(){
 const f=(k,head,body,label)=>`<article><div class="kicker">${ic(groups[k][1],18)} ${groups[k][0]}</div><h2>${head}</h2><p>${body}</p><button class="link" data-jump="${k}">${label} ${ic('ArrowRight',17)}</button></article>`
 $('#content').innerHTML=`<div class="wrap inside reading">${topTitle('Key findings','One total, two very different stories.','The right test depends on the decision. Predicting an individual choice, reproducing a group’s travel patterns and designing a model are different tasks.')}
 <div id="gap" class="sheet"></div>
 <div class="articles">${f('C','Three answers went a long way.','With 103 complete examples, Astra via Codex went from 36.52% accuracy to 49.98% after seeing three personal answers, and 51.96% after six. The six-answer gain was 15.44 percentage points (paired 95% interval 12.63 to 18.35).','Try the reveal test')}
 ${f('I','History logit led on accuracy.','With six personal answers, history logit reached 56.11%, ahead of Astra by 4.15 points (95% interval 2.43 to 5.83). A frequency rule reached 55.02%. The logit advantage over that rule remains uncertain.','Inspect the follow-up')}
 ${f('B','Examples crossed city boundaries.','Without local answers or totals, GPT-4.1 mini’s group overlap rose 11.65 points in Athens, 5.41 in Valencia and 4.85 in the West Midlands. With totals and no local examples, the West Midlands result reversed (−7.79 points).','Try a new target area')}
 ${f('H','Extra context had limits.','Area-specific notes offered no reliable improvement over generic notes. In the personal test, images raised median latency from about two seconds to almost a minute without a reliable accuracy gain.','Compare local notes')}</div>
 <article id="hybrid" class="sheet"><div class="kicker">AI and traditional choice models</div><h2>Could AI suggest a better model?</h2><p>We gave Astra definitions of variables and asked it to choose three interactions. Both routes proposed letting the effects of time and cost vary with trip length. A statistical search found the same two terms.</p><div class="steps">${[['BookOpen','Describe variables'],['BrainCircuit','Suggest interactions'],['Calculator','Fit to two areas'],['MapPin','Test in the third']].map(([i,t])=>`<div>${ic(i,27)}${t}</div>`).join(ic('ArrowRight'))}</div>
 <p>With the penalty fixed at 0.01, average log loss fell from 1.1967 to 1.1839 with Astra’s three terms via Codex. Statistical selection reached 1.1825. Lower is better. The difference between the two selections was uncertain (95% interval −0.0008 to +0.0035).</p>
 <div class="insight">${ic('Lightbulb',21)}<span>AI can suggest hypotheses before fieldwork. Validate them on observed choices. Trip length also separates the two sets of survey scenarios.</span></div><button class="link" data-jump="J">Explore model design ${ic('ArrowRight')}</button></article>
 <div class="deep"><div><h2>What would you trust?</h2><p>For a missing choice, compare with a simple frequency rule and history logit. For planning, check the relevant groups directly, even if the totals match.</p></div><div><h3>How far does this generalise?</h3><p>This is one survey used repeatedly during development. Treat later tests as exploratory. The answers are hypothetical choices.</p><a class="link" href="#study">Read the limitations ${ic('ArrowRight')}</a></div></div></div>`
 gap()
}
function study(){
 $('#content').innerHTML=`<div class="wrap inside reading">${topTitle('Study guide','How the experiments work','In-context learning for reconstruction of travel survey responses · Research manuscript by Ioannis Tzachristas, Santhanakrishnan Narayanan and Constantinos Antoniou.')}
 <article class="sheet"><h2>Eight journeys per traveller</h2><p>PHOEBE surveyed 500 people in each of three areas in July 2024. The filtered records covered 1,196 people. We retained the 1,033 with a consistent profile and eight valid mode choices. The remaining 163 had fewer than eight recorded tasks.</p>
 <div class="scroll"><table><thead><tr>${['Area','Travellers','Trips','Car','Public transport','Walk','Shared','Local mode'].map(t=>`<th>${t}</th>`).join('')}</tr></thead><tbody>${EVIDENCE.people.map(r=>`<tr><td>${r.area}</td><td>${fmt(r.people)}</td><td>${fmt(r.choices)}</td>${['car','transit','walk','shared','local'].map(k=>`<td>${num(100*r[k]/r.choices,1)}%</td>`).join('')}</tr>`).join('')}</tbody></table></div>
 <p>Each person faced four short trips and four long ones drawn from 108 local scenarios. The local mode was a motorcycle in Athens, private micromobility in Valencia and a private bicycle in the West Midlands. The questionnaire allowed opting out. The retained answers use five modes. No one in this sample chose the same mode eight times.</p>
 <p>Four further questions asked about changes in trip frequency. Study E tested these separately with 120 people.</p></article>
 <div class="articles">${[['In-context learning','We put profiles, trip attributes and any known examples in the request. The language model predicts choices directly, with no change to its trained weights. In the personal test we always kept two trips hidden. The profile includes area, age band, gender and current micromobility use.'],['Statistical comparisons','Logit estimates how attributes such as time, cost and risk affect choice. “Max” picks the most likely mode. “Draw” samples from the probabilities. History logit adds counts of past choices by trip attributes. We also tested frequencies, two-class models and five-neighbour methods.'],['Accuracy and overlap','Accuracy is the share of hidden answers predicted correctly. For overlap we subtract half the sum of absolute mode-share differences from one, then multiply by 100. Missing output is a separate category. Group overlap uses age (18–34 or 35+) and micromobility use. Groups are weighted by trips within each area, then areas count equally.'],['Interpreting uncertainty','A repeated prediction is not a new person. We resampled people within areas, keeping their tasks together and holding fitted models fixed. Follow-up intervals used 5,000 resamples without adjustment. The original personal-history and presentation tests used paired permutations and Holm corrections.']].map(([h,p])=>`<article><h2>${h}</h2><p>${p}</p></article>`).join('')}</div>
 <article class="sheet"><h2>Time and cost of prompt formats</h2><p>Original personal-choice experiment, including the shuffle test. Each row covers 450 API calls. Times are median seconds per request. Prices are historical metered US dollars. Four charges were uncertain.</p><div class="scroll"><table><thead><tr><th>Model</th><th>Format</th><th>Valid calls</th><th>Input tokens</th><th>Output tokens</th><th>Seconds</th><th>Metered</th></tr></thead><tbody>${EVIDENCE.time.map(r=>`<tr><td>${r.method.startsWith('GPT')?'GPT-4.1 mini':'Qwen3.5-35B-A3B'}</td><td>${r.method.split('_')[1]}</td><td>${r.valid}</td><td>${fmt(r.prompt)}</td><td>${fmt(r.completion)}</td><td>${num(r.seconds_p50)}</td><td>$${num(r.actual)}</td></tr>`).join('')}</tbody></table></div><p>GPT-6.3 Astra was a separate follow-up. The 360 additional Codex requests used 14.30 million input tokens through a subscription. Their median time was 10.2 seconds. Subscription usage is not a per-request dollar cost.</p></article>
 <article class="sheet"><h2>Limits and provenance</h2><p>The survey was used repeatedly to refine the study. Later tests are exploratory. In 91.9% of personal predictions, someone in the example pool had seen the same question card. The test mostly concerns new people facing familiar trips. Real survey omissions may depend on the missing choice, and a stated preference cannot establish how a policy will change travel.</p><p>Group inclusion rules vary by test. Complete surveys required at least 20 people and 40 trips per group. The personal experiment included all 12 area-by-group combinations. Scores across studies use different information and should not be ranked together.</p><p>The library uses 844 original configurations and nine follow-up rows from the December 2026 aggregate replication archive. Row IDs I037–I045 identify the follow-up here. Controls can be reused. Prompts are abbreviated, trip icons are illustrative, and the skyline and tour voice are synthetic. The site contains no respondent records and makes no live predictions.</p><button class="solid" data-library="">Browse the evidence ${ic('ArrowRight')}</button></article>
 </div>`
}
function watch(){
 openModal('A guided tour of ChoiceLab',`<video id="film" controls autoplay playsinline preload="metadata" src="ChoiceLab-tour.mp4" poster="assets/journeys.png"></video><div class="below"><a class="link" href="ChoiceLab-tour.mp4" download>Save video ${ic('Download',16)}</a><a href="transcript.txt" target="_blank" class="link">Read transcript ${ic('FileText',16)}</a></div>`,true)
 const track=document.createElement('track');track.kind='captions';track.label='English';track.srclang='en'
 track.src=URL.createObjectURL(new Blob([window.captions],{type:'text/vtt'}));$('#film').append(track)
 $('#modal').addEventListener('close',()=>URL.revokeObjectURL(track.src),{once:true})
}
const current=()=>['#library','#findings','#study'].includes(location.hash)?location.hash:'#lab'
function render(){
 if($('#modal').open)$('#modal').close()
 $$('nav a').forEach(el=>el.getAttribute('href')===current()?el.setAttribute('aria-current','page'):el.removeAttribute('aria-current'))
 if(current()==='#lab'){
 $('#content').innerHTML=hero()+'<section class="wrap"><div class="sheet" id="board" aria-label="Interactive prompt lab"></div><div id="below"></div></section>'
 lab()
 }else if(current()==='#library')library()
 else if(current()==='#study')study()
 else findings()
 window.scrollTo(0,0)
}
document.addEventListener('click',event=>{
 const t=event.target.closest('button,[data-id],a')
 if(event.target===$('#modal'))$('#modal').close()
 if(menu&&(!t||t.id!=='more')&&!t?.dataset.mode){menu=false;$('#more-menu')?.remove();$('#more')?.setAttribute('aria-expanded','false')}
 if(!t)return
 const d=t.dataset
 if(d.close!==undefined)$('#modal').close()
 if(t.id==='watch')watch()
 if(t.id==='preview')promptView()
 if(t.id==='reset')setMode(mode)
 if(t.id==='expand'){expanded=!expanded;lab()}
 if(t.id==='more'){menu=!menu;lab()}
 if(d.mode)setMode(d.mode)
 if(d.key)adapt(d.key,d.val)
 if(d.metric){metric=d.metric;lab()}
 if(d.id)details(byID[d.id])
 if(t.matches('button.id'))details(byID[t.closest('tr').dataset.id])
 if(d.library!==undefined){lib={...initLib(),cat:d.library};if(current()!=='#library')location.hash='library';else render()}
 if(d.jump){mode=d.jump;location.hash='lab';setTimeout(()=>{setMode(mode);$('#board').scrollIntoView({block:'center'})},40)}
 if(t.id==='clear'){lib=initLib();library()}
 if(t.id==='csv')csvExport()
 if(d.sort){lib.asc=lib.sort===d.sort?!lib.asc:d.sort==='method'||d.sort==='row';lib.sort=d.sort;lib.page=0;table()}
 if(d.page){lib.page+=+d.page;table()}
 if(t.getAttribute('href')==='#lab'&&current()==='#lab')window.scrollTo(0,0)
 if(event.detail===0&&t.tagName==='BUTTON'&&!t.isConnected&&t.outerHTML){
  const key=['mode','key','metric','sort','page'].find(k=>d[k])
  const next=key?$(`[data-${key}="${d[key]}"]${d.val?`[data-val="${d.val}"]`:''}`):t.id?$('#'+t.id):null
  ;(next||$('#more'))?.focus({preventScroll:true})
 }
})
$('#modal').addEventListener('close',()=>{$('#inside').innerHTML=''})
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu){menu=false;lab();$('#more').focus()}})
window.addEventListener('hashchange',render)
render()

