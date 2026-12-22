// Chrome Extension: Zoho QC Grabber
// --------------------------------------------------------
// لما المستخدم يضغط أيقونة الإضافة، يشغّل scraper في كل الـ frames،
// والإطار اللي فيه بيانات هو اللي ينسخ للـ clipboard.

chrome.action.onClicked.addListener(async (tab) => {
  try {
    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id, allFrames: true },
      func: grabAndCopy
    });

    // لو مفيش أي frame لقى ليدز، نبلّغ المستخدم
    const hits = results.filter(r => r.result && r.result.count > 0);
    if (hits.length === 0) {
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: () => alert('لا يوجد ليدز في أي frame. تأكد إنك في صفحة First Contact SLA.')
      });
    }
  } catch (err) {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: (msg) => alert('خطأ: ' + msg),
      args: [String(err)]
    });
  }
});

// الدالة اللي تشتغل داخل كل frame
function grabAndCopy() {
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

  if (count === 0) return { count: 0 };

  // الإطار اللي فيه بيانات هو اللي ينسخ
  navigator.clipboard.writeText(output).then(function () {
    alert('تم نسخ ' + count + ' ليد.\nافتح الشيت واضغط Cmd+V في A2.');
  }).catch(function (err) {
    alert('تم استخراج ' + count + ' ليد، لكن فشل النسخ التلقائي.\nالخطأ: ' + err);
  });

  return { count: count };
}
