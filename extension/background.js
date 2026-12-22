// Chrome Extension: Zoho QC Grabber
// --------------------------------------------------------
// 1. يبحث في كل الـ frames عن الصف
// 2. يجيب البيانات من الإطار اللي فيه ليدز
// 3. ينسخها من الـ top frame (اللي عنده focus)

chrome.action.onClicked.addListener(async (tab) => {
  try {
    // الخطوة 1: scrape في كل الـ frames
    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id, allFrames: true },
      func: scrapeFrame
    });

    const hit = results.find(r => r.result && r.result.count > 0);

    if (!hit) {
      await chrome.scripting.executeScript({
        target: { tabId: tab.id, frameIds: [0] },
        func: () => alert('لا يوجد ليدز في أي frame. تأكد إنك في صفحة First Contact SLA.')
      });
      return;
    }

    // الخطوة 2: ننسخ من الـ top frame (frameId = 0) اللي عنده focus
    await chrome.scripting.executeScript({
      target: { tabId: tab.id, frameIds: [0] },
      func: copyToClipboard,
      args: [hit.result.output, hit.result.count]
    });

  } catch (err) {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id, frameIds: [0] },
      func: (msg) => alert('خطأ: ' + msg),
      args: [String(err)]
    });
  }
});

// يشتغل داخل كل frame، يرجّع البيانات اللي لقاها
function scrapeFrame() {
  const rows = document.querySelectorAll('tr');
  const yr = new Date().getFullYear();
  const today = new Date().toLocaleDateString('en-GB');
  let output = '';
  let count = 0;

  const pd = function (s) {
    if (!s || s === '—') return '';
    return s.replace(',', ' ' + yr);
  };

  const gc = function (r, n) {
    const e = r.querySelector('[data-col="' + n + '"]');
    if (!e) return '';
    const t = e.innerText.trim();
    return t === '—' ? '' : t;
  };

  rows.forEach(function (r) {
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

  return { count: count, output: output };
}

// يشتغل داخل الـ top frame (اللي عنده focus)، ينسخ البيانات ويعرض الرسالة
function copyToClipboard(output, count) {
  const doCopy = function () {
    // محاولة الطريقة الحديثة أولاً
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(output)
        .then(function () { return true; })
        .catch(function () { return fallbackCopy(); });
    }
    return Promise.resolve(fallbackCopy());
  };

  // طريقة قديمة لكنها تعمل حتى بدون document.focus
  function fallbackCopy() {
    try {
      const ta = document.createElement('textarea');
      ta.value = output;
      ta.style.position = 'fixed';
      ta.style.top = '0';
      ta.style.left = '0';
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

  doCopy().then(function (ok) {
    if (ok) {
      alert('تم نسخ ' + count + ' ليد.\nافتح الشيت واضغط Cmd+V في A2.');
    } else {
      alert('استخرج ' + count + ' ليد لكن النسخ فشل. حاول مرة أخرى.');
    }
  });
}
