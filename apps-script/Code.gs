/**
 * QC Fresh and Recycling Tracker - Apps Script
 * ------------------------------------------------
 * أدوات مساعدة لمراقبة Jودة SLA على عملاء First Contact
 *
 * التثبيت:
 *   1. افتح الشيت → Extensions → Apps Script
 *   2. امسح أي كود موجود والصق هذا الملف كاملاً
 *   3. احفظ (Ctrl+S أو Cmd+S) وأعد تحميل الشيت
 *   4. ستظهر قائمة جديدة "🛡️ QC Tools" في الأعلى
 *
 * للتحديث التلقائي كل 15 دقيقة:
 *   اختر من قائمة الدوال أعلى المحرر: setupAutoCheck
 *   اضغط Run (▶️) مرة واحدة فقط
 */

// ============================================================
// القائمة
// ============================================================
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('🛡️ QC Tools')
    .addItem('⏱️ تحديث SLA و تلوين المتأخرين', 'updateSLA')
    .addItem('📱 رسائل واتساب للمتأخرين', 'generateWhatsApp')
    .addItem('🔄 فتح الليدز لعمل Re-assign', 'openForReassign')
    .addSeparator()
    .addItem('🧹 أرشفة المكتملين', 'archiveDone')
    .addToUi();
}

// ============================================================
// الدالة الرئيسية: تحديث SLA
// ============================================================
function updateSLA() {
  const sh = SpreadsheetApp.getActiveSheet();
  const data = sh.getDataRange().getValues();
  const now = new Date();
  let overdue = 0, done = 0, pending = 0;

  for (let i = 1; i < data.length; i++) {
    const arrivalCell = data[i][6]; // G: Fresh Lead Arrival Time
    if (!arrivalCell) continue;

    const arrival = new Date(arrivalCell);
    if (isNaN(arrival.getTime())) continue;

    const deadline = new Date(arrival.getTime() + 3 * 60 * 60 * 1000);
    const firstContact = data[i][10]; // K
    const remainingMs = deadline - now;

    let remainingText;
    if (remainingMs > 0) {
      const mins = Math.floor(remainingMs / 60000);
      const hrs = Math.floor(mins / 60);
      remainingText = hrs > 0 ? `${hrs}س ${mins % 60}د` : `${mins} دقيقة`;
    } else {
      remainingText = '⚠️ انتهى';
    }

    sh.getRange(i + 1, 9).setValue(deadline);
    sh.getRange(i + 1, 10).setValue(remainingText);

    const row = sh.getRange(i + 1, 1, 1, 18);

    if (firstContact) {
      row.setBackground('#d4f4dd');
      sh.getRange(i + 1, 13).setValue('✅ Compliant');
      done++;
    } else if (remainingMs <= 0) {
      row.setBackground('#ffcccc');
      sh.getRange(i + 1, 13).setValue('❌ SLA Breach');
      sh.getRange(i + 1, 14).setValue('YES');
      overdue++;
    } else if (remainingMs < 30 * 60 * 1000) {
      row.setBackground('#fff4b3');
      pending++;
    } else {
      row.setBackground('#ffffff');
      pending++;
    }
  }

  // لا نظهر نافذة لو شغّال من trigger (مفيش UI وقتها)
  try {
    SpreadsheetApp.getUi().alert(
      `✅ تم التحديث\n\n` +
      `🔴 متأخرين (محتاجين Re-assign): ${overdue}\n` +
      `🟡/⚪ قيد الانتظار: ${pending}\n` +
      `🟢 مكتملين: ${done}`
    );
  } catch (e) {
    console.log(`AutoCheck: overdue=${overdue}, pending=${pending}, done=${done}`);
  }
}

// ============================================================
// توليد نافذة فيها زر واتساب لكل متأخر
// ============================================================
function generateWhatsApp() {
  const sh = SpreadsheetApp.getActiveSheet();
  const data = sh.getDataRange().getValues();
  let html = '<div style="font-family:Arial,sans-serif;padding:15px;direction:rtl">';
  html += '<h3>العملاء المتأخرين</h3><hr>';
  let count = 0;

  for (let i = 1; i < data.length; i++) {
    const status = data[i][12];
    const reassigned = data[i][14];
    if (status === '❌ SLA Breach' && !reassigned) {
      const name = data[i][2];
      const employee = data[i][4];
      const link = data[i][1];
      const msg = encodeURIComponent(
        `⚠️ تنبيه SLA\nالعميل: ${name}\nالمسؤول: @${employee}\nالرابط: ${link}`
      );
      html += `
        <div style="padding:10px;border:1px solid #ddd;margin:5px 0;border-radius:5px">
          <b>${name}</b> — ${employee}<br>
          <a href="https://web.whatsapp.com/send?text=${msg}" target="_blank"
             style="display:inline-block;background:#25D366;color:white;
                    padding:8px 15px;text-decoration:none;border-radius:5px;margin-top:5px">
            📱 فتح واتساب
          </a>
        </div>`;
      count++;
    }
  }

  html += `<p><b>الإجمالي: ${count} عميل</b></p></div>`;
  const output = HtmlService.createHtmlOutput(html).setWidth(600).setHeight(500);
  SpreadsheetApp.getUi().showModalDialog(output, '📱 تنبيهات واتساب');
}

// ============================================================
// نافذة فيها لينكات العملاء المحتاجين Re-assign
// ============================================================
function openForReassign() {
  const sh = SpreadsheetApp.getActiveSheet();
  const data = sh.getDataRange().getValues();
  let html = '<div style="padding:15px;direction:rtl"><h3>قائمة Re-assign</h3><hr>';
  let count = 0;

  for (let i = 1; i < data.length; i++) {
    if (data[i][13] === 'YES' && !data[i][14]) {
      html += `<p>⚠️ <b>${data[i][2]}</b> —
        <a href="${data[i][1]}" target="_blank">افتح في Zoho</a></p>`;
      count++;
    }
  }

  html += `<hr><b>الإجمالي: ${count}</b></div>`;
  const output = HtmlService.createHtmlOutput(html).setWidth(500).setHeight(400);
  SpreadsheetApp.getUi().showModalDialog(output, '🔄 Re-assign List');
}

// ============================================================
// أرشفة العملاء المكتملين
// ============================================================
function archiveDone() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getActiveSheet();
  let archive = ss.getSheetByName('Archive');
  if (!archive) {
    archive = ss.insertSheet('Archive');
    archive.appendRow(sh.getRange(1, 1, 1, 18).getValues()[0]);
  }

  const data = sh.getDataRange().getValues();
  let moved = 0;

  for (let i = data.length - 1; i >= 1; i--) {
    if (data[i][12] === '✅ Compliant') {
      archive.appendRow(data[i]);
      sh.deleteRow(i + 1);
      moved++;
    }
  }

  SpreadsheetApp.getUi().alert(`✅ تم نقل ${moved} صف للأرشيف`);
}

// ============================================================
// إعداد التشغيل التلقائي (شغّل مرة واحدة فقط)
// ============================================================
function setupAutoCheck() {
  // امسح أي triggers قديمة بنفس الاسم
  const triggers = ScriptApp.getProjectTriggers();
  for (const t of triggers) {
    if (t.getHandlerFunction() === 'updateSLA') {
      ScriptApp.deleteTrigger(t);
    }
  }

  // أنشئ trigger جديد كل 15 دقيقة
  ScriptApp.newTrigger('updateSLA')
    .timeBased()
    .everyMinutes(15)
    .create();

  SpreadsheetApp.getUi().alert(
    '✅ تم التفعيل\n\n' +
    'الشيت الآن يحدّث نفسه تلقائياً كل 15 دقيقة.\n' +
    'لإيقاف التحديث التلقائي، شغّل disableAutoCheck.'
  );
}

// لإيقاف التحديث التلقائي
function disableAutoCheck() {
  const triggers = ScriptApp.getProjectTriggers();
  let removed = 0;
  for (const t of triggers) {
    if (t.getHandlerFunction() === 'updateSLA') {
      ScriptApp.deleteTrigger(t);
      removed++;
    }
  }
  SpreadsheetApp.getUi().alert(`تم حذف ${removed} trigger. الشيت لن يحدّث نفسه تلقائياً بعد الآن.`);
}
