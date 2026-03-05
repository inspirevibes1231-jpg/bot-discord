const ExcelJS = require('exceljs');
const path    = require('path');
const fs      = require('fs');
const db      = require('../utils/database');
const config  = require('../../config/config');

const EXPORTS_DIR = path.join(__dirname, '../../exports');
if (!fs.existsSync(EXPORTS_DIR)) fs.mkdirSync(EXPORTS_DIR, { recursive: true });

async function exportAll() {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = config.store.name;
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('כל העסקאות', { views: [{ rightToLeft: true }] });

  sheet.columns = [
    { header: 'מזהה עסקה', key: 'id',             width: 14 },
    { header: 'מזהה טיקט',  key: 'ticket_id',      width: 14 },
    { header: 'שם לקוח',    key: 'customer_name',  width: 20 },
    { header: 'User ID',    key: 'user_id',         width: 22 },
    { header: 'קטגוריה',    key: 'product_id',      width: 16 },
    { header: 'סכום',       key: 'amount',          width: 10 },
    { header: 'אמצעי תשלום',key: 'payment_method',  width: 16 },
    { header: 'פירוט',      key: 'details',         width: 40 },
    { header: 'סטטוס',      key: 'status',          width: 12 },
    { header: 'תאריך',      key: 'created_at',      width: 20 },
  ];

  // עיצוב כותרת
  sheet.getRow(1).eachCell(cell => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF5865F2' } };
    cell.alignment = { horizontal: 'center' };
  });

  const transactions = db.prepare('SELECT * FROM transactions ORDER BY created_at DESC').all();
  let totalRevenue = 0;

  transactions.forEach(t => {
    sheet.addRow({
      id:             t.id,
      ticket_id:      t.ticket_id,
      customer_name:  t.customer_name,
      user_id:        t.user_id,
      product_id:     t.product_id,
      amount:         t.amount,
      payment_method: t.payment_method,
      details:        t.details,
      status:         t.status,
      created_at:     new Date(t.created_at * 1000).toLocaleString('he-IL'),
    });
    totalRevenue += t.amount || 0;
  });

  // שורת סיכום
  const summaryRow = sheet.addRow({ customer_name: 'סה"כ הכנסות', amount: totalRevenue });
  summaryRow.font = { bold: true };
  summaryRow.getCell('amount').font = { bold: true, color: { argb: 'FF57F287' } };

  // גיליון סטטיסטיקות
  const statsSheet = workbook.addWorksheet('סטטיסטיקות', { views: [{ rightToLeft: true }] });
  statsSheet.columns = [
    { header: 'קטגוריה', key: 'category', width: 20 },
    { header: 'מכירות',  key: 'count',    width: 12 },
    { header: 'הכנסה',   key: 'revenue',  width: 14 },
  ];
  statsSheet.getRow(1).eachCell(cell => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF9B59B6' } };
  });

  const byCategory = db.prepare('SELECT product_id, COUNT(*) as cnt, SUM(amount) as rev FROM transactions GROUP BY product_id').all();
  byCategory.forEach(r => statsSheet.addRow({ category: r.product_id, count: r.cnt, revenue: r.rev || 0 }));

  const filename = `transactions_${Date.now()}.xlsx`;
  const filepath = path.join(EXPORTS_DIR, filename);
  await workbook.xlsx.writeFile(filepath);
  return filepath;
}

async function exportByCategory(categoryId) {
  const workbook = new ExcelJS.Workbook();
  const sheet    = workbook.addWorksheet(categoryId, { views: [{ rightToLeft: true }] });

  sheet.columns = [
    { header: 'מזהה עסקה', key: 'id',            width: 14 },
    { header: 'שם לקוח',   key: 'customer_name', width: 20 },
    { header: 'סכום',      key: 'amount',         width: 10 },
    { header: 'אמצעי תשלום',key:'payment_method', width: 16 },
    { header: 'פירוט',     key: 'details',        width: 40 },
    { header: 'תאריך',     key: 'created_at',     width: 20 },
  ];
  sheet.getRow(1).eachCell(cell => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF5865F2' } };
  });

  const rows = db.prepare('SELECT * FROM transactions WHERE product_id = ? ORDER BY created_at DESC').all(categoryId);
  rows.forEach(t => sheet.addRow({ ...t, created_at: new Date(t.created_at * 1000).toLocaleString('he-IL') }));

  const filename = `${categoryId}_${Date.now()}.xlsx`;
  const filepath = path.join(EXPORTS_DIR, filename);
  await workbook.xlsx.writeFile(filepath);
  return filepath;
}

module.exports = { exportAll, exportByCategory };
