const express = require('express');
const router = express.Router();
const db = require('../database');
const authMiddleware = require('../middleware/authMiddleware');
const ecpay = require('../utils/ecpay');

/**
 * POST /api/ecpay/checkout/:orderId
 * Generate ECPay AIO checkout form parameters and store merchantTradeNo.
 * Frontend creates a hidden form and submits it to ECPay checkout URL.
 */
router.post('/checkout/:orderId', authMiddleware, function (req, res) {
  const { orderId } = req.params;
  const userId = req.user.userId;

  const order = db.prepare('SELECT * FROM orders WHERE id = ? AND user_id = ?').get(orderId, userId);
  if (!order) {
    return res.status(404).json({ data: null, error: 'NOT_FOUND', message: '訂單不存在' });
  }
  if (order.status !== 'pending') {
    return res.status(400).json({ data: null, error: 'INVALID_STATUS', message: '此訂單無法進行付款' });
  }

  const orderItems = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(orderId);
  const baseUrl = process.env.BASE_URL || 'http://localhost:3001';
  const { url, params, merchantTradeNo } = ecpay.buildCheckoutParams(order, orderItems, baseUrl);

  db.prepare('UPDATE orders SET ecpay_trade_no = ? WHERE id = ?').run(merchantTradeNo, orderId);

  return res.json({
    data: { url, params },
    error: null,
    message: '已產生付款參數',
  });
});

/**
 * POST /api/ecpay/notify
 * ECPay server-to-server notify (ReturnURL).
 * Cannot be reached in local development; must respond "1|OK" per ECPay spec.
 */
router.post('/notify', function (req, res) {
  const params = req.body;

  if (!ecpay.verifyCheckMacValue(params)) {
    return res.send('0|CheckMacValue Error');
  }

  const { MerchantTradeNo, RtnCode } = params;
  const order = db.prepare('SELECT * FROM orders WHERE ecpay_trade_no = ?').get(MerchantTradeNo);

  if (order && order.status === 'pending') {
    const newStatus = String(RtnCode) === '1' ? 'paid' : 'failed';
    db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(newStatus, order.id);
  }

  res.send('1|OK');
});

/**
 * POST /api/ecpay/return
 * Browser redirect after ECPay payment (OrderResultURL).
 * ECPay POSTs payment result via browser; validates CMV and redirects to order page.
 * Order status is NOT updated here; instead, the frontend auto-queries ECPay's QueryTradeInfo API
 * for authoritative verification (since local development cannot receive Server Notify).
 */
router.post('/return', function (req, res) {
  const params = req.body;

  if (!ecpay.verifyCheckMacValue(params)) {
    return res.redirect('/orders?payment=invalid');
  }

  const { MerchantTradeNo } = params;
  const order = db.prepare('SELECT * FROM orders WHERE ecpay_trade_no = ?').get(MerchantTradeNo);

  if (!order) {
    return res.redirect('/orders');
  }

  res.redirect(`/orders/${order.id}?payment=verifying`);
});

/**
 * POST /api/ecpay/query/:orderId
 * Actively query ECPay for payment status.
 * Used when OrderResultURL browser redirect was missed or for manual verification.
 * TradeStatus: "1" = paid, "0" = not yet paid, "10200095" = trade not established
 */
router.post('/query/:orderId', authMiddleware, async function (req, res) {
  const { orderId } = req.params;
  const userId = req.user.userId;

  const order = db.prepare('SELECT * FROM orders WHERE id = ? AND user_id = ?').get(orderId, userId);
  if (!order) {
    return res.status(404).json({ data: null, error: 'NOT_FOUND', message: '訂單不存在' });
  }
  if (!order.ecpay_trade_no) {
    return res.status(400).json({
      data: null,
      error: 'NO_TRADE',
      message: '此訂單尚未發起 ECPay 付款，請先點擊「前往 ECPay 付款」',
    });
  }

  try {
    const tradeInfo = await ecpay.queryTradeInfo(order.ecpay_trade_no);

    if (tradeInfo.CheckMacValue && !ecpay.verifyCheckMacValue(tradeInfo)) {
      return res.status(502).json({
        data: null,
        error: 'INVALID_RESPONSE',
        message: '綠界回傳資料驗證失敗',
      });
    }

    if (order.status === 'pending') {
      const tradeStatus = String(tradeInfo.TradeStatus);
      if (tradeStatus === '1') {
        db.prepare('UPDATE orders SET status = ? WHERE id = ?').run('paid', order.id);
      } else if (tradeStatus !== '0' && tradeStatus !== '10200095') {
        db.prepare('UPDATE orders SET status = ? WHERE id = ?').run('failed', order.id);
      }
    }

    const updatedOrder = db.prepare('SELECT * FROM orders WHERE id = ?').get(order.id);
    const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id);

    return res.json({
      data: { order: { ...updatedOrder, items }, tradeInfo },
      error: null,
      message: '查詢成功',
    });
  } catch (err) {
    return res.status(502).json({
      data: null,
      error: 'ECPAY_ERROR',
      message: '查詢綠界付款狀態失敗，請稍後再試',
    });
  }
});

module.exports = router;
