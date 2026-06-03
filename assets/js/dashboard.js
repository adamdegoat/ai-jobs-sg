const BASE = 'data/';
let allJobs = [], currentPage = 1;
const PAGE_SIZE = 20;

const GRADE_ORDER = { A: 0, B: 1, C: 2 };
const CAT_COLORS  = {
  'GenAI/LLM':            '#7c3aed',
  'ML Engineering':       '#2563eb',
  'Data Science':         '#0891b2',
  'AI Research':          '#059669',
  'AI Product':           '#d97706',
  'AI Infrastructure':    '#dc2626',
  'AI Consulting/Sales':  '#7c3aed',
  'Other AI':             '#94a3b8',
};

async function load() {
  try {
    const [jobsR, trendsR, metaR] = await Promise.all([
      fetch(BASE + 'jobs.json').then(r => r.json()),
      fetch(BASE + 'trends.json').then(r => r.json()),
      fetch(BASE + 'meta.json').then(r => r.json()),
    ]);
    allJobs = jobsR;
    renderMeta(metaR);
    renderPulse(metaR, trendsR);
    renderFilters(jobsR);
    filterJobs();
    renderSkills(trendsR);
    renderSalary(trendsR);
    renderCategories(trendsR);
    renderCompanies(trendsR);
    renderSources(metaR, trendsR);
    renderBrief(trendsR);
  } catch (e) {
    document.getElementById('jobsList').innerHTML = `<div class="empty"><div class="empty-icon">⏳</div><div class="empty-text">Loading data… First run may take a few minutes.</div></div>`;
  }
}

function renderMeta(meta) {
  document.getElementById('updatedAt').textContent = meta.updated_at || '—';
  const sources = (meta.sources || []).join(', ');
  document.getElementById('sourceCount').textContent = `${(meta.sources||[]).length} sources`;
}

function renderPulse(meta, trends) {
  document.getElementById('pTotal').textContent = (trends.total_30d || 0).toLocaleString();
  document.getElementById('pNew').textContent = (trends.total_7d || 0).toLocaleString();
  const wow = trends.wow_change || 0;
  const wowEl = document.getElementById('pWow');
  wowEl.textContent = (wow >= 0 ? '+' : '') + wow;
  wowEl.className = 'pulse-val ' + (wow >= 0 ? 'up' : 'down');
  document.getElementById('pAGrade').textContent = (trends.a_grade_7d || 0).toLocaleString();
}

function renderFilters(jobs) {
  const cats = [...new Set(jobs.map(j => j.category).filter(Boolean))].sort();
  const sel = document.getElementById('filterCat');
  cats.forEach(c => {
    const opt = document.createElement('option');
    opt.value = c; opt.textContent = c;
    sel.appendChild(opt);
  });
}

function filterJobs() {
  const q    = document.getElementById('searchBox').value.toLowerCase();
  const grade= document.getElementById('filterGrade').value;
  const cat  = document.getElementById('filterCat').value;
  const sen  = document.getElementById('filterSeniority').value;
  const rem  = document.getElementById('filterRemote').value;

  let filtered = allJobs.filter(j => {
    if (grade && j.grade !== grade) return false;
    if (cat   && j.category !== cat) return false;
    if (rem   && j.remote !== rem)   return false;
    if (sen) {
      const s = j.seniority || '';
      if (sen === 'lead' && !['lead','principal'].includes(s)) return false;
      else if (sen !== 'lead' && s !== sen) return false;
    }
    if (q) {
      const haystack = [j.title,j.company,j.category,...(j.skills||[])].join(' ').toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  // Sort: A first, then by posted_date desc
  filtered.sort((a, b) => {
    const gd = (GRADE_ORDER[a.grade]||1) - (GRADE_ORDER[b.grade]||1);
    if (gd !== 0) return gd;
    return (b.posted_date||'').localeCompare(a.posted_date||'');
  });

  currentPage = 1;
  renderJobs(filtered);
  document.getElementById('resultsCount').textContent =
    `${filtered.length.toLocaleString()} job${filtered.length!==1?'s':''} found`;
}

function renderJobs(jobs) {
  const start = (currentPage - 1) * PAGE_SIZE;
  const page  = jobs.slice(start, start + PAGE_SIZE);
  const list  = document.getElementById('jobsList');

  if (!page.length) {
    list.innerHTML = `<div class="empty"><div class="empty-icon">🔍</div><div class="empty-text">No jobs match your filters.</div></div>`;
    document.getElementById('pagination').innerHTML = '';
    return;
  }

  list.innerHTML = page.map(jobCard).join('');
  renderPagination(jobs.length);

  // Store filtered for pagination re-render
  list._filteredJobs = jobs;
}

window._filteredJobs = [];

function filterJobs() {
  const q    = document.getElementById('searchBox').value.toLowerCase();
  const grade= document.getElementById('filterGrade').value;
  const cat  = document.getElementById('filterCat').value;
  const sen  = document.getElementById('filterSeniority').value;
  const rem  = document.getElementById('filterRemote').value;

  let filtered = allJobs.filter(j => {
    if (grade && j.grade !== grade) return false;
    if (cat   && j.category !== cat) return false;
    if (rem   && j.remote !== rem)   return false;
    if (sen) {
      const s = j.seniority || '';
      if (sen === 'lead' && !['lead','principal'].includes(s)) return false;
      else if (sen !== 'lead' && s !== sen) return false;
    }
    if (q) {
      const hay = [j.title,j.company,j.category,...(j.skills||[])].join(' ').toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  filtered.sort((a, b) => {
    const gd = (GRADE_ORDER[a.grade]||1) - (GRADE_ORDER[b.grade]||1);
    if (gd !== 0) return gd;
    return (b.posted_date||'').localeCompare(a.posted_date||'');
  });

  window._filteredJobs = filtered;
  currentPage = 1;
  document.getElementById('resultsCount').textContent =
    `${filtered.length.toLocaleString()} job${filtered.length!==1?'s':''} found`;
  renderJobPage();
}

function renderJobPage() {
  const jobs  = window._filteredJobs;
  const start = (currentPage - 1) * PAGE_SIZE;
  const page  = jobs.slice(start, start + PAGE_SIZE);
  const list  = document.getElementById('jobsList');

  if (!page.length) {
    list.innerHTML = `<div class="empty"><div class="empty-icon">🔍</div><div class="empty-text">No jobs match your filters.</div></div>`;
    document.getElementById('pagination').innerHTML = '';
    return;
  }

  list.innerHTML = page.map(jobCard).join('');
  renderPagination(jobs.length);
}

function jobCard(j) {
  const sal = j.salary_min
    ? `<span class="job-salary">S$${j.salary_min.toLocaleString()}${j.salary_max ? '–'+j.salary_max.toLocaleString() : ''}/mo</span>`
    : '';
  const gradeBadge = `<span class="badge badge-${(j.grade||'b').toLowerCase()}">${j.grade||'B'}</span>`;
  const tier1 = j.company_tier === 1 ? `<span class="badge badge-tier1">Tier 1</span>` : '';
  const catBadge = j.category ? `<span class="badge badge-cat">${j.category}</span>` : '';
  const remoteBadge = j.remote && j.remote !== 'unknown' && j.remote !== 'onsite'
    ? `<span class="badge badge-${j.remote}">${j.remote}</span>` : '';
  const senBadge = j.seniority && j.seniority !== 'unknown'
    ? `<span class="badge badge-source">${j.seniority}</span>` : '';
  const skills = (j.skills||[]).slice(0,4).map(s => `<span class="skill-tag">${s}</span>`).join('');
  const src = j.source ? `<span class="badge badge-source">${j.source}</span>` : '';
  const daysAgo = j.posted_date ? daysSince(j.posted_date) : '';

  return `<div class="job-card">
  <div class="job-row1">
    <div>
      <div class="job-title"><a href="${j.url||'#'}" target="_blank" rel="noopener">${esc(j.title)}</a></div>
      <div class="job-company">${esc(j.company)}</div>
    </div>
    ${sal}
  </div>
  <div class="job-meta">${gradeBadge}${tier1}${catBadge}${remoteBadge}${senBadge}${src}</div>
  ${skills ? `<div class="job-skills">${skills}</div>` : ''}
  ${daysAgo ? `<div class="job-date">${daysAgo}</div>` : ''}
</div>`;
}

function renderPagination(total) {
  const pages = Math.ceil(total / PAGE_SIZE);
  if (pages <= 1) { document.getElementById('pagination').innerHTML=''; return; }
  let html = '';
  const lo = Math.max(1, currentPage - 2);
  const hi = Math.min(pages, currentPage + 2);
  if (lo > 1) html += `<button class="page-btn" onclick="goPage(1)">1</button>${lo>2?'<span style="padding:6px 4px;color:var(--faint)">…</span>':''}`;
  for (let p=lo; p<=hi; p++) html += `<button class="page-btn${p===currentPage?' active':''}" onclick="goPage(${p})">${p}</button>`;
  if (hi < pages) html += `${hi<pages-1?'<span style="padding:6px 4px;color:var(--faint)">…</span>':''}<button class="page-btn" onclick="goPage(${pages})">${pages}</button>`;
  document.getElementById('pagination').innerHTML = html;
}

function goPage(p) {
  currentPage = p;
  renderJobPage();
  window.scrollTo({top:0, behavior:'smooth'});
}

function renderSkills(trends) {
  const skills = (trends.top_skills || []).slice(0, 20);
  if (!skills.length) { document.getElementById('skillsPanel').innerHTML = '<div class="empty"><div class="empty-text">No data yet</div></div>'; return; }
  const max = skills[0].count || 1;
  document.getElementById('skillsPanel').innerHTML = skills.map(s => {
    const delta = s.delta_7d || 0;
    const deltaHtml = delta !== 0
      ? `<span class="trend-delta ${delta>0?'delta-up':'delta-down'}">${delta>0?'+':''}${delta}</span>`
      : `<span class="trend-delta" style="color:var(--faint)">—</span>`;
    return `<div class="trend-row">
      <span class="trend-name" title="${s.skill}">${s.skill}</span>
      <div class="trend-bar-wrap"><div class="trend-bar" style="width:${Math.round(s.count/max*100)}%"></div></div>
      <span class="trend-count">${s.count}</span>
      ${deltaHtml}
    </div>`;
  }).join('');
}

function renderSalary(trends) {
  const sal = trends.salary_by_cat || {};
  const entries = Object.entries(sal).sort((a,b) => b[1]-a[1]);
  if (!entries.length) { document.getElementById('salaryPanel').innerHTML = '<p style="color:var(--faint);font-size:13px;">Salary data accumulates over time as more jobs are enriched.</p>'; return; }
  document.getElementById('salaryPanel').innerHTML = entries.map(([role, avg]) =>
    `<div class="salary-row">
      <span class="salary-role">${role}</span>
      <span class="salary-val">S$${avg.toLocaleString()}/mo</span>
    </div>`
  ).join('');
}

function renderCategories(trends) {
  const cats = (trends.categories || []).slice(0, 8);
  const total = cats.reduce((s,c) => s+c.count, 0) || 1;
  document.getElementById('catPanel').innerHTML = cats.map(c => {
    const pct = Math.round(c.count/total*100);
    const col = CAT_COLORS[c.name] || '#94a3b8';
    return `<div style="margin-bottom:10px;">
      <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:3px;">
        <span style="color:var(--text);font-weight:500;">${c.name}</span>
        <span style="color:var(--muted);font-family:'IBM Plex Mono',monospace;">${c.count} (${pct}%)</span>
      </div>
      <div style="background:#f1f5f9;height:5px;border-radius:3px;">
        <div style="background:${col};height:5px;border-radius:3px;width:${pct}%;transition:width .5s"></div>
      </div>
    </div>`;
  }).join('') || '<div class="empty"><div class="empty-text">No data yet</div></div>';
}

function renderCompanies(trends) {
  const cos = (trends.top_companies || []).slice(0, 12);
  document.getElementById('companiesPanel').innerHTML = cos.map((c, i) =>
    `<div class="co-row">
      <span class="co-rank">${i+1}</span>
      <span class="co-name">${esc(c.company)}${c.tier===1?'<span class="badge badge-tier1" style="margin-left:5px;font-size:10px;">★</span>':''}</span>
      <span class="co-count">${c.jobs}</span>
    </div>`
  ).join('') || '<div class="empty"><div class="empty-text">No data yet</div></div>';
}

function renderSources(meta, trends) {
  const srcs = trends.sources || {};
  const entries = Object.entries(srcs).sort((a,b)=>b[1]-a[1]);
  const sourceNames = {
    mycareersfuture: 'MyCareersFuture', glints: 'Glints',
    nodeflair: 'NodeFlair', jobstreet: 'Jobstreet',
    techinasia: 'TechInAsia', wellfound: 'Wellfound', direct: 'Company Pages'
  };
  document.getElementById('sourcesPanel').innerHTML = entries.map(([src, count]) =>
    `<div style="display:flex;justify-content:space-between;padding:5px 0;border-bottom:1px solid var(--border);font-size:13px;">
      <span style="color:var(--text);">${sourceNames[src]||src}</span>
      <span style="color:var(--muted);font-family:'IBM Plex Mono',monospace;">${count}</span>
    </div>`
  ).join('') || '<div class="empty"><div class="empty-text">No data yet</div></div>';
}

function renderBrief(trends) {
  const brief = (trends.brief || '').trim();
  document.getElementById('briefText').textContent = brief || 'Weekly brief generates every Monday. Check back then for market intelligence.';
  document.getElementById('briefDate').textContent = trends.computed_at || '';
}

function switchTab(tab) {
  document.querySelectorAll('.tab').forEach((t,i) => {
    const names = ['jobs','skills','brief'];
    t.classList.toggle('active', names[i]===tab);
  });
  document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
  document.getElementById('panel-'+tab).classList.add('active');
}

function daysSince(dateStr) {
  if (!dateStr) return '';
  const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / 86400000);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  if (diff < 7) return `${diff}d ago`;
  if (diff < 30) return `${Math.floor(diff/7)}w ago`;
  return `${Math.floor(diff/30)}mo ago`;
}

function esc(s) {
  return (s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

load();
setInterval(load, 10 * 60 * 1000); // refresh every 10 min
