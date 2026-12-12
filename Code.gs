// Deploy as a Google Apps Script project bound to the RFQ Google Sheet (Extensions → Apps Script).
// The Sheet ID is intentionally not stored in this public GitHub repository.
const EMAIL = 'panlatecth@gmail.com';
const FIELDS = ['company','contact','email','phone','service','part','qty','due','detail'];
function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName('RFQ') || ss.insertSheet('RFQ');
  if (!sh.getLastRow()) sh.appendRow(['RFQ ID','Received',...FIELDS,'Email status']);
}
function doPost(e) {
  let id = '';
  try {
    const p = (e && e.parameter) || {};
    if (p.website) return result('ไม่สามารถรับคำขอนี้ได้');
    const v = FIELDS.map(k => String(p[k] || '').trim());
    if (v.some(x => x.length > 3000) || !v[0] || !v[1] || !v[8] || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v[2]) || !['Basic','Standard','Premium'].includes(v[4])) return result('ข้อมูลไม่ครบหรือไม่ถูกต้อง กรุณากลับไปตรวจสอบ');
    const lock = LockService.getScriptLock(); lock.waitLock(10000);
    let sh, row;
    try {
      sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('RFQ');
      if (!sh) throw new Error('Please run setup first');
      id = 'RFQ-' + Utilities.getUuid().slice(0,12).toUpperCase();
      const safe = v.map(x => /^[=+\-@]/.test(x) ? "'"+x : x);
      sh.appendRow([id,new Date(),...safe,'Pending']); row = sh.getLastRow();
    } finally {lock.releaseLock();}
    try {
      MailApp.sendEmail({to:EMAIL,subject:'PanlaTEC | '+id,body:FIELDS.map((k,i)=>k+': '+v[i]).join('\n'),replyTo:v[2]});
    } catch(err) {sh.getRange(row,12).setValue('Failed'); return result('บันทึก RFQ แล้ว แต่แจ้งเตือนอีเมลไม่สำเร็จ: '+id+' กรุณาติดต่อ '+EMAIL);}
    sh.getRange(row,12).setValue('Sent');
    return result('รับคำขอแล้ว และส่งแจ้งเตือนแล้ว: '+id);
  } catch(err) {return result('ระบบขัดข้อง กรุณาติดต่อ '+EMAIL+(id?' หมายเลขอ้างอิง '+id:''));}
}
function result(message) {
  return HtmlService.createHtmlOutput('<meta name="viewport" content="width=device-width,initial-scale=1"><div style="font:18px system-ui;padding:40px;color:#14253b"><h1 style="color:#ed762f">PanlaTEC.</h1><p>'+message+'</p><p>สามารถกลับไปยังเว็บไซต์ด้วยปุ่ม Back ของเบราว์เซอร์</p></div>');
}