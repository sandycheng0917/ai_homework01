const { createApp, ref, onMounted } = Vue;

createApp({
  setup() {
    if (!Auth.requireAuth()) return {};

    const el = document.getElementById('app');
    const orderId = el.dataset.orderId;
    const paymentResult = ref(el.dataset.paymentResult || null);

    const order = ref(null);
    const loading = ref(true);
    const paying = ref(false);

    const statusMap = {
      pending: { label: '待付款', cls: 'bg-apricot/20 text-apricot' },
      paid: { label: '已付款', cls: 'bg-sage/20 text-sage' },
      failed: { label: '付款失敗', cls: 'bg-red-100 text-red-600' },
    };

    const paymentMessages = {
      verifying: { text: '付款驗證中，請稍候...', cls: 'bg-blue-50 text-blue-600 border border-blue-100' },
      success: { text: '付款成功！感謝您的購買。', cls: 'bg-sage/10 text-sage border border-sage/20' },
      failed: { text: '付款失敗，請重試或聯繫客服。', cls: 'bg-red-50 text-red-600 border border-red-100' },
      cancel: { text: '付款已取消。', cls: 'bg-apricot/10 text-apricot border border-apricot/20' },
      invalid: { text: '付款資料驗證失敗，請聯繫客服。', cls: 'bg-red-50 text-red-600 border border-red-100' },
    };

    // Submit ECPay AIO checkout form by building a hidden form and POSTing it
    async function goToEcpay() {
      if (!order.value || paying.value) return;
      paying.value = true;
      try {
        const res = await apiFetch('/api/ecpay/checkout/' + order.value.id, { method: 'POST' });
        const { url, params } = res.data;

        const form = document.createElement('form');
        form.method = 'POST';
        form.action = url;
        Object.entries(params).forEach(([key, value]) => {
          const input = document.createElement('input');
          input.type = 'hidden';
          input.name = key;
          input.value = value;
          form.appendChild(input);
        });
        document.body.appendChild(form);
        form.submit();
        // Browser navigates away; don't reset paying
      } catch (e) {
        Notification.show((e.data && e.data.message) || '建立付款失敗', 'error');
        paying.value = false;
      }
    }

    // Actively query ECPay for payment status (for use after returning from payment page)
    async function queryPayment() {
      if (!order.value || paying.value) return;
      paying.value = true;
      try {
        const res = await apiFetch('/api/ecpay/query/' + order.value.id, { method: 'POST' });
        order.value = res.data.order;
        if (res.data.order.status === 'paid') {
          paymentResult.value = 'success';
          Notification.show('付款已確認！', 'success');
        } else if (res.data.order.status === 'failed') {
          paymentResult.value = 'failed';
          Notification.show('付款失敗', 'error');
        } else {
          Notification.show('付款尚未完成，請完成付款後再查詢', 'info');
        }
      } catch (e) {
        Notification.show((e.data && e.data.message) || '查詢失敗', 'error');
      } finally {
        paying.value = false;
      }
    }

    onMounted(async function () {
      try {
        const res = await apiFetch('/api/orders/' + orderId);
        order.value = res.data;
        // Auto-query ECPay for payment verification when returned from payment gateway
        if (paymentResult.value === 'verifying') {
          await queryPayment();
        }
      } catch (e) {
        Notification.show('載入訂單失敗', 'error');
      } finally {
        loading.value = false;
      }
    });

    return { order, loading, paying, paymentResult, statusMap, paymentMessages, goToEcpay, queryPayment };
  }
}).mount('#app');
