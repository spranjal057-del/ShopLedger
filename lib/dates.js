// Date utilities for ShopLedger (Indian DD/MM/YYYY format)

function pad2(n) {
  return ('0' + n).slice(-2);
}

exports.today = function () {
  var d = new Date();
  return pad2(d.getDate()) + '/' + pad2(d.getMonth() + 1) + '/' + d.getFullYear();
};

// Added for date-picker filtering (Vikram, Oct 2021)
// Accepts either DD/MM/YYYY or YYYY-MM-DD and normalizes for string comparison
exports.normalizeDateKey = function (str) {
  if (!str) return '';
  var s = String(str).trim();
  var match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (match) return match[1] + match[2] + match[3];
  match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s);
  if (match) return match[3] + ('0' + match[2]).slice(-2) + ('0' + match[1]).slice(-2);
  return s;
};

exports.getFiscalYear = function (dateStr) {
  var key = exports.normalizeDateKey(dateStr);
  if (!/^\d{8}$/.test(key)) return 'FY21-22';
  var month = parseInt(key.slice(4, 6), 10);
  var year = parseInt(key.slice(0, 4), 10);
  if (month >= 4) {
    return 'FY' + String(year).slice(-2) + '-' + String(year + 1).slice(-2);
  }
  return 'FY' + String(year - 1).slice(-2) + '-' + String(year).slice(-2);
};
