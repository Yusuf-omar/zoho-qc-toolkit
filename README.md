# 🛡️ QC Fresh and Recycling Tracker - Automation Tools

أدوات أتمتة لفريق Quality Control في عيادات الأسنان اللي بتستخدم Zoho CRM.
توفّر ~1.5 ساعة من العمل اليدوي في كل شفت، بدون ما تحتاج صلاحيات Admin أو API.

## 🎯 الفكرة

الـ QC بيراقب أن كل عميل جديد يتواصل معاه خلال 3 ساعات. المهمة الأصلية فيها 90 دقيقة شغل يدوي كل شفت (نسخ لينكات، لصق في شيت، كتابة رسائل واتساب، متابعة الوقت). الأدوات دي بتختصر الوقت لـ 15 دقيقة.

## 📦 المكونات

| الأداة | الوظيفة |
|--------|---------|
| **Apps Script** | قائمة جديدة في Google Sheets فيها: تحديث SLA تلقائي، تلوين الصفوف، إنشاء رسائل واتساب جاهزة، أرشفة المكتملين |
| **Bookmarklet 1** | سحب الليدز من Zoho Team Reports → First Contact SLA بضغطة واحدة |
| **Bookmarklet 2** | اختيار 10 عملاء دفعة واحدة في قائمة Not Qualified لعمل Re-assign |

## 🚀 التثبيت السريع

### 1. تثبيت Apps Script
```
افتح الشيت → Extensions → Apps Script
الصق محتوى apps-script/Code.gs
احفظ وأعد تحميل الشيت
```

### 2. تثبيت الـ Bookmarklets
```
افتح bookmarklets/installer.html في Chrome
اسحب كل زر لشريط الإشارات المرجعية
```

### 3. (اختياري) تفعيل التحديث التلقائي كل 15 دقيقة
```
في محرر Apps Script، اختر الدالة setupAutoCheck واضغط Run
```

للتفاصيل الكاملة: [docs/SETUP.md](docs/SETUP.md)  
للمستخدم النهائي: [docs/USER-GUIDE.md](docs/USER-GUIDE.md)

## 🏗️ هيكل الأعمدة المتوقع في الشيت

| العمود | الاسم |
|--------|-------|
| A | QC user |
| B | Zoho Link |
| C | Client Name / Number |
| D | Manager |
| E | Assigned Employee |
| F | Date |
| G | Fresh Lead Arrival Time |
| H | 3-Hour SLA Start |
| I | SLA Deadline *(تُملأ تلقائياً)* |
| J | Time Remaining *(تُملأ تلقائياً)* |
| K | First Contact Time |
| L | Contact Evidence |
| M | Compliance Status *(تُملأ تلقائياً)* |
| N | Reassignment Required *(تُملأ تلقائياً)* |
| O-R | Reassignment details / QC Reviewer |

## 🔒 الأمان والخصوصية

- ✅ كل البيانات تبقى داخل Google Workspace الخاص بالشركة
- ✅ لا يتم رفع بيانات العملاء لأي خدمة خارجية (ChatGPT، Claude، OpenAI، إلخ)
- ✅ لا يحتاج صلاحيات Admin في Zoho
- ✅ لا يحتاج API tokens أو كلمات سر مخزنة
- ✅ القرارات العقابية (Re-assign) تبقى يدوية وموثقة باسم الـ QC
- ⚠️ الـ Bookmarklets تعمل فقط داخل متصفح المستخدم على جهازه

## 🛠️ حالات تحتاج ضبط

إذا غيّر Zoho تصميم صفحة First Contact SLA، الـ Bookmarklet الأول قد يحتاج تحديث الـ selectors. تحقق بفتح F12 → Elements واقرأ ترتيب الأعمدة في `<td>` ثم عدّل الـ indexes في `bookmarklets/grab-zoho-leads.js`.

## 📄 الرخصة

MIT License - استخدم بحرية مع ذكر المصدر.
