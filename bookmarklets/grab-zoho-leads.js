// Bookmarklet: Grab Zoho Leads
// الاستخدام: في صفحة Zoho Team Reports → First Contact SLA
// ------------------------------------------------------------
// النسخة التالية للقراءة والفهم فقط.
// للتثبيت الفعلي كبوكمارك، استخدم السطر في آخر الملف.

(function () {
  // دور على كل الصفوف في الصفحة
  const allRows = document.querySelectorAll('tr');
  const today = new Date().toLocaleDateString('en-GB'); // DD/MM/YYYY
  let output = '';
  let count = 0;

  allRows.forEach(row => {
    // لازم الصف يحتوي على لينك ليد
    const leadLink = row.querySelector('a[href*="/Leads/"]');
    if (!leadLink) return;

    const link = leadLink.href;
    const clientInfo = leadLink.innerText.trim();

    // ناخد كل الخلايا كمصفوفة نصوص
    const cells = Array.from(row.querySelectorAll('td'))
      .map(td => td.innerText.trim());

    // ترتيب الأعمدة في Zoho First Contact SLA:
    //   0: # (رقم مسلسل)
    //   1: Client Local Time
    //   2: Call Time
    //   3: WhatsApp Time
    //   4: First Contact
    //   5: Response Time
    //   6: Status
    const clientLocalTime = cells[1] || '';
    const callTime        = cells[2] || '';
    const whatsappTime    = cells[3] || '';
    const firstContact    = cells[4] || '';

    // Contact Evidence = أول قيمة فيها بيانات من Call/WhatsApp/FirstContact
    const evidence = [callTime, whatsappTime, firstContact]
      .find(v => v && v !== '—') || '';

    // ترتيب الأعمدة في الشيت:
    //   A: QC user (فاضي - يُملأ يدوياً)
    //   B: Zoho Link
    //   C: Client Name / Number
    //   D: Manager (فاضي)
    //   E: Assigned Employee (مش موجود في الصفحة - فاضي)
    //   F: Date
    //   G: Fresh Lead Arrival Time
    //   H: 3-Hour SLA Start
    //   I: SLA Deadline (Apps Script)
    //   J: Time Remaining (Apps Script)
    //   K: First Contact Time
    //   L: Contact Evidence
    output += [
      '',                 // A
      link,               // B
      clientInfo,         // C
      '',                 // D
      '',                 // E
      today,              // F
      clientLocalTime,    // G
      clientLocalTime,    // H
      '',                 // I
      '',                 // J
      firstContact === '—' ? '' : firstContact,  // K
      evidence,           // L
    ].join('\t') + '\n';

    count++;
  });

  if (count === 0) {
    alert('لا يوجد ليدز في هذه الصفحة. تأكد إنك في صفحة First Contact SLA.');
    return;
  }

  navigator.clipboard.writeText(output).then(() => {
    alert('تم نسخ ' + count + ' ليد.\n\nافتح الشيت واضغط Cmd+V (أو Ctrl+V) في أول صف فاضي.');
  }).catch(() => {
    prompt('انسخ البيانات دي يدوياً (Cmd+C):', output);
  });
})();

/* ============================================================
   للتثبيت كبوكمارك، انسخ السطر التالي كاملاً (يبدأ بـ javascript:):
============================================================ */

// javascript:(function(){const a=document.querySelectorAll('tr');const t=new Date().toLocaleDateString('en-GB');let o='';let c=0;a.forEach(r=>{const l=r.querySelector('a[href*="/Leads/"]');if(!l)return;const lnk=l.href;const ci=l.innerText.trim();const cells=Array.from(r.querySelectorAll('td')).map(td=>td.innerText.trim());const clt=cells[1]||'';const ct=cells[2]||'';const wt=cells[3]||'';const fc=cells[4]||'';const ev=[ct,wt,fc].find(v=>v&&v!=='—')||'';o+=['',lnk,ci,'','',t,clt,clt,'','',fc==='—'?'':fc,ev].join('\t')+'\n';c++;});if(c===0){alert('لا يوجد ليدز في هذه الصفحة');return;}navigator.clipboard.writeText(o).then(()=>alert('تم نسخ '+c+' ليد'));})();
