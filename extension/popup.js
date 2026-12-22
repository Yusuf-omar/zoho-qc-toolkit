// Popup script for Zoho QC Grabber
// --------------------------------------

const $ = (id) => document.getElementById(id);
const pageInfo = $('pageInfo');
const status = $('status');
const count = $('count');
const grabSlaBtn = $('grabSla');
const extractBtn = $('extractTime');
const exportBtn = $('exportAll');
const clearBtn = $('clearAll');

// -------- حدد نوع الصفحة الحالية --------
async function detectPage() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const url = tab?.url || '';

  const isSla = url.includes('crm.zoho.com/crm/long') || url.includes('one.zoho.com');
  const isLead = /crm\.zoho\.com\/crm\/(?:org\d+\/)?tab\/Leads\/\d+/.test(url);

  if (isSla) {
    pageInfo.textContent = '📋 صفحة First Contact SLA';
    grabSlaBtn.disabled = false;
  } else if (isLead) {
    pageInfo.textContent = '👤 صفحة عميل مفردة';
    extractBtn.disabled = false;
  } else {
    pageInfo.textContent = '⚠️ افتح صفحة Zoho لاستخدام الأزرار';
  }

  return { tab, url, isSla, isLead };
}

// -------- حدّث العداد --------
async function updateCount() {
  const data = await chrome.storage.local.get('entries');
  const entries = data.entries || [];
  count.textContent = entries.length;
}

// -------- زر: استخرج 50 ليد من SLA page --------
grabSlaBtn.addEventListener('click', async () => {
  const { tab } = await detectPage();
  showStatus('جاري السحب...');

  try {
    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id, allFrames: true },
      func: scrapeSlaFrame
    });

    const hit = results.find(r => r.result && r.result.count > 0);
    if (!hit) {
      showStatus('❌ لم يتم العثور على ليدز', true);
      return;
    }

    await chrome.scripting.executeScript({
      target: { tabId: tab.id, frameIds: [0] },
      func: copyToClipboard,
      args: [hit.result.output]
    });

    showStatus(`✅ تم نسخ ${hit.result.count} ليد للـ clipboard`);
  } catch (err) {
    showStatus('خطأ: ' + err.message, true);
  }
});

// -------- زر: استخرج وقت التواصل من كارت العميل --------
extractBtn.addEventListener('click', async () => {
  const { tab, url } = await detectPage();
  showStatus('جاري القراءة من الشات...');

  try {
    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id, allFrames: true },
      func: scrapeChatIframe
    });

    const hit = results.find(r => r.result && r.result.time);
    if (!hit) {
      showStatus('❌ لم يتم العثور على رسالة من الموظف في الشات', true);
      return;
    }

    // خزّن في storage
    const data = await chrome.storage.local.get('entries');
    const entries = data.entries || [];
    // شيل أي entry قديم لنفس الليد
    const filtered = entries.filter(e => e.url !== url);
    filtered.push({ url: url, time: hit.result.time, name: hit.result.leadName });
    await chrome.storage.local.set({ entries: filtered });

    await updateCount();
    showStatus(`✅ ${hit.result.time} محفوظ`);
  } catch (err) {
    showStatus('خطأ: ' + err.message, true);
  }
});

// -------- زر: Export كل الأوقات للـ clipboard --------
exportBtn.addEventListener('click', async () => {
  const data = await chrome.storage.local.get('entries');
  const entries = data.entries || [];

  if (entries.length === 0) {
    showStatus('⚠️ مفيش أي أوقات محفوظة', true);
    return;
  }

  // بننتج صفوف بنفس تنسيق Staging - فاضية ماعدا B (link), K (time), L (evidence)
  let tsv = '';
  for (const e of entries) {
    tsv += ['', e.url, e.name || '', '', '', '', '', '', '', '', e.time, e.time].join('\t') + '\n';
  }

  const { tab } = await chrome.tabs.query({ active: true, currentWindow: true }).then(r => ({ tab: r[0] }));
  try {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id, frameIds: [0] },
      func: copyToClipboard,
      args: [tsv]
    });
    showStatus(`✅ تم نسخ ${entries.length} صف للـ clipboard`);
  } catch (err) {
    // fallback: write directly from popup
    try {
      await navigator.clipboard.writeText(tsv);
      showStatus(`✅ تم نسخ ${entries.length} صف`);
    } catch (err2) {
      showStatus('خطأ في النسخ: ' + err2.message, true);
    }
  }
});

// -------- زر: Clear --------
clearBtn.addEventListener('click', async () => {
  if (!confirm('هل تريد حذف كل الأوقات المحفوظة؟')) return;
  await chrome.storage.local.set({ entries: [] });
  await updateCount();
  showStatus('🗑️ تم المسح');
});

// -------- Helpers --------
function showStatus(msg, isError) {
  status.textContent = msg;
  status.className = isError ? 'error' : '';
  if (!isError) setTimeout(() => { status.textContent = ''; }, 4000);
}

// ============================================================
// الدوال اللي تشتغل جوّا الصفحة
// ============================================================

// Scraper لصفحة SLA (داخل الـ iframe)
function scrapeSlaFrame() {
  const rows = document.querySelectorAll('tr');
  const yr = new Date().getFullYear();
  const today = new Date().toLocaleDateString('en-GB');
  let output = '';
  let count = 0;

  const pd = (s) => (!s || s === '—') ? '' : s.replace(',', ' ' + yr);
  const gc = (r, n) => {
    const e = r.querySelector('[data-col="' + n + '"]');
    if (!e) return '';
    const t = e.innerText.trim();
    return t === '—' ? '' : t;
  };

  rows.forEach((r) => {
    const l = r.querySelector('a[href*="/Leads/"]');
    if (!l) return;
    const cn = l.innerText.trim();
    const ph = gc(r, 'phone');
    const em = gc(r, 'owner') || gc(r, 'rep');
    const ar = pd(gc(r, 'leadCreatedAt'));
    const cs = pd(gc(r, 'clockStartAt')) || ar;
    const fc = pd(gc(r, 'firstCallAt'));
    const fw = pd(gc(r, 'firstWhAt'));
    const fct = pd(gc(r, 'firstContactAt'));
    const ev = fc || fw || fct;
    const ci = ph ? cn + ' / ' + ph : cn;
    output += ['', l.href, ci, '', em, today, ar, cs, '', '', fct, ev].join('\t') + '\n';
    count++;
  });

  return { count, output };
}

// Scraper للشات (داخل الـ chat iframe)
function scrapeChatIframe() {
  // دور على أول رسالة outgoing (من الموظف)
  const firstOutgoing = document.querySelector('.msg-row.outgoing .bubble-timestamp');
  if (!firstOutgoing) return { time: null };

  // استخرج الوقت (قبل الـ · client time)
  let timeText = '';
  for (const node of firstOutgoing.childNodes) {
    if (node.nodeType === Node.TEXT_NODE) {
      timeText += node.textContent;
    }
  }
  timeText = timeText.trim();

  // دور على آخر day-separator قبل الرسالة (التاريخ)
  const allSeparators = document.querySelectorAll('.day-separator');
  let dayText = '';
  const firstMsg = document.querySelector('.msg-row.outgoing');
  for (const sep of allSeparators) {
    if (firstMsg && sep.compareDocumentPosition(firstMsg) & Node.DOCUMENT_POSITION_FOLLOWING) {
      dayText = sep.innerText.trim();
    }
  }

  // دمج التاريخ + الوقت لصيغة يفهمها Google Sheets
  // dayText مثلاً "22/12/2026", timeText مثلاً "10:35 PM"
  let fullTime = '';
  if (dayText && timeText) {
    // نحوّل "22/12/2026" إلى "22 Dec 2026"
    const parts = dayText.split('/');
    if (parts.length === 3) {
      const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
      const mon = months[parseInt(parts[1], 10) - 1];
      fullTime = parts[0] + ' ' + mon + ' ' + parts[2] + ' ' + timeText;
    } else {
      fullTime = dayText + ' ' + timeText;
    }
  } else {
    fullTime = timeText || dayText;
  }

  // دور على اسم العميل من header
  const header = document.querySelector('.chat-header-summary');
  const leadName = header ? header.innerText.split('·')[0].trim() : '';

  return { time: fullTime, leadName: leadName };
}

// Copy helper مع fallback
function copyToClipboard(text) {
  const doCopy = () => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(() => true).catch(() => fallback());
    }
    return Promise.resolve(fallback());
  };
  function fallback() {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) {
      return false;
    }
  }
  return doCopy();
}

// ============================================================
// Init
// ============================================================
detectPage();
updateCount();
