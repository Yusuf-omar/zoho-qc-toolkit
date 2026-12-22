/**
 * QC Fresh and Recycling Tracker - Apps Script
 * ------------------------------------------------
 * التثبيت: افتح الشيت → Extensions → Apps Script → الصق هذا الكود واحفظ
 *
 * التدفق:
 *   1. اضغط Chrome Extension في Zoho First Contact SLA → ينسخ 50 ليد
 *   2. افتح تبويب "Staging" في الشيت → امسح القديم → Cmd+V
 *   3. اضغط 🔄 Sync from Staging → يحدّث الشيت الرئيسي والألوان تلقائياً
 */

// ============================================================
// القائمة
// ============================================================
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('🛡️ QC Tools')
    .addItem('🔄 Sync from Staging', 'syncFromStaging')
    .addSeparator()
    .addItem('⏱️ تحديث SLA و تلوين المتأخرين', 'updateSLA')
    .addItem('📱 رسائل واتساب للمتأخرين', 'generateWhatsApp')
    .addItem('🔄 فتح الليدز لعمل Re-assign', 'openForReassign')
    .addSeparator()
    .addItem('🧹 أرشفة المكتملين', 'archiveDone')
    .addItem('➕ إنشاء تبويب Staging', 'createStagingSheet')
    .addToUi();
}

// ============================================================
// الدالة الرئيسية الجديدة: مزامنة من Staging
// ============================================================
function syncFromStaging() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const staging = ss.getSheetByName('Staging');
  if (!staging) {
    SpreadsheetApp.getUi().alert(
      '❌ تبويب Staging غير موجود.\n\nاضغط "➕ إنشاء تبويب Staging" أولاً.'
    );
    return;
  }

  const main = ss.getSheets().find(s => s.getName() !== 'Staging' && s.getName() !== 'Archive');
  if (!main) {
    SpreadsheetApp.getUi().alert('❌ لم أجد الشيت الرئيسي');
    return;
  }

  const stagingData = staging.getDataRange().getValues();
  const mainData = main.getDataRange().getValues();

  // نبني index من الشيت الرئيسي: Link → row number
  const mainIndex = {};
  for (let i = 1; i < mainData.length; i++) {
    const link = mainData[i][1]; // عمود B
    if (link) mainIndex[link] = i + 1; // +1 لأن rows تبدأ من 1
  }

  let updated = 0;
  let added = 0;
  const newRows = [];

  for (let i = 0; i < stagingData.length; i++) {
    const row = stagingData[i];
    const link = row[1]; // عمود B
    if (!link || typeof link !== 'string' || !link.includes('/Leads/')) continue;

    const stagingContact = row[10]; // عمود K: First Contact Time في staging

    if (mainIndex[link]) {
      // العميل موجود - نحدّث contact time لو فاضي في الرئيسي
      const mainRowNum = mainIndex[link];
      const currentContact = main.getRange(mainRowNum, 11).getValue(); // K
      if (!currentContact && stagingContact) {
        main.getRange(mainRowNum, 11).setValue(stagingContact); // K
        main.getRange(mainRowNum, 12).setValue(row[11] || stagingContact); // L: Evidence
        updated++;
      }
    } else {
      // عميل جديد - نضيفه
      newRows.push(row);
      added++;
    }
  }

  if (newRows.length > 0) {
    const startRow = main.getLastRow() + 1;
    main.getRange(startRow, 1, newRows.length, newRows[0].length).setValues(newRows);
  }

  // شغّل updateSLA تلقائياً لتحديث الألوان
  updateSLA(true); // true = silent mode

  SpreadsheetApp.getUi().alert(
    '✅ تمت المزامنة\n\n' +
    '🆕 عملاء جدد تم إضافتهم: ' + added + '\n' +
    '🔄 عملاء تم تحديث وقت التواصل لهم: ' + updated + '\n\n' +
    'تم تحديث الألوان تلقائياً.'
  );
}

// ============================================================
// إنشاء تبويب Staging لأول مرة
// ============================================================
function createStagingSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let staging = ss.getSheetByName('Staging');
  if (staging) {
    SpreadsheetApp.getUi().alert('ℹ️ تبويب Staging موجود بالفعل.');
    return;
  }
  staging = ss.insertSheet('Staging');
  const headers = [[
    'QC user', 'Zoho Link', 'Client Name / Number', 'Manager', 'Assigned Employee',
    'Date', 'Fresh Lead Arrival Time', '3-Hour SLA Start', 'SLA Deadline', 'Time Remaining',
    'First Contact Time', 'Contact Evidence'
  ]];
  staging.getRange(1, 1, 1, headers[0].length).setValues(headers);
  staging.getRange(1, 1, 1, headers[0].length).setFontWeight('bold').setBackground('#f0f0f0');
  staging.setFrozenRows(1);

  SpreadsheetApp.getUi().alert(
    '✅ تم إنشاء تبويب Staging\n\n' +
    'الطريقة:\n' +
    '1. اضغط Extension في Zoho لنسخ الليدز\n' +
    '2. تعال هنا، امسح أي بيانات قديمة تحت السطر الأول\n' +
    '3. قف على A2 واضغط Cmd+V\n' +
    '4. ارجع للشيت الرئيسي واضغط 🔄 Sync from Staging'
  );
}

// ============================================================
// تحديث SLA (مع وضع صامت للاستخدام من syncFromStaging)
// ============================================================
function updateSLA(silent) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = silent
    ? ss.getSheets().find(s => s.getName() !== 'Staging' && s.getName() !== 'Archive')
    : SpreadsheetApp.getActiveSheet();
  if (!sh) return;

  const data = sh.getDataRange().getValues();
  const now = new Date();
  let overdue = 0, done = 0, pending = 0;

  for (let i = 1; i < data.length; i++) {
    const arrivalCell = data[i][6];
    if (!arrivalCell) continue;

    const arrival = new Date(arrivalCell);
    if (isNaN(arrival.getTime())) continue;

    const deadline = new Date(arrival.getTime() + 3 * 60 * 60 * 1000);
    const firstContact = data[i][10];
    const remainingMs = deadline - now;

    let remainingText;
    if (remainingMs > 0) {
      const mins = Math.floor(remainingMs / 60000);
      const hrs = Math.floor(mins / 60);
      remainingText = hrs > 0 ? hrs + 'س ' + (mins % 60) + 'د' : mins + ' دقيقة';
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
      sh.getRange(i + 1, 13).setValue('❌ Non Compliant');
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

  if (!silent) {
    try {
      SpreadsheetApp.getUi().alert(
        '✅ تم التحديث\n\n' +
        '🔴 متأخرين (محتاجين Re-assign): ' + overdue + '\n' +
        '🟡/⚪ قيد الانتظار: ' + pending + '\n' +
        '🟢 مكتملين: ' + done
      );
    } catch (e) {
      console.log('AutoCheck: overdue=' + overdue + ', pending=' + pending + ', done=' + done);
    }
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
    if (status === '❌ Non Compliant' && !reassigned) {
      const name = data[i][2];
      const employee = data[i][4];
      const link = data[i][1];
      const msg = encodeURIComponent(
        '⚠️ تنبيه SLA\nالعميل: ' + name + '\nالمسؤول: @' + employee + '\nالرابط: ' + link
      );
      html += '<div style="padding:10px;border:1px solid #ddd;margin:5px 0;border-radius:5px">' +
              '<b>' + name + '</b> — ' + employee + '<br>' +
              '<a href="https://web.whatsapp.com/send?text=' + msg + '" target="_blank"' +
              ' style="display:inline-block;background:#25D366;color:white;' +
              'padding:8px 15px;text-decoration:none;border-radius:5px;margin-top:5px">' +
              '📱 فتح واتساب</a></div>';
      count++;
    }
  }

  html += '<p><b>الإجمالي: ' + count + ' عميل</b></p></div>';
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
      html += '<p>⚠️ <b>' + data[i][2] + '</b> — ' +
              '<a href="' + data[i][1] + '" target="_blank">افتح في Zoho</a></p>';
      count++;
    }
  }

  html += '<hr><b>الإجمالي: ' + count + '</b></div>';
  const output = HtmlService.createHtmlOutput(html).setWidth(500).setHeight(400);
  SpreadsheetApp.getUi().showModalDialog(output, '🔄 Re-assign List');
}

// ============================================================
// أرشفة المكتملين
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

  SpreadsheetApp.getUi().alert('✅ تم نقل ' + moved + ' صف للأرشيف');
}

// ============================================================
// التشغيل التلقائي (اختياري)
// ============================================================
function setupAutoCheck() {
  const triggers = ScriptApp.getProjectTriggers();
  for (const t of triggers) {
    if (t.getHandlerFunction() === 'updateSLA') ScriptApp.deleteTrigger(t);
  }
  ScriptApp.newTrigger('updateSLA').timeBased().everyMinutes(15).create();
  SpreadsheetApp.getUi().alert(
    '✅ تم التفعيل\n\nالشيت الآن يحدّث نفسه كل 15 دقيقة.\n(لاحظ: هذا يحدّث الألوان فقط، لا يسحب بيانات جديدة من Zoho)'
  );
}

function disableAutoCheck() {
  const triggers = ScriptApp.getProjectTriggers();
  let removed = 0;
  for (const t of triggers) {
    if (t.getHandlerFunction() === 'updateSLA') {
      ScriptApp.deleteTrigger(t);
      removed++;
    }
  }
  SpreadsheetApp.getUi().alert('تم حذف ' + removed + ' trigger.');
}
