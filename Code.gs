// Deploy as a Google Apps Script project bound to the RFQ Google Sheet (Extensions → Apps Script).
// The Sheet ID is intentionally not stored in this public GitHub repository.
const EMAIL = 'panlatecth@gmail.com';
const FIELDS = ['company','contact','email','phone','service','part','qty','due','detail'];
function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName('RFQ') || ss.insertSheet('RFQ');
  if (!sh.getLastRow()) sh.appendRow(['RFQ ID','Received',...FIELDS,'Email status']);
}

// Run this manually in Apps Script before deployment. It does not send email
// or create customer records.
function checkConfiguration() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error('Open Apps Script from the PanlaTEC RFQ spreadsheet (Extensions > Apps Script).');
  const sh = ss.getSheetByName('RFQ');
  if (!sh) throw new Error('Missing RFQ sheet. Run setup first.');
  const expected = ['RFQ ID','Received',...FIELDS,'Email status'];
  const header = sh.getRange(1,1,1,expected.length).getDisplayValues()[0];
  if (header.some((v,i) => v !== expected[i])) throw new Error('RFQ column headers do not match Code.gs.');
  const quota = MailApp.getRemainingDailyQuota();
  Logger.log('Ready: tab RFQ found. Email recipient: ' + EMAIL + '. Remaining email recipient quota: ' + quota);
  return {sheet:sh.getName(),recipient:EMAIL,remainingRecipientQuota:quota};
}

// Manual end-to-end test. Run only after setup and checkConfiguration.
// Sends ONE test email to the owner and saves ONE clearly labelled test row.
function testRfQ() {
  checkConfiguration();
  const fakeRequest = {parameter:{
    website:'', company:'PANLATEC SYSTEM TEST', contact:'AUTOMATED TEST',
    email:EMAIL, phone:'', service:'Basic', part:'TEST-001',
    qty:'1', due:'', detail:'TEST ONLY - check Gmail + RFQ sheet. No real order.'
  }};
  const page = doPost(fakeRequest);
  Logger.log(page.getContent());
}

// Public, read-only deployment check. Visiting /exec in a browser never
// writes a customer row or sends an email. It reports setup readiness only.
function doGet() {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sh = ss && ss.getSheetByName('RFQ');
    if (!sh) return result('ระบบ RFQ ยังไม่พร้อม: ไม่พบฐานข้อมูล RFQ');
    const expected = ['RFQ ID','Received',...FIELDS,'Email status'];
    const found = sh.getRange(1,1,1,expected.length).getDisplayValues()[0];
    if (found.some((name,i) => name !== expected[i]))
      return result('ระบบ RFQ ยังไม่พร้อม: โปรดตรวจสอบหัวตาราง');
    return result('PanlaTEC RFQ Web App พร้อมรับคำขอราคาในขั้นตอนถัดไป (การเปิดหน้านี้ไม่ได้ส่งข้อมูลหรือทดสอบอีเมล)');
  } catch (error) {
    return result('ระบบ RFQ ยังไม่พร้อม: โปรดตรวจสอบการอนุญาตสิทธิ์และการเชื่อมต่อชีต');
  }
}

function doPost(e) {
  let id = '';
  try {
    const p = (e && e.parameter) || {};
    if (p.website) return result('ไม่สามารถรับคำขอนี้ได้');
    const v = FIELDS.map(k => String(p[k] || '').trim());
    if (v.some(x => x.length > 3000) || !v[0] || !v[1] || !v[8] || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v[2]) || !['Basic','Standard','Premium'].includes(v[4])) return result('ข้อมูลไม่ครบหรือไม่ถูกต้อง กรุณากลับไปตรวจสอบ');
    if (v[6] && (!/^\d{1,8}$/.test(v[6]) || Number(v[6]) < 1)) return result('จำนวนชิ้นงานต้องเป็นเลขจำนวนเต็มบวก');
    if (v[7] && !/^\d{4}-\d{2}-\d{2}$/.test(v[7])) return result('รูปแบบวันที่ไม่ถูกต้อง');
    // Short per-email cooldown limits accidental duplicate submissions.
    const digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, v[2].toLowerCase());
    const throttleKey = 'rfq_' + digest.map(b => ('0' + (b & 255).toString(16)).slice(-2)).join('').slice(0, 32);
    const cache = CacheService.getScriptCache();
    const lock = LockService.getScriptLock(); lock.waitLock(10000);
    let sh, row;
    try {
      // Check within the lock, so simultaneous requests cannot create duplicate rows.
      if (cache.get(throttleKey)) return result('กรุณารอ 60 วินาทีก่อนส่งคำขอใหม่');
      sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('RFQ');
      if (!sh) throw new Error('Please run setup first');
      id = 'RFQ-' + Utilities.getUuid().slice(0,12).toUpperCase();
      const safe = v.map(x => /^[=+\-@]/.test(x) ? "'"+x : x);
      sh.appendRow([id,new Date(),...safe,'Pending','New']); row = sh.getLastRow();
      cache.put(throttleKey, id, 60);
    } finally {lock.releaseLock();}
    try {
      MailApp.sendEmail({to:EMAIL,subject:'PanlaTEC | '+id,body:FIELDS.map((k,i)=>k+': '+v[i]).join('\n'),replyTo:v[2]});
    } catch(err) {
      try { sh.getRange(row,12).setValue('Failed'); } catch(logError) { console.error('Could not update RFQ email status', logError); }
      return result('บันทึก RFQ แล้ว แต่แจ้งเตือนอีเมลไม่สำเร็จ: '+id+' กรุณาติดต่อ '+EMAIL);
    }
    // The email has been accepted by MailApp. A sheet status-update error
    // must not mislead the customer into submitting the same RFQ again.
    try {
      sh.getRange(row,12).setValue('Sent');
    } catch (statusError) {
      console.error('RFQ saved and email sent, but status update failed', statusError);
    }
    return result('บันทึกคำขอราคาแล้ว เลขอ้างอิง '+id+' ระบบได้ส่งอีเมลแจ้งเตือนแล้ว (การจัดส่งถึงกล่องจดหมายขึ้นกับระบบอีเมล)');
  } catch(err) {return result('ระบบขัดข้อง กรุณาติดต่อ '+EMAIL+(id?' หมายเลขอ้างอิง '+id:''));}
}
function result(message) {
  // Escape interpolated text to prevent untrusted input becoming HTML.
  const safe = String(message).replace(/[&<>"']/g, ch => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
  }[ch]));
  const html = '<!doctype html><html lang="th"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>PanlaTEC | RFQ Status</title>' +
    '<style>body{margin:0;background:#f2f5f8;color:#14253b;font:16px/1.7 system-ui,sans-serif}' +
    '.panel{box-sizing:border-box;max-width:650px;margin:8vh auto;background:#fff;border:1px solid #dce4ee;' +
    'border-radius:12px;padding:36px 28px;box-shadow:0 8px 28px #101d3012}h1{color:#ed762f;margin:0}' +
    'p{overflow-wrap:anywhere}.btn{display:inline-block;background:#101d30;color:#fff;' +
    'padding:11px 18px;border-radius:7px;text-decoration:none;font-weight:650}' +
    '.muted{color:#607080;font-size:14px}@media(max-width:700px){.panel{margin:20px;padding:24px}}</style>' +
    '</head><body><main class="panel"><h1>PanlaTEC.</h1>' +
    '<p>ผลการดำเนินการคำขอใบเสนอราคา (RFQ)</p><p role="status"><strong>' + safe + '</strong></p>' +
    '<p class="muted">โปรดเก็บหมายเลข RFQ ไว้สำหรับการติดตามงาน หากมีหมายเลขแสดงอยู่ด้านบน</p>' +
    '<a class="btn" href="https://panlatecth-group.github.io/panlatec/#rfq" target="_top" rel="noopener">กลับไปเว็บไซต์ PanlaTEC</a>' +
    '</main></body></html>';
  return HtmlService.createHtmlOutput(html).setTitle('PanlaTEC | RFQ Status');
}
