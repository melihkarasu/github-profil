/* Standalone Runtime Shim (github-profil) — zero-backend, zero-login, localStorage-only via VibeRuntime */
window.__VIBE_STANDALONE__ = true;
window.__VIBE_APP_ID__ = "github-profil";
if (typeof window.isLoggedIn !== 'function') window.isLoggedIn = function () { return false; };
if (typeof window.getCurrentUser !== 'function') window.getCurrentUser = function () { return null; };
if (typeof window.syncAppUserData !== 'function') window.syncAppUserData = async function () { return null; };
if (typeof window.saveAppUserData !== 'function') window.saveAppUserData = async function (aid, k, v) {
  return window.VibeRuntime ? window.VibeRuntime.storage.set(aid, k, v) : false;
};

function isGithubStandalone() {
  if (typeof window !== 'undefined' && window.__VIBE_STANDALONE__ === true) return true;
  if (typeof window !== 'undefined' && window.VibeRuntime && window.VibeRuntime.isStandalone === true) return true;
  try {
    const h = (window.location && window.location.hostname) || '';
    const p = (window.location && window.location.protocol) || '';
    return p === 'file:' || h.endsWith('.github.io');
  } catch (_) { return false; }
}

function escapeSvgXml(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function buildStandaloneGithubCardUri(user, theme, stats) {
  const themes = {
    dark: { bg1: '#0f172a', bg2: '#1e293b', border: '#334155', title: '#f8fafc', accent: '#a855f7', text: '#94a3b8' },
    cyberpunk: { bg1: '#080811', bg2: '#161129', border: '#ec4899', title: '#06b6d4', accent: '#ec4899', text: '#cbd5e1' },
    emerald: { bg1: '#062016', bg2: '#0b3524', border: '#10b981', title: '#34d399', accent: '#10b981', text: '#a7f3d0' },
    slate: { bg1: '#18181b', bg2: '#27272a', border: '#3f3f46', title: '#f4f4f5', accent: '#38bdf8', text: '#a1a1aa' }
  };
  const t = themes[theme] || themes.dark;
  const uName = escapeSvgXml(String((stats && stats.user && stats.user.name) || user).slice(0, 40));
  const uLogin = escapeSvgXml(String((stats && stats.user && stats.user.login) || user).slice(0, 40));
  const starsEarned = Number((stats && stats.totalStarsEarned) || 0);
  const starredCount = Number((stats && stats.starredCount) || 0);
  const displayStars = starsEarned > 0 ? starsEarned : starredCount;
  const starsLabel = starsEarned > 0 ? 'YILDIZLAR' : 'YILDIZLANAN';
  const repos = Number((stats && stats.user && stats.user.public_repos) || starredCount || 0);
  const followers = Number((stats && stats.user && stats.user.followers) || 0);
  const topLang = escapeSvgXml(String((stats && stats.languages && Object.keys(stats.languages)[0]) || 'Genel').slice(0, 9));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="460" height="190" viewBox="0 0 460 190" fill="none"><rect width="460" height="190" rx="16" fill="${t.bg1}" stroke="${t.border}" stroke-width="1.5"/><text x="24" y="38" fill="${t.title}" font-family="system-ui,sans-serif" font-size="16" font-weight="800">${uName}</text><text x="24" y="56" fill="${t.accent}" font-family="system-ui,sans-serif" font-size="12" font-weight="600">@${uLogin}</text><g transform="translate(24,76)"><rect x="0" y="0" width="95" height="52" rx="10" fill="${t.bg2}"/><text x="12" y="20" fill="${t.text}" font-family="system-ui,sans-serif" font-size="9" font-weight="700">${starsLabel}</text><text x="12" y="40" fill="#fbbf24" font-family="system-ui,sans-serif" font-size="15" font-weight="800">★ ${displayStars}</text><rect x="105" y="0" width="95" height="52" rx="10" fill="${t.bg2}"/><text x="117" y="20" fill="${t.text}" font-family="system-ui,sans-serif" font-size="9" font-weight="700">REPOLAR</text><text x="117" y="40" fill="#f8fafc" font-family="system-ui,sans-serif" font-size="15" font-weight="800">${repos}</text><rect x="210" y="0" width="95" height="52" rx="10" fill="${t.bg2}"/><text x="222" y="20" fill="${t.text}" font-family="system-ui,sans-serif" font-size="9" font-weight="700">TAKİPÇİLER</text><text x="222" y="40" fill="${t.accent}" font-family="system-ui,sans-serif" font-size="15" font-weight="800">${followers}</text><rect x="315" y="0" width="95" height="52" rx="10" fill="${t.bg2}"/><text x="327" y="20" fill="${t.text}" font-family="system-ui,sans-serif" font-size="9" font-weight="700">LİDER DİL</text><text x="327" y="40" fill="${t.title}" font-family="system-ui,sans-serif" font-size="13" font-weight="800">${topLang}</text></g><path d="M24 150 L436 150" stroke="${t.border}" stroke-width="1"/><text x="24" y="172" fill="${t.text}" font-family="system-ui,sans-serif" font-size="10" font-weight="500">VibeCodedApps • GitHub Developer Stats</text><text x="436" y="172" text-anchor="end" fill="${t.accent}" font-family="system-ui,sans-serif" font-size="10" font-weight="700">● LIVE STATS</text></svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

async function fetchGithubUserStandalone(username) {
  if (!/^[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}$/.test(username)) {
    return { success: false, error: 'Geçersiz GitHub kullanıcı adı formatı' };
  }
  const enc = encodeURIComponent(username);
  const [uRes, rRes, sRes] = await Promise.all([
    fetch(`https://api.github.com/users/${enc}`),
    fetch(`https://api.github.com/users/${enc}/repos?per_page=100&sort=pushed`),
    fetch(`https://api.github.com/users/${enc}/starred?per_page=100`)
  ]);
  if (uRes.status === 403 || uRes.status === 429) {
    return { success: false, error: 'GitHub API hız sınırı (saatte 60 istek) aşıldı. Lütfen daha sonra tekrar deneyin.' };
  }
  if (!uRes.ok) {
    return { success: false, error: 'GitHub kullanıcısı bulunamadı' };
  }
  const user = await uRes.json();
  const repos = rRes.ok ? await rRes.json() : [];
  const starredRaw = sRes.ok ? await sRes.json() : [];
  let totalStarsEarned = 0; let totalForks = 0; const langCounts = {};
  if (Array.isArray(repos)) {
    repos.forEach(r => {
      totalStarsEarned += (r.stargazers_count || 0);
      totalForks += (r.forks_count || 0);
      if (r.language) langCounts[r.language] = (langCounts[r.language] || 0) + 1;
    });
  }
  const starredRepos = Array.isArray(starredRaw) ? starredRaw.map(s => ({
    name: s.name, full_name: s.full_name, html_url: s.html_url, description: s.description,
    language: s.language, stargazers_count: s.stargazers_count, forks_count: s.forks_count,
    owner: { login: s.owner && s.owner.login, avatar_url: s.owner && s.owner.avatar_url }
  })) : [];
  const totalOwned = Object.values(langCounts).reduce((a, b) => a + b, 0);
  const languages = {};
  Object.entries(langCounts).sort((a, b) => b[1] - a[1]).forEach(([l, c]) => { languages[l] = totalOwned > 0 ? Math.round((c / totalOwned) * 100) : 0; });
  const sLangCounts = {};
  starredRepos.forEach(s => { if (s.language) sLangCounts[s.language] = (sLangCounts[s.language] || 0) + 1; });
  const totalStarredLang = Object.values(sLangCounts).reduce((a, b) => a + b, 0);
  const starredLanguages = {};
  Object.entries(sLangCounts).sort((a, b) => b[1] - a[1]).forEach(([l, c]) => { starredLanguages[l] = totalStarredLang > 0 ? Math.round((c / totalStarredLang) * 100) : 0; });
  const topRepos = Array.isArray(repos) ? [...repos].sort((a, b) => (b.stargazers_count || 0) - (a.stargazers_count || 0)).slice(0, 6) : [];
  return {
    success: true,
    user: { login: user.login, name: user.name || user.login, avatar_url: user.avatar_url, html_url: user.html_url, bio: user.bio, company: user.company, location: user.location, blog: user.blog, public_repos: user.public_repos, followers: user.followers, following: user.following, created_at: user.created_at },
    totalStars: totalStarsEarned, totalStarsEarned, totalStarred: starredRepos.length, starredCount: starredRepos.length,
    totalForks, languages, starredLanguages, hasOwnedLanguages: Object.keys(languages).length > 0, hasStarredLanguages: Object.keys(starredLanguages).length > 0,
    topRepos, starredRepos
  };
}

// XSS Prevention: HTML escape utility
function escapeHtml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function safeCopyToClipboard(text, msg) {
  if (window.copyToClipboard) {
    window.copyToClipboard(text, msg);
    return;
  }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => {
      if (window.showToast) window.showToast('' + (msg || 'Panoya kopyalandı!'));
    }).catch(() => fallbackExecCopy(text, msg));
  } else {
    fallbackExecCopy(text, msg);
  }
}
function fallbackExecCopy(text, msg) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand('copy');
    if (window.showToast) window.showToast('' + (msg || 'Panoya kopyalandı!'));
  } catch(e) {
    if (window.showToast) window.showToast('Kopyalama başarısız');
  }
  document.body.removeChild(ta);
}

let currentCardTheme = 'dark';
        let currentStatsData = null;

        const LANG_COLORS = {
          JavaScript: '#f7df1e',
          TypeScript: '#3178c6',
          Python: '#3572a5',
          HTML: '#e34c26',
          CSS: '#563d7c',
          Rust: '#dea584',
          Go: '#00add8',
          'C++': '#f34b7d',
          C: '#555555',
          Java: '#b07219',
          PHP: '#4f5d95',
          Ruby: '#701516',
          Shell: '#89e051',
          Vue: '#41b883',
          Kotlin: '#a97bff',
          Swift: '#f05138'
        };

        // 1. Analizi Çalıştır
        async function runGithubAnalysis(customUser = null) {
          const user = (customUser || document.getElementById('input-github-user').value).trim().replace(/^@/, '');
          if (!user) return;

          showLoading(true);

          try {
            const data = isGithubStandalone()
              ? await fetchGithubUserStandalone(user)
              : await (await fetch(`/api/github/user?username=${encodeURIComponent(user)}`)).json();

            if (!data.success) {
              throw new Error(data.error || 'Kullanıcı bulunamadı');
            }

            currentStatsData = data;
            renderUserDashboard(data);
            setCardTheme(currentCardTheme || 'dark');
          } catch(err) {
            showToast('Hata: ' + err.message);
          } finally {
            showLoading(false);
          }
        }

        function quickAnalyze(user) {
          document.getElementById('input-github-user').value = user;
          runGithubAnalysis(user);
        }

        function showLoading(show) {
          const spin = document.getElementById('loading-spinner');
          const area = document.getElementById('github-results-area');
          if (show) {
            spin.classList.remove('hidden');
            area.classList.add('opacity-40', 'pointer-events-none');
          } else {
            spin.classList.add('hidden');
            area.classList.remove('opacity-40', 'pointer-events-none');
          }
        }

        // 2. Paneli Ekrana Çiz
        function renderUserDashboard(data) {
          const u = data.user;
          document.getElementById('user-avatar').src = u.avatar_url;
          document.getElementById('user-name').innerText = u.name || u.login;
          document.getElementById('user-login-link').innerText = '@' + u.login;
          document.getElementById('user-login-link').href = u.html_url;
          document.getElementById('user-bio').innerText = u.bio || 'Henüz bir biyografi eklenmemiş.';

          // Kıdem Rozeti
          const years = new Date().getFullYear() - new Date(u.created_at).getFullYear();
          document.getElementById('badge-join-date').innerText = `${years > 0 ? years + ' yıldır üye' : 'Yeni üye'}`;
          
          let rank = 'Junior Explorer';
          if (u.public_repos > 50 || data.totalStars > 100) rank = 'Master Architect ';
          else if (u.public_repos > 20 || data.totalStars > 20) rank = 'Senior Hacker ';
          else if (years >= 2) rank = 'Active Developer ';
          document.getElementById('badge-dev-rank').innerText = rank;

          // Meta Bilgileri
          document.getElementById('meta-company').innerText = u.company ? '' + u.company : '';
          document.getElementById('meta-location').innerText = u.location ? '' + u.location : '';
          const blogEl = document.getElementById('meta-blog');
          if (u.blog) {
            blogEl.innerText = '' + u.blog.replace(/^https?:\/\//, '');
            blogEl.href = u.blog.startsWith('http') ? u.blog : 'https://' + u.blog;
            blogEl.classList.remove('hidden');
          } else {
            blogEl.classList.add('hidden');
          }

          // Sayaçlar (Hata vermeyen güvenli atamalar)
          const elStars = document.getElementById('stat-stars');
          const elStarred = document.getElementById('stat-starred');
          const elRepos = document.getElementById('stat-repos');
          const elFollowers = document.getElementById('stat-followers');
          const elFollowing = document.getElementById('stat-following');

          if (elStars) elStars.innerText = '' + (data.totalStarsEarned || data.totalStars || 0).toLocaleString('tr-TR');
          if (elStarred) elStarred.innerText = '' + (data.starredCount || 0).toLocaleString('tr-TR');
          if (elRepos) elRepos.innerText = (u.public_repos || 0).toLocaleString('tr-TR');
          if (elFollowers) elFollowers.innerText = (u.followers !== undefined ? u.followers : 0).toLocaleString('tr-TR');
          if (elFollowing) elFollowing.innerText = (u.following !== undefined ? u.following : 0).toLocaleString('tr-TR');

          // Diller (Varsayılan olarak kendi repoları varsa onu, yoksa takip edilenleri aç)
          if (data.hasOwnedLanguages) {
            switchLangTab('owned');
          } else {
            switchLangTab('starred');
          }

          // Repolar (Hem Yıldızlanan hem de Kendi Repoları)
          renderTopRepos(data.topRepos);
          renderStarredRepos(data.starredRepos);

          const elCountStarred = document.getElementById('tab-count-starred');
          const elCountOwned = document.getElementById('tab-count-owned');
          if (elCountStarred) elCountStarred.innerText = (data.starredRepos || []).length;
          if (elCountOwned) elCountOwned.innerText = (data.topRepos || []).length;

          // Eğer kullanıcının kendi reposu yoksa doğrudan Yıldızlanan Repolar sekmesini aç
          if (!data.topRepos || data.topRepos.length === 0) {
            switchRepoTab('starred');
          } else {
            switchRepoTab('owned');
          }
        }

        function switchRepoTab(tab) {
          const btnStarred = document.getElementById('tab-btn-starred');
          const btnOwned = document.getElementById('tab-btn-owned');
          const gridStarred = document.getElementById('starred-repos-grid');
          const gridOwned = document.getElementById('owned-repos-grid');
          const hint = document.getElementById('repo-view-hint');

          if (tab === 'starred') {
            btnStarred.className = 'px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-purple-600 text-white transition shadow-sm flex items-center gap-1.5 cursor-pointer';
            btnOwned.className = 'px-4 py-2 rounded-xl text-xs sm:text-sm font-medium text-mistral-ink font-bold bg-mistral-cream hover:bg-mistral-cream-deeper text-mistral-ink border border-mistral-beige-deep transition flex items-center gap-1.5 cursor-pointer';
            gridStarred.classList.remove('hidden');
            gridOwned.classList.add('hidden');
            if (hint) hint.innerText = 'Geliştiricinin yıldızladığı (starred) favori projeler';
          } else {
            btnOwned.className = 'px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-purple-600 text-white transition shadow-sm flex items-center gap-1.5 cursor-pointer';
            btnStarred.className = 'px-4 py-2 rounded-xl text-xs sm:text-sm font-medium text-mistral-ink font-bold bg-mistral-cream hover:bg-mistral-cream-deeper text-mistral-ink border border-mistral-beige-deep transition flex items-center gap-1.5 cursor-pointer';
            gridOwned.classList.remove('hidden');
            gridStarred.classList.add('hidden');
            if (hint) hint.innerText = 'Geliştiricinin bizzat sahip olduğu herkese açık repolar';
          }
        }

function safeHttpUrl(url) {
  try {
    const u = new URL(String(url || ''));
    return (u.protocol === 'https:' || u.protocol === 'http:') ? escapeHtml(u.href) : '#';
  } catch { return '#'; }
}

        function renderStarredRepos(starred) {
          const grid = document.getElementById('starred-repos-grid');
          if (!starred || starred.length === 0) {
            grid.textContent = "Yıldızlanmış repo bulunamadı.";
            return;
          }

          window.vibeSetHTML(grid, starred.map(r => `
            <div class="repo-card p-4 rounded-2xl bg-white border border-mistral-hairline hover:border-purple-400 hover:shadow-md transition duration-200 flex flex-col justify-between">
              <div>
                <div class="flex items-center gap-2 mb-2">
                  ${r.owner?.avatar_url ? `<img src="${safeHttpUrl(r.owner.avatar_url)}" class="w-4 h-4 rounded-full" alt="owner">` : ''}
                  <span class="text-[11px] font-mono text-mistral-stone truncate">${escapeHtml(r.full_name || r.name)}</span>
                </div>
                <a href="${safeHttpUrl(r.html_url)}" target="_blank" rel="noopener" class="font-bold text-sm text-purple-600 hover:underline truncate block">
                  ${escapeHtml(r.name)}
                </a>
                <p class="text-xs text-mistral-slate mt-1.5 line-clamp-2 leading-relaxed">
                  ${escapeHtml(r.description || 'Açıklama bulunmuyor.')}
                </p>
              </div>

              <div class="pt-3 border-t border-mistral-hairline flex items-center justify-between mt-3 text-xs font-mono text-mistral-slate">
                <span class="flex items-center gap-1 text-mistral-slate">
                  <span class="w-2 h-2 rounded-full" data-vibe-bg="${LANG_COLORS[r.language] || '#a855f7'}"></span>
                  ${escapeHtml(r.language || 'Düz Metin')}
                </span>
                <div class="flex items-center gap-3 font-semibold text-mistral-ink">
                  <span class="text-amber-500 font-bold">${Number(r.stargazers_count || 0).toLocaleString('en-US')}</span>
                  <span>${Number(r.forks_count || 0).toLocaleString('en-US')}</span>
                </div>
              </div>
            </div>
          `).join(''));
        }

        function switchLangTab(tab) {
          const btnStarred = document.getElementById('tab-lang-starred');
          const btnOwned = document.getElementById('tab-lang-owned');
          const desc = document.getElementById('lang-tab-desc');

          if (!currentStatsData) return;

          if (tab === 'starred') {
            if (btnStarred) btnStarred.className = 'px-3.5 py-1.5 rounded-xl text-xs font-bold bg-purple-600 text-white transition shadow-sm flex items-center gap-1.5 cursor-pointer';
            if (btnOwned) btnOwned.className = 'px-3.5 py-1.5 rounded-xl text-xs font-medium text-mistral-ink font-bold bg-mistral-cream hover:bg-mistral-cream-deeper text-mistral-ink border border-mistral-beige-deep transition flex items-center gap-1.5 cursor-pointer';
            if (desc) desc.innerText = 'Geliştiricinin GitHub üzerinde yıldızladığı (starred) açık kaynak projelerin teknoloji ve dil dağılımı:';
            renderLanguageBreakdown(currentStatsData.starredLanguages || {}, true);
          } else {
            if (btnOwned) btnOwned.className = 'px-3.5 py-1.5 rounded-xl text-xs font-bold bg-purple-600 text-white transition shadow-sm flex items-center gap-1.5 cursor-pointer';
            if (btnStarred) btnStarred.className = 'px-3.5 py-1.5 rounded-xl text-xs font-medium text-mistral-ink font-bold bg-mistral-cream hover:bg-mistral-cream-deeper text-mistral-ink border border-mistral-beige-deep transition flex items-center gap-1.5 cursor-pointer';
            if (desc) desc.innerText = 'Geliştiricinin bizzat kod yazdığı ve sahip olduğu herkese açık repolarındaki dil dağılımı:';
            renderLanguageBreakdown(currentStatsData.languages || {}, false);
          }
        }

        function renderLanguageBreakdown(langs, isStarred = false) {
          const bar = document.getElementById('lang-bar-container');
          const cards = document.getElementById('lang-cards-container');
          const topBadge = document.getElementById('top-lang-badge');

          if (!bar || !cards) return;

          const langKeys = Object.keys(langs || {});
          if (langKeys.length === 0) {
            window.vibeSetHTML(bar, '<div class="w-full h-full bg-slate-100"></div>');
            window.vibeSetHTML(cards, `<div class="col-span-full py-6 text-center text-xs text-mistral-stone">${isStarred ? 'Yıldızlanan projelerde dil verisi bulunamadı.' : 'Henüz bizzat oluşturulmuş herkese açık bir kod deposu bulunmuyor.'}</div>`);
            if (topBadge) topBadge.innerText = 'Veri Yok';
            return;
          }

          if (topBadge) topBadge.innerText = (isStarred ? 'İlgi Odağı: ' : 'Lider Dil: ') + langKeys[0];

          // İlerleme çubuğu
          window.vibeSetHTML(bar, langKeys.map(lang => {
            const pct = langs[lang];
            const color = LANG_COLORS[lang] || '#a855f7';
            return `<div class="h-full lang-progress-bar" data-vibe-w="${pct}%" data-vibe-bg="${color}" title="${escapeHtml(lang)}: %${pct}"></div>`;
          }).join(''));

          // Kartlar
          window.vibeSetHTML(cards, langKeys.slice(0, 10).map(lang => {
            const pct = langs[lang];
            const color = LANG_COLORS[lang] || '#a855f7';
            return `
              <div class="p-2.5 rounded-xl bg-white border border-mistral-hairline flex items-center justify-between">
                <div class="flex items-center gap-2 truncate">
                  <span class="w-2.5 h-2.5 rounded-full shrink-0" data-vibe-bg="${color}"></span>
                  <span class="font-bold text-xs text-mistral-ink truncate">${escapeHtml(lang)}</span>
                </div>
                <span class="text-xs font-mono font-bold text-mistral-slate ml-1">%${pct}</span>
              </div>
            `;
          }).join(''));
        }

        function renderTopRepos(repos) {
          const grid = document.getElementById('owned-repos-grid');
          if (!grid) return;

          if (!repos || repos.length === 0) {
            grid.textContent = "Herkese açık repo bulunamadı.";
            return;
          }

          window.vibeSetHTML(grid, repos.slice(0, 6).map(r => `
            <div class="repo-card p-4 rounded-2xl bg-white border border-mistral-hairline transition flex flex-col justify-between">
              <div>
                <a href="${safeHttpUrl(r.html_url)}" target="_blank" rel="noopener" class="font-bold text-sm text-purple-400 hover:underline truncate block">
                  ${escapeHtml(r.name)}
                </a>
                <p class="text-xs text-mistral-slate mt-1.5 line-clamp-2 leading-relaxed">
                  ${escapeHtml(r.description || 'Açıklama bulunmuyor.')}
                </p>
              </div>

              <div class="pt-3 border-t border-mistral-hairline flex items-center justify-between mt-3 text-xs font-mono text-mistral-slate">
                <span class="flex items-center gap-1 text-mistral-slate">
                  <span class="w-2 h-2 rounded-full" data-vibe-bg="${LANG_COLORS[r.language] || '#a855f7'}"></span>
                  ${escapeHtml(r.language || 'Düz Metin')}
                </span>
                <div class="flex items-center gap-3">
                  <span>${Number(r.stargazers_count || 0)}</span>
                  <span>${Number(r.forks_count || 0)}</span>
                </div>
              </div>
            </div>
          `).join(''));
        }

        // 3. Dinamik SVG Rozet Üretimi
        function setCardTheme(theme) {
          currentCardTheme = theme;
          ['dark', 'cyberpunk', 'emerald', 'slate'].forEach(t => {
            const btn = document.getElementById('ct-' + t);
            if (btn) {
              if (t === theme) {
                btn.className = 'px-3 py-1 rounded-lg font-bold bg-purple-600 text-white transition shadow';
              } else {
                btn.className = 'px-3 py-1 rounded-lg font-bold text-mistral-slate hover:text-mistral-ink hover:bg-mistral-cream transition';
              }
            }
          });

          const user = (document.getElementById('input-github-user').value || 'melihkarasu').trim().replace(/^@/, '');
          generateSvgCardPreview(user, theme);
        }

        function generateSvgCardPreview(user, theme) {
          const container = document.getElementById('svg-card-preview');
          if (isGithubStandalone()) {
            const dataUri = buildStandaloneGithubCardUri(user, theme, currentStatsData);
            window.vibeSetHTML(container, `<img src="${dataUri}" alt="GitHub Stats Card" class="vibe-min-h-190 shadow-2xl rounded-2xl max-w-full block">`);
            const mdSnippet = `[![GitHub Stats](${dataUri})](${window.location.href})`;
            const htmlSnippet = `<a href="${escapeHtml(window.location.href)}" target="_blank" rel="noopener noreferrer"><img src="${dataUri}" alt="GitHub Profil Analitiği" /></a>`;
            document.getElementById('snippet-md').value = mdSnippet;
            document.getElementById('snippet-html').value = htmlSnippet;
            return;
          }
          const baseUrl = window.location.origin;
          const cleanUser = encodeURIComponent(user);
          const cleanTheme = encodeURIComponent(theme);
          const cardUrl = `${baseUrl}/api/github/card?user=${cleanUser}&theme=${cleanTheme}`;

          // İlk açılışta ve her tema değişiminde tarayıcı önbellek takılmasını önlemek için canlı render
          window.vibeSetHTML(container, `<img src="${cardUrl}&t=${Date.now()}" alt="GitHub Stats Card" class="vibe-min-h-190 shadow-2xl rounded-2xl max-w-full block">`);

          const mdSnippet = `[![GitHub Stats](${cardUrl})](${baseUrl}/app/github-analitik)`;
          const htmlSnippet = `<a href="${baseUrl}/app/github-analitik" target="_blank" rel="noopener noreferrer"><img src="${cardUrl}" alt="GitHub Profil Analitiği" /></a>`;

          document.getElementById('snippet-md').value = mdSnippet;
          document.getElementById('snippet-html').value = htmlSnippet;
        }

        function copySnippet(type) {
          const el = (type === 'md') ? document.getElementById('snippet-md') : document.getElementById('snippet-html');
          if (!el) return;
          const msg = (type === 'md' ? 'Markdown' : 'HTML') + ' kodu panoya kopyalandı!';
          safeCopyToClipboard(el.value, msg);
        }

        function showToast(msg) {
          const toast = document.getElementById('github-toast');
          toast.innerText = msg;
          toast.classList.remove('hidden');
          setTimeout(() => toast.classList.add('hidden'), 3500);
        }

        document.addEventListener('DOMContentLoaded', () => {
          runGithubAnalysis('melihkarasu');
        });
