/* ==========================================================================
   বারাকা খাঁটিঘর — অর্ডার → Google Sheet + ইমেইল নোটিফিকেশন
   এই পুরো কোডটি Google Sheet-এর Extensions → Apps Script-এ পেস্ট করুন।
   ========================================================================== */

// 👇 নোটিফিকেশন ইমেইল ঠিকানা (NOTIFICATION EMAIL) — পরে বদলাতে চাইলে শুধু এটি বদলান
var NOTIFY_EMAIL = "barakakhatighor@gmail.com";

// ইমেইলের বিষয় (subject)
var EMAIL_SUBJECT = "নতুন অর্ডার এসেছে - বারাকা খাঁটিঘর";

// শিটের যে ট্যাবে অর্ডার জমা হবে (না থাকলে নিজে থেকেই তৈরি হবে)
var SHEET_NAME = "Orders";

// কলামের শিরোনাম — প্রথম সারিতে নিজে থেকেই বসবে
var HEADERS = [
  "তারিখ ও সময়",
  "ক্রেতার নাম",
  "মোবাইল নম্বর",
  "পূর্ণ ঠিকানা",
  "পণ্য",
  "পণ্যের ধরন",
  "পরিমাণ ও সংখ্যা",
  "অতিরিক্ত মন্তব্য",
  "ডেলিভারি এলাকা",
  "পণ্যের মোট দাম (টাকা)",
  "ডেলিভারি চার্জ (টাকা)",
  "মোট পরিশোধযোগ্য (টাকা)",
];

// শেষের কয়টি কলাম টাকার অঙ্ক (সংখ্যা হিসেবে থাকে, তাই শিটে যোগফল করা যায়)
var MONEY_COLUMNS = 3;

/** ওয়েবসাইটের অর্ডার ফর্ম থেকে প্রতিটি অর্ডার এখানে আসে। */
function doPost(e) {
  var p = (e && e.parameter) || {};
  if (!p.mobile || !p.product) return reply({ ok: false, error: "missing order details" });

  var when = Utilities.formatDate(new Date(), "Asia/Dhaka", "dd/MM/yyyy hh:mm a");
  var order = {
    when: when,
    name: clean(p.name),
    mobile: clean(p.mobile),
    address: clean(p.address),
    product: clean(p.product),
    type: clean(p.type),
    size: clean(p.size),
    note: clean(p.note),
    deliveryArea: clean(p.deliveryArea),
    subtotal: money(p.subtotal),
    deliveryCharge: money(p.deliveryCharge),
    total: money(p.total),
  };

  // ১) আগে শিটে সেভ
  saveToSheet(order);

  // ২) তারপর ইমেইল — ইমেইল না গেলেও অর্ডার শিটে থেকে যাবে
  try {
    sendNotification(order);
  } catch (err) {
    console.error("ইমেইল পাঠানো যায়নি: " + err);
  }

  return reply({ ok: true });
}

/** ব্রাউজারে ওয়েব অ্যাপ লিংক খুললে এই লেখাটি দেখাবে — লিংক ঠিক আছে কি না বোঝার জন্য। */
function doGet() {
  return ContentService.createTextOutput("বারাকা খাঁটিঘর — অর্ডার সংযোগ চালু আছে ✅");
}

/** অনুমতি দেওয়া ও পরীক্ষার জন্য: ওপরের মেনু থেকে testOrder বেছে ▶ Run চাপুন। */
function testOrder() {
  doPost({
    parameter: {
      name: "পরীক্ষামূলক ক্রেতা",
      mobile: "01700000000",
      address: "গ্রাম/এলাকা, থানা: থানা, জেলা: জেলা",
      product: "খাঁটি গাওয়া ঘি\nখেজুরের খাঁটি গুড়",
      type: "—\nখাঁটি পাটালি গুড়",
      size: "১ কেজি × 1\n৫০০ গ্রাম × 2",
      note: "এটি একটি পরীক্ষামূলক অর্ডার",
      deliveryArea: "ঢাকার ভিতরে",
      subtotal: "2480",
      deliveryCharge: "140",
      total: "2620",
    },
  });
}

function saveToSheet(order) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000); // একসাথে দুটি অর্ডার এলে একটি আরেকটির ওপর না পড়ে
  try {
    var book = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = book.getSheetByName(SHEET_NAME) || book.insertSheet(SHEET_NAME);
    // নতুন শিট হলে বা পুরনো শিটে নতুন কলাম না থাকলে শিরোনামের সারি ঠিক করে নেয়
    if (sheet.getLastRow() === 0 || sheet.getLastColumn() < HEADERS.length) {
      sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight("bold");
      sheet.setFrozenRows(1);
    }
    var texts = [
      order.when,
      order.name,
      order.mobile,
      order.address,
      order.product,
      order.type,
      order.size,
      order.note,
      order.deliveryArea,
    ].map(asText);
    var amounts = [order.subtotal, order.deliveryCharge, order.total];
    var row = texts.concat(amounts);
    var formats = texts
      .map(function () {
        return "@"; // লেখা হিসেবে রাখে, তাই মোবাইলের শুরুর 0 হারায় না
      })
      .concat(
        amounts.map(function () {
          return "0";
        }),
      );
    sheet
      .getRange(sheet.getLastRow() + 1, 1, 1, row.length)
      .setNumberFormats([formats])
      .setValues([row])
      .setVerticalAlignment("top")
      .setWrap(true);
  } finally {
    lock.releaseLock();
  }
}

function sendNotification(order) {
  var body = [
    "নতুন একটি অর্ডার এসেছে।",
    "",
    "ক্রেতার নাম: " + order.name,
    "মোবাইল নম্বর: " + order.mobile,
    "পূর্ণ ঠিকানা: " + order.address,
    "",
    "পণ্য:",
    order.product,
    "",
    "পণ্যের ধরন:",
    order.type,
    "",
    "পরিমাণ ও সংখ্যা:",
    order.size,
    "",
    "ডেলিভারি এলাকা: " + (order.deliveryArea || "—"),
    "পণ্যের মোট দাম: " + order.subtotal + " টাকা",
    "ডেলিভারি চার্জ: " + order.deliveryCharge + " টাকা",
    "মোট পরিশোধযোগ্য: " + order.total + " টাকা",
    "",
    "অতিরিক্ত মন্তব্য: " + (order.note || "—"),
    "তারিখ ও সময়: " + order.when,
  ].join("\n");
  MailApp.sendEmail(NOTIFY_EMAIL, EMAIL_SUBJECT, body);
}

function clean(value) {
  return String(value == null ? "" : value).trim().slice(0, 2000);
}

/** টাকার অঙ্ক — সংখ্যা না হলে 0 */
function money(value) {
  var n = Number(value);
  return isFinite(n) && n >= 0 ? Math.round(n) : 0;
}

/** = + - @ দিয়ে শুরু হওয়া লেখা যেন শিটে ফর্মুলা হিসেবে না চলে। */
function asText(value) {
  return /^[=+\-@]/.test(value) ? "'" + value : value;
}

function reply(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(
    ContentService.MimeType.JSON,
  );
}
