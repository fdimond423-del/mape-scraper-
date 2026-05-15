const QUERIES = [
  'real estate agent Dubai',
  'property broker Dubai',
  'real estate developer Dubai',
  'property builder Dubai',
  'real estate agency Dubai',
  'luxury property Dubai',
  'off plan property Dubai',
  'real estate JVC Dubai',
  'real estate Marina Dubai',
  'real estate Downtown Dubai'
];

let isCollecting = false;
let totalCount = 0;
let previewData = [];

function checkIfMaps(callback) {
  chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
    const tab = tabs[0];
    const isMaps = tab && tab.url && tab.url.includes('google.com/maps');
    callback(isMaps, tab);
  });
}

function renderNotMaps() {
  document.getElementById('app').innerHTML = `
    <div class="header">
      <div class="header-top">
        <div class="logo">D</div>
        <div class="title">Dubai RE Collector</div>
      </div>
      <div class="subtitle">Google Maps Data Extractor</div>
    </div>
    <div class="not-maps">
      <div class="not-maps-icon">🗺️</div>
      <div class="not-maps-title">Google Maps kholein</div>
      <div class="not-maps-text">Extension sirf Google Maps par kaam karta hai</div>
      <div class="steps">
        <div class="step"><div class="step-num">1</div><span>Neeche button dabao – Maps khulega</span></div>
        <div class="step"><div class="step-num">2</div><span>Search karo: <b style="color:#60a5fa">real estate agent Dubai</b></span></div>
        <div class="step"><div class="step-num">3</div><span>Extension open karo aur START dabao</span></div>
        <div class="step"><div class="step-num">4</div><span>Data collect hoga – CSV download karo</span></div>
      </div>
      <button class="open-maps-btn" onclick="openMaps()">🌍 Google Maps Kholein</button>
    </div>
  `;
}

function renderMain() {
  chrome.storage.local.get(['collected', 'isRunning'], data => {
    totalCount = data.collected ? data.collected.length : 0;
    previewData = data.collected || [];
    isCollecting = data.isRunning || false;

    const previewRows = previewData.slice(-8).reverse().map((item, i) => `
      <div class="data-row">
        <span class="row-num">${previewData.length - i}</span>
        <span class="row-name">${escHtml(item.name)}</span>
        <span class="row-phone">${item.phone ? '📞' : ''}</span>
      </div>
    `).join('');

    document.getElementById('app').innerHTML = `
      <div class="header">
        <div class="header-top">
          <div class="logo">D</div>
          <div class="title">Dubai RE Collector</div>
        </div>
        <div class="subtitle">Google Maps Data Extractor</div>
      </div>

      <div class="status-bar" style="margin:10px 16px 0">
        <div class="status-dot ${isCollecting ? 'active' : (totalCount > 0 ? 'idle' : '')}"></div>
        <span class="status-text">${isCollecting ? 'Collecting data...' : (totalCount > 0 ? 'Ready to export' : 'Ready')}</span>
        <span class="count-badge">${totalCount} records</span>
      </div>

      <div class="search-section">
        <div class="section-label">Quick Search</div>
        <div class="query-tags">
          ${QUERIES.slice(0,6).map(q => `<span class="tag" onclick="openQuery('${q}')">${q.replace(' Dubai','')}</span>`).join('')}
        </div>
        <input class="custom-input" id="customQuery" placeholder="Custom search (e.g. villa agent Palm Jumeirah)" />
        <button class="open-btn" onclick="openCustomQuery()">🔍 Maps mein search karo</button>
      </div>

      <div class="controls">
        <button class="btn btn-start" id="startBtn" onclick="startCollect()" ${isCollecting ? 'disabled' : ''}>
          ${isCollecting ? '<span class="spinner"></span> Collecting...' : '▶ Start Collect'}
        </button>
        <button class="btn btn-stop" id="stopBtn" onclick="stopCollect()" ${!isCollecting ? 'disabled' : ''}>
          ⏹ Stop
        </button>
      </div>

      <div class="stats-row">
        <div class="stat-box">
          <div class="stat-num" id="totalNum">${totalCount}</div>
          <div class="stat-label">Total</div>
        </div>
        <div class="stat-box">
          <div class="stat-num" style="color:#4ade80">${previewData.filter(d=>d.phone).length}</div>
          <div class="stat-label">With Phone</div>
        </div>
        <div class="stat-box">
          <div class="stat-num" style="color:#f59e0b">${previewData.filter(d=>d.website).length}</div>
          <div class="stat-label">With Website</div>
        </div>
      </div>

      <div class="data-preview">
        ${totalCount > 0 ? previewRows : '<div class="no-data">Abhi koi data nahi – Start dabao</div>'}
      </div>

      <div class="export-section">
        <button class="btn-export btn-csv" onclick="exportCSV()" ${totalCount === 0 ? 'style="opacity:0.4;cursor:not-allowed"' : ''}>
          📥 CSV Download (${totalCount})
        </button>
        <button class="btn-export btn-clear" onclick="clearData()">🗑 Clear</button>
      </div>
    `;
  });
}

function escHtml(str) {
  return (str||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

window.openMaps = function() {
  chrome.tabs.create({ url: 'https://www.google.com/maps/search/real+estate+agent+Dubai' });
};

window.openQuery = function(q) {
  const url = `https://www.google.com/maps/search/${encodeURIComponent(q)}`;
  chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
    chrome.tabs.update(tabs[0].id, { url });
  });
};

window.openCustomQuery = function() {
  const val = document.getElementById('customQuery').value.trim();
  if (!val) return;
  const q = val.includes('Dubai') ? val : val + ' Dubai';
  openQuery(q);
};

window.startCollect = function() {
  chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
    chrome.tabs.sendMessage(tabs[0].id, { action: 'START' }, () => {
      isCollecting = true;
      chrome.storage.local.set({ isRunning: true });
      renderMain();
      startPolling();
    });
  });
};

window.stopCollect = function() {
  chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
    chrome.tabs.sendMessage(tabs[0].id, { action: 'STOP' }, res => {
      isCollecting = false;
      chrome.storage.local.set({ isRunning: false });
      if (res && res.count !== undefined) {
        chrome.tabs.sendMessage(tabs[0].id, { action: 'GET_DATA' }, res2 => {
          if (res2 && res2.data) {
            chrome.storage.local.get(['collected'], existing => {
              const prev = existing.collected || [];
              const merged = mergeUnique(prev, res2.data);
              chrome.storage.local.set({ collected: merged }, renderMain);
            });
          } else {
            renderMain();
          }
        });
      } else {
        renderMain();
      }
    });
  });
};

function mergeUnique(arr1, arr2) {
  const names = new Set(arr1.map(d => d.name));
  const newItems = arr2.filter(d => !names.has(d.name));
  return [...arr1, ...newItems];
}

let pollTimer = null;
function startPolling() {
  if (pollTimer) clearInterval(pollTimer);
  pollTimer = setInterval(() => {
    if (!isCollecting) { clearInterval(pollTimer); return; }
    chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
      if (!tabs[0]) return;
      chrome.tabs.sendMessage(tabs[0].id, { action: 'GET_DATA' }, res => {
        if (res && res.data && res.data.length > 0) {
          chrome.storage.local.get(['collected'], existing => {
            const prev = existing.collected || [];
            const merged = mergeUnique(prev, res.data);
            chrome.storage.local.set({ collected: merged });
            totalCount = merged.length;
            previewData = merged;
            const el = document.getElementById('totalNum');
            if (el) el.textContent = totalCount;
            const badge = document.querySelector('.count-badge');
            if (badge) badge.textContent = totalCount + ' records';
          });
        }
      });
    });
  }, 2000);
}

window.exportCSV = function() {
  chrome.storage.local.get(['collected'], data => {
    const rows = data.collected || [];
    if (!rows.length) return;

    const headers = ['Name','Rating','Reviews','Category','Address','Phone','Website','Scraped At'];
    const csvRows = [headers.join(',')];

    rows.forEach(r => {
      const row = [
        `"${(r.name||'').replace(/"/g,'""')}"`,
        `"${r.rating||''}"`,
        `"${(r.reviews||'').replace(/"/g,'""')}"`,
        `"${(r.category||'').replace(/"/g,'""')}"`,
        `"${(r.address||'').replace(/"/g,'""')}"`,
        `"${r.phone||''}"`,
        `"${r.website||''}"`,
        `"${r.scraped_at||''}"`
      ];
      csvRows.push(row.join(','));
    });

    const csv = csvRows.join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const date = new Date().toISOString().slice(0,10);
    chrome.downloads.download({
      url: url,
      filename: `Dubai_RE_Data_${date}_${rows.length}records.csv`,
      saveAs: true
    });
  });
};

window.clearData = function() {
  if (!confirm('Sab data delete hoga. Sure?')) return;
  chrome.storage.local.set({ collected: [], isRunning: false });
  chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
    chrome.tabs.sendMessage(tabs[0].id, { action: 'CLEAR' }, () => {});
  });
  totalCount = 0; previewData = []; isCollecting = false;
  renderMain();
};

checkIfMaps((isMaps) => {
  if (isMaps) {
    renderMain();
  } else {
    renderNotMaps();
  }
});
