export function formatNumber(num) {
  if (num == null || isNaN(num)) return '-';
  return Number(num).toLocaleString('zh-CN');
}

export function formatCurrency(num) {
  if (num == null || isNaN(num)) return '-';
  return `¥${Number(num).toLocaleString('zh-CN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

export function excelDateToJS(serial) {
  if (!serial || typeof serial !== 'number') return null;
  const epoch = new Date(1899, 11, 30);
  return new Date(epoch.getTime() + serial * 86400000);
}

export function formatDate(val) {
  if (!val) return '-';
  let d;
  if (typeof val === 'number') {
    d = excelDateToJS(val);
  } else if (typeof val === 'string') {
    d = new Date(val);
  } else if (val instanceof Date) {
    d = val;
  }
  if (!d || isNaN(d.getTime())) return String(val);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function cleanNumber(val) {
  if (val == null) return null;
  if (typeof val === 'number') return val;
  const s = String(val).replace(/[¥,，\s]/g, '');
  const n = parseFloat(s);
  return isNaN(n) ? null : n;
}
