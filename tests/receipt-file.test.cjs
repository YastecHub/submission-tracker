const { test } = require('node:test');
const assert = require('node:assert/strict');
const loadTs = require('./load-ts.cjs');

const { receiptKind, fitWithin, canSendAsIs, prepareReceiptFile, ReceiptFileError } = loadTs('src/features/payments/model/receiptFile.ts');

test('receipt kind comes from the type, or the name when the phone sends no type', () => {
  assert.equal(receiptKind({ name: 'opay-receipt.pdf', type: 'application/pdf' }), 'pdf');
  assert.equal(receiptKind({ name: 'Receipt.PDF', type: '' }), 'pdf');
  assert.equal(receiptKind({ name: 'IMG_0012.HEIC', type: '' }), 'heic');
  assert.equal(receiptKind({ name: 'photo', type: 'image/heif' }), 'heic');
  assert.equal(receiptKind({ name: 'Screenshot.png', type: 'image/png' }), 'image');
  assert.equal(receiptKind({ name: 'IMG_1.jpg', type: 'application/octet-stream' }), 'image');
  assert.equal(receiptKind({ name: 'notes.docx', type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }), 'unsupported');
});

test('big photos are fitted inside 2000px, keeping their shape; small ones are never enlarged', () => {
  assert.deepEqual(fitWithin(4000, 3000), { width: 2000, height: 1500 });
  assert.deepEqual(fitWithin(1080, 8000), { width: 270, height: 2000 });
  assert.deepEqual(fitWithin(800, 600), { width: 800, height: 600 });
});

test('a small normal screenshot is sent untouched; big or odd files are re-encoded', () => {
  assert.equal(canSendAsIs({ size: 400_000, type: 'image/png' }, 1080, 2340), true);
  assert.equal(canSendAsIs({ size: 6_000_000, type: 'image/jpeg' }, 4000, 3000), false);
  assert.equal(canSendAsIs({ size: 400_000, type: 'image/jpeg' }, 4000, 3000), false);
  assert.equal(canSendAsIs({ size: 400_000, type: 'image/gif' }, 800, 600), false);
});

test('files that are not receipts are refused with a plain message', async () => {
  await assert.rejects(prepareReceiptFile({ name: 'notes.docx', type: 'application/msword', size: 10 }), (error) => {
    assert.ok(error instanceof ReceiptFileError);
    assert.match(error.message, /photo, screenshot or PDF/);
    return true;
  });
});
