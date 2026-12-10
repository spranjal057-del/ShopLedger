var test = require('node:test');
var assert = require('node:assert/strict');
var inventory = require('../lib/inventory');
var ledger = require('../lib/ledger');
var dates = require('../lib/dates');
var invoice = require('../lib/invoice');

test('inventory permits an exact available quantity and aggregates duplicate lines', function () {
  var products = [{ id: 1, name: 'Rice', stock: 5, reserved: 2 }];
  assert.deepEqual(inventory.check(products, [{ id: 1, qty: 3 }]), { ok: true });
  assert.equal(inventory.check(products, [{ id: 1, qty: 2 }, { id: 1, qty: 2 }]).ok, false);
});

test('cancelling inventory releases physical stock by item id', function () {
  var products = [{ id: 1, stock: 4, reserved: 2 }];
  inventory.release(products, [{ id: 1, qty: 3 }]);
  assert.equal(products[0].stock, 7);
  assert.equal(products[0].reserved, 2);
});

test('settlement amounts are numeric, finite, and rounded', function () {
  var db = { customers: [{ id: 1, openingBalance: 10, totalBilled: 0, totalSettled: 0 }], settlements: [], nextSettlementId: 1 };
  assert.equal(ledger.recordSettlement(db, 1, '2.50').customer.totalSettled, 2.5);
  assert.equal(ledger.recordSettlement(db, 1, 'nope').ok, false);
  assert.equal(ledger.recordSettlement(db, 1, Infinity).ok, false);
});

test('date keys sort chronologically for both supported input formats', function () {
  assert.equal(dates.normalizeDateKey('2022-01-05'), '20220105');
  assert.equal(dates.normalizeDateKey('05/01/2022'), '20220105');
  assert.ok(dates.normalizeDateKey('31/12/2021') < dates.normalizeDateKey('05/01/2022'));
});

test('invoice totals use the same tax and coupon calculation as order pricing', function () {
  var order = {
    coupon: 'WELCOME',
    items: [{ id: 6, name: 'Ghee', hsn: '0405', price: 450, qty: 1 }]
  };
  var figures = invoice.computeInvoiceFigures(order);
  assert.equal(figures.subtotal, 450);
  assert.equal(figures.discount, 22.5);
  assert.equal(figures.tax, 51.3);
  assert.equal(figures.total, 478.8);
});
