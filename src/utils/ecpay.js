const crypto = require('crypto');

const URLS = {
  staging: {
    checkout: 'https://payment-stage.ecpay.com.tw/Cashier/AioCheckOut/V5',
    query: 'https://payment-stage.ecpay.com.tw/Cashier/QueryTradeInfo/V5',
  },
  production: {
    checkout: 'https://payment.ecpay.com.tw/Cashier/AioCheckOut/V5',
    query: 'https://payment.ecpay.com.tw/Cashier/QueryTradeInfo/V5',
  },
};

function getEnv() {
  return process.env.ECPAY_ENV === 'staging' ? 'staging' : 'production';
}

// ECPay-specific URL encoding for CheckMacValue per 13-checkmacvalue.md
function ecpayUrlEncode(str) {
  return encodeURIComponent(str)
    .replace(/%20/g, '+')
    .replace(/~/g, '%7e')
    .replace(/'/g, '%27')
    .toLowerCase()
    .replace(/%2d/g, '-')
    .replace(/%5f/g, '_')
    .replace(/%2e/g, '.')
    .replace(/%21/g, '!')
    .replace(/%2a/g, '*')
    .replace(/%28/g, '(')
    .replace(/%29/g, ')');
}

function generateCheckMacValue(params, hashKey, hashIv) {
  hashKey = hashKey || process.env.ECPAY_HASH_KEY;
  hashIv = hashIv || process.env.ECPAY_HASH_IV;

  const { CheckMacValue, ...rest } = params;
  const sorted = Object.entries(rest).sort(([a], [b]) =>
    a.toLowerCase().localeCompare(b.toLowerCase())
  );
  const raw =
    `HashKey=${hashKey}&` +
    sorted.map(([k, v]) => `${k}=${v}`).join('&') +
    `&HashIV=${hashIv}`;
  const encoded = ecpayUrlEncode(raw);
  return crypto.createHash('sha256').update(encoded).digest('hex').toUpperCase();
}

// Must use timing-safe comparison to prevent timing attacks
function verifyCheckMacValue(params) {
  const received = (params.CheckMacValue || '').toUpperCase();
  const computed = generateCheckMacValue(params);
  if (received.length !== computed.length) return false;
  return crypto.timingSafeEqual(Buffer.from(computed), Buffer.from(received));
}

// Derive a unique 20-char alphanumeric trade no from order UUID
function getMerchantTradeNo(orderId) {
  return orderId.replace(/-/g, '').substring(0, 20);
}

function formatTradeDate(date) {
  return date.toLocaleString('sv-SE', {
    timeZone: 'Asia/Taipei',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
    hour12: false,
  }).replace(/-/g, '/');
}

function buildCheckoutParams(order, orderItems, baseUrl) {
  const merchantTradeNo = getMerchantTradeNo(order.id);
  const itemName = orderItems
    .map(i => `${i.product_name} x${i.quantity}`)
    .join('#')
    .substring(0, 400);

  const params = {
    MerchantID: process.env.ECPAY_MERCHANT_ID,
    MerchantTradeNo: merchantTradeNo,
    MerchantTradeDate: formatTradeDate(new Date()),
    PaymentType: 'aio',
    TotalAmount: order.total_amount,
    TradeDesc: '花卉電商',
    ItemName: itemName,
    ReturnURL: `${baseUrl}/api/ecpay/notify`,
    OrderResultURL: `${baseUrl}/api/ecpay/return`,
    ChoosePayment: 'Credit',
    EncryptType: 1,
  };

  params.CheckMacValue = generateCheckMacValue(params);
  return { url: URLS[getEnv()].checkout, params, merchantTradeNo };
}

async function queryTradeInfo(merchantTradeNo) {
  const params = {
    MerchantID: process.env.ECPAY_MERCHANT_ID,
    MerchantTradeNo: merchantTradeNo,
    TimeStamp: Math.floor(Date.now() / 1000),
  };
  params.CheckMacValue = generateCheckMacValue(params);

  const response = await fetch(URLS[getEnv()].query, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(params).toString(),
  });

  const text = await response.text();
  return Object.fromEntries(new URLSearchParams(text));
}

module.exports = {
  generateCheckMacValue,
  verifyCheckMacValue,
  getMerchantTradeNo,
  buildCheckoutParams,
  queryTradeInfo,
};
