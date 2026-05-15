let collectedData = [];
let isCollecting = false;
let scrollInterval = null;

function extractBusinessData() {
  const results = [];
  const listItems = document.querySelectorAll('[role="feed"] > div, .Nv2PK, .lI9IFe');
  
  listItems.forEach(item => {
    try {
      const nameEl = item.querySelector('.qBF1Pd, .fontHeadlineSmall, [aria-label]');
      const ratingEl = item.querySelector('.MW4etd, .ZkP5Je');
      const reviewEl = item.querySelector('.UY7F9, .RDApEe');
      const categoryEl = item.querySelector('.W4Efsd span, .DkEaL');
      const addressEl = item.querySelector('.W4Efsd:last-child span, .lI9IFe .W4Efsd span:last-child');
      const phoneEl = item.querySelector('[data-dtype="d3ph"] .Io6YTe, .W4Efsd span[aria-label*="phone"]');
      const websiteEl = item.querySelector('[data-dtype="d3ifr"] .Io6YTe, a[href*="http"]:not([href*="google"])');

      const name = nameEl ? nameEl.textContent.trim() : '';
      if (!name || name.length < 2) return;

      const entry = {
        name: name,
        rating: ratingEl ? ratingEl.textContent.trim() : '',
        reviews: reviewEl ? reviewEl.textContent.replace(/[()]/g, '').trim() : '',
        category: categoryEl ? categoryEl.textContent.trim() : '',
        address: addressEl ? addressEl.textContent.trim() : '',
        phone: phoneEl ? phoneEl.textContent.trim() : '',
        website: websiteEl ? (websiteEl.href || websiteEl.textContent.trim()) : '',
        scraped_at: new Date().toISOString()
      };

      const isDupe = collectedData.some(d => d.name === entry.name);
      if (!isDupe && entry.name) {
        results.push(entry);
      }
    } catch(e) {}
  });

  return results;
}

function extractDetailPanel() {
  try {
    const panel = document.querySelector('[role="main"]');
    if (!panel) return null;

    const nameEl = panel.querySelector('h1.DUwDvf, h1.fontHeadlineLarge');
    if (!nameEl) return null;

    const name = nameEl.textContent.trim();
    if (!name) return null;

    const ratingEl = panel.querySelector('.F7nice span[aria-hidden]');
    const reviewEl = panel.querySelector('.F7nice span[aria-label*="review"]');
    const categoryEl = panel.querySelector('.DkEaL, button.DkEaL');
    
    const phoneEl = Array.from(panel.querySelectorAll('[data-item-id*="phone"] .fontBodyMedium')).find(el => /^\+?[\d\s\-()]+$/.test(el.textContent.trim()));
    const websiteEl = panel.querySelector('[data-item-id*="authority"] a, a[data-item-id*="authority"]');
    
    const addressEl = Array.from(panel.querySelectorAll('[data-item-id="address"] .fontBodyMedium, .rogA2c .Io6YTe')).find(el => el.textContent.trim().length > 5);

    return {
      name: name,
      rating: ratingEl ? ratingEl.textContent.trim() : '',
      reviews: reviewEl ? reviewEl.getAttribute('aria-label') || '' : '',
      category: categoryEl ? categoryEl.textContent.trim() : '',
      address: addressEl ? addressEl.textContent.trim() : '',
      phone: phoneEl ? phoneEl.textContent.trim() : '',
      website: websiteEl ? websiteEl.href : '',
      scraped_at: new Date().toISOString()
    };
  } catch(e) {
    return null;
  }
}

function scrollAndCollect() {
  const feed = document.querySelector('[role="feed"]');
  if (feed) {
    feed.scrollBy(0, 400);
  } else {
    window.scrollBy(0, 400);
  }
  
  const newData = extractBusinessData();
  const detail = extractDetailPanel();
  
  if (detail && !collectedData.some(d => d.name === detail.name)) {
    collectedData.push(detail);
  }
  
  newData.forEach(item => {
    if (!collectedData.some(d => d.name === item.name)) {
      collectedData.push(item);
    }
  });

  chrome.runtime.sendMessage({ 
    type: 'COUNT_UPDATE', 
    count: collectedData.length 
  });
}

chrome.runtime.onMessage.addListener((msg, sender, respond) => {
  if (msg.action === 'START') {
    isCollecting = true;
    collectedData = [];
    scrollInterval = setInterval(scrollAndCollect, 1800);
    respond({ status: 'started' });
  }
  
  if (msg.action === 'STOP') {
    isCollecting = false;
    if (scrollInterval) clearInterval(scrollInterval);
    respond({ status: 'stopped', count: collectedData.length });
  }
  
  if (msg.action === 'GET_DATA') {
    respond({ data: collectedData });
  }
  
  if (msg.action === 'CLEAR') {
    collectedData = [];
    respond({ status: 'cleared' });
  }
  
  return true;
});
