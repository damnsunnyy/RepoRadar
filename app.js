import {
  escapeHtml,
  filterAndSortRepositories,
  formatCompact,
  formatMonthYear,
  getLanguageTotals,
  getRepositoryStats,
  getTopRepositories,
  languageColor,
} from "./repo-utils.js";
const $ = (s) => document.querySelector(s);
const form = $('#profile-form');
const userInput = $('#username');
const statusNode = $('#status');
const dashboard = $('#dashboard');
let repositories = [];
let activeLanguage = '';
let profile = null;
let activeScan = 0;
const fallbackColors = ['#c2ef66','#7cced6','#ec9a68','#c596d5','#85b6ec','#e2ca68','#88ce8e'];
const cache = new Map();
const compact = formatCompact;
const dateText = formatMonthYear;
function setStatus(message, error=false) { statusNode.textContent=message; statusNode.classList.toggle('error',error); }
async function getJson(url) {
  const cached=cache.get(url);
  if(cached&&Date.now()-cached.time<600000)return cached.data;
  const response=await fetch(url,{headers:{Accept:'application/vnd.github+json'}});
  if(response.status===404)throw new Error('That GitHub user was not found. Check the username and try again.');
  if(response.status===403){const reset=response.headers.get('x-ratelimit-reset');const when=reset?new Date(Number(reset)*1000).toLocaleTimeString(): 'later';throw new Error(`GitHub’s public API rate limit was reached. Try again around ${when}.`);}
  if(!response.ok)throw new Error(`GitHub returned ${response.status}. Please try again in a moment.`);
  const data=await response.json();cache.set(url,{time:Date.now(),data});return data;
}
async function getAllRepositories(username){
  const gathered=[];
  let next=`https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=100&sort=updated&type=owner`;
  while(next){
    const cached=cache.get(next);
    if(cached&&Date.now()-cached.time<600000){gathered.push(...cached.data.items);next=cached.data.next;continue;}
    const response=await fetch(next,{headers:{Accept:'application/vnd.github+json'}});
    if(response.status===403){const reset=response.headers.get('x-ratelimit-reset');throw new Error(`GitHub’s public API rate limit was reached. Try again ${reset?`around ${new Date(Number(reset)*1000).toLocaleTimeString()}`:'later'}.`);}
    if(!response.ok)throw new Error(`GitHub returned ${response.status} while loading repositories.`);
    const items=await response.json();
    const link=response.headers.get('link')||'';
    const match=link.match(/<([^>]+)>;\s*rel="next"/);
    const pageNext=match?.[1]||'';
    cache.set(next,{time:Date.now(),data:{items,next:pageNext}});
    gathered.push(...items);
    next=pageNext;
  }
  return gathered;
}
const langColor = languageColor;
function renderStats(){const stats=getRepositoryStats(repositories);$('#repo-stat').textContent=compact(stats.repositoryCount);$('#star-stat').textContent=compact(stats.stars);$('#language-stat').textContent=compact(stats.languageCount);$('#fork-stat').textContent=compact(stats.forks);}
function renderLanguages(){const totals=getLanguageTotals(repositories);const count=totals.reduce((sum,[,n])=>sum+n,0)||1;$('#language-total').textContent=`${count} LANGUAGE TAGS`;$('#language-chart').innerHTML=totals.map(([name,n])=>`<i title="${escapeHtml(name)} · ${Math.round(n/count*100)}%" style="flex:${n};background:${langColor(name)}"></i>`).join('');$('#language-legend').innerHTML=totals.slice(0,8).map(([name,n])=>`<div class="legend-item"><i style="background:${langColor(name)}"></i><span>${escapeHtml(name)}</span><span>${Math.round(n/count*100)}%</span></div>`).join('');$('#language-filters').innerHTML=totals.map(([name])=>`<button class="chip${activeLanguage===name?' active':''}" data-language="${escapeHtml(name)}" aria-pressed="${activeLanguage===name}">${escapeHtml(name)}</button>`).join('');$('#language-filters').querySelectorAll('button').forEach(button=>button.addEventListener('click',()=>{activeLanguage=activeLanguage===button.dataset.language?'':button.dataset.language;renderLanguages();renderRepos();}));}
function renderConstellation(){const root=$('#constellation');const popular=getTopRepositories(repositories,12);if(!popular.length){root.innerHTML='<span class="empty">No public repositories to map.</span>';return;}root.innerHTML=popular.map((repo,index)=>{const angle=(index*2.39996),radius=17+(index%4)*9,x=50+Math.cos(angle)*radius,y=50+Math.sin(angle)*radius*.58,size=Math.min(54,25+Math.log2(repo.stargazers_count+1)*5);return `<a href="${repo.html_url}" target="_blank" rel="noreferrer" title="${escapeHtml(repo.name)} · ${compact(repo.stargazers_count)} stars" style="left:${x}%;top:${y}%;width:${size}px;height:${size}px;transform:translate(-50%,-50%);background:${fallbackColors[index%fallbackColors.length]}">${escapeHtml(repo.name.slice(0,10))}</a>`;}).join('');}
function renderRepos(){const query=$('#repo-search').value.trim().toLowerCase();const sort=$('#sort-select').value;const rows=filterAndSortRepositories(repositories,{query,language:activeLanguage,sort});$('#project-count').textContent=`${rows.length} / ${repositories.length} PROJECTS`;$('#repo-grid').innerHTML=rows.length?rows.map(repo=>`<a class="repo-card" href="${repo.html_url}" target="_blank" rel="noreferrer"><div class="repo-name">${escapeHtml(repo.name)}</div><p class="repo-desc">${escapeHtml(repo.description||'No description added yet.')}</p><div class="repo-meta"><span>★ ${compact(repo.stargazers_count)}</span><span>⑂ ${compact(repo.forks_count)}</span>${repo.language?`<span class="repo-lang"><i style="--lang-color:${langColor(repo.language)}"></i>${escapeHtml(repo.language)}</span>`:''}<span class="repo-updated">${dateText(repo.updated_at)}</span></div></a>`).join(''):'<div class="empty">No projects match. Try a different search or language.</div>';}
async function scan(username) {
  const scanId = ++activeScan;
  if (!/^[a-z\\d](?:[a-z\\d-]{0,37}[a-z\\d])?$/i.test(username)) {
    setStatus("Enter a valid GitHub username.", true);
    return;
  }

  setStatus(`Scanning @${username}…`);
  form.querySelector("button").disabled = true;
  dashboard.hidden = true;

  try {
    const [user, repos] = await Promise.all([
      getJson(`https://api.github.com/users/${encodeURIComponent(username)}`),
      getAllRepositories(username),
    ]);
    if (scanId !== activeScan) return;

    profile = user;
    repositories = repos.filter((repo) => !repo.fork && !repo.archived);
    activeLanguage = "";
    userInput.value = user.login;
    $("#profile-title").textContent = user.name || user.login;
    $("#profile-link").href = user.html_url;
    $("#profile-link").textContent = `@${user.login} ↗`;
    $("#updated").textContent = `UPDATED ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
    renderStats();
    renderLanguages();
    renderConstellation();
    renderRepos();
    dashboard.hidden = false;
    setStatus(`${repositories.length} original public repositories mapped.`);
    history.replaceState(null, "", `?user=${encodeURIComponent(user.login)}`);
    dashboard.scrollIntoView({
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
      block: "start",
    });
  } catch (error) {
    if (scanId === activeScan) setStatus(error.message, true);
  } finally {
    if (scanId === activeScan) form.querySelector("button").disabled = false;
  }
}
form.addEventListener('submit',event=>{event.preventDefault();scan(userInput.value.trim());});$('#repo-search').addEventListener('input',renderRepos);$('#sort-select').addEventListener('change',renderRepos);$('#share-button').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(location.href);$('#share-button').textContent='LINK COPIED ✓';setTimeout(()=>$('#share-button').textContent='COPY LINK ↗',1800);}catch{setStatus('Copy the page URL from your browser to share this profile.');}});const initial=new URLSearchParams(location.search).get('user')||userInput.value;scan(initial);
