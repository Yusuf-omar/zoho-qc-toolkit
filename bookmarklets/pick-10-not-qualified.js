// Bookmarklet: Pick 10 Not Qualified
// الاستخدام: في صفحة Zoho Leads → Not Qualified بعد الفلترة على اللغة
// ------------------------------------------------------------

(function () {
  const boxes = document.querySelectorAll('input[type="checkbox"]');
  let picked = 0;

  for (let b of boxes) {
    if (picked >= 10) break;
    // شرطين: مش مختار + ظاهر على الشاشة
    if (!b.checked && b.offsetParent !== null) {
      b.click();
      picked++;
    }
  }

  alert('تم اختيار ' + picked + ' عميل.\nاضغط Actions ثم Change Owner لتغيير المسؤول.');
})();

/* ============================================================
   للتثبيت كبوكمارك، انسخ السطر التالي كاملاً (يبدأ بـ javascript:):
============================================================ */

// javascript:(function(){const boxes=document.querySelectorAll('input[type="checkbox"]');let picked=0;for(let b of boxes){if(picked>=10)break;if(!b.checked&&b.offsetParent!==null){b.click();picked++;}}alert('تم اختيار '+picked+' عميل. اضغط Actions ثم Change Owner');})();
