/**
 * Payment Helper
 * Razorpay payment integration helper for frontend
 */

class PaymentHelper {
  constructor() {
    this.scriptLoaded = false;
    this.loadRazorpayScript();
  }

  /**
   * Load Razorpay script dynamically
   */
  loadRazorpayScript() {
    if (window.Razorpay) {
      this.scriptLoaded = true;
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => {
      this.scriptLoaded = true;
    };
    document.body.appendChild(script);
  }

  /**
   * Initiate payment
   */
  async initiatePayment(orderId, amount, customer = {}) {
    if (!this.scriptLoaded) {
      notify.error('Payment gateway loading. Please try again.');
      return;
    }

    try {
      // Create payment order on backend
      const response = await fetch('/api/payments/create-order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiClient.token}`,
        },
        body: JSON.stringify({
          orderId,
          amount,
          customerId: customer.id || apiClient.user.id,
        }),
      });

      const result = await response.json();

      if (!result.success) {
        throw new Error(result.message);
      }

      const { order, key } = result.data;

      // Razorpay options
      const options = {
        key,
        amount: order.amount, // Amount in paise
        currency: 'INR',
        name: 'Urban Tiffin Hub',
        description: `Order #${orderId}`,
        order_id: order.id,
        customer: {
          name: customer.name || apiClient.user.name,
          email: customer.email || apiClient.user.email,
          contact: customer.phone || apiClient.user.phone,
        },
        handler: (response) => this.handlePaymentSuccess(response, orderId),
        prefill: {
          name: customer.name || apiClient.user.name,
          email: customer.email || apiClient.user.email,
          contact: customer.phone || apiClient.user.phone,
        },
        notes: {
          orderId: orderId,
          customerId: customer.id || apiClient.user.id,
        },
        theme: {
          color: '#ff6b35',
        },
      };

      // Open Razorpay checkout
      const rzp = new Razorpay(options);
      rzp.on('payment.failed', (error) => this.handlePaymentError(error, orderId));
      rzp.open();
    } catch (error) {
      console.error('Payment initiation error:', error);
      notify.error(error.message || 'Failed to initiate payment');
    }
  }

  /**
   * Handle successful payment
   */
  async handlePaymentSuccess(response, orderId) {
    try {
      // Verify payment on backend
      const verifyResponse = await fetch('/api/payments/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiClient.token}`,
        },
        body: JSON.stringify({
          orderId,
          paymentId: response.razorpay_payment_id,
          signature: response.razorpay_signature,
        }),
      });

      const result = await verifyResponse.json();

      if (result.success) {
        notify.success('Payment successful! Order confirmed.');
        // Redirect to order confirmation or orders page
        setTimeout(() => {
          window.location.href = 'orders.html';
        }, 2000);
      } else {
        throw new Error(result.message);
      }
    } catch (error) {
      console.error('Payment verification error:', error);
      notify.error('Payment verification failed');
    }
  }

  /**
   * Handle payment error
   */
  handlePaymentError(error, orderId) {
    console.error('Payment error:', error);
    notify.error(`Payment failed: ${error.description}`);
  }

  /**
   * Get payment history
   */
  async getPaymentHistory(customerId, page = 1, limit = 10) {
    try {
      const response = await fetch(
        `/api/payments/history?customerId=${customerId}&page=${page}&limit=${limit}`,
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${apiClient.token}`,
          },
        }
      );

      const result = await response.json();

      if (!result.success) {
        throw new Error(result.message);
      }

      return result.data;
    } catch (error) {
      console.error('Get payment history error:', error);
      notify.error('Failed to load payment history');
      return null;
    }
  }

  /**
   * Request refund
   */
  async requestRefund(paymentId, reason = '') {
    try {
      const response = await fetch(`/api/payments/${paymentId}/refund`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiClient.token}`,
        },
        body: JSON.stringify({ reason }),
      });

      const result = await response.json();

      if (result.success) {
        notify.success('Refund request sent');
        return result.data;
      } else {
        throw new Error(result.message);
      }
    } catch (error) {
      console.error('Refund request error:', error);
      notify.error(error.message || 'Failed to request refund');
      return null;
    }
  }

  /**
   * Format currency for display
   */
  formatCurrency(amount) {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
    }).format(amount);
  }

  /**
   * Show payment receipt
   */
  showReceipt(payment) {
    const receiptHTML = `
      <div class="card">
        <div class="card-header">
          <h3>Payment Receipt</h3>
        </div>
        <div class="card-body">
          <div class="flex-between mb-md">
            <span>Order ID:</span>
            <strong>${payment.orderId}</strong>
          </div>
          <div class="flex-between mb-md">
            <span>Amount:</span>
            <strong>${this.formatCurrency(payment.amount)}</strong>
          </div>
          <div class="flex-between mb-md">
            <span>Payment ID:</span>
            <code>${payment.paymentId}</code>
          </div>
          <div class="flex-between mb-md">
            <span>Status:</span>
            <span class="badge badge-success">${payment.status}</span>
          </div>
          <div class="flex-between">
            <span>Date:</span>
            <span>${new Date(payment.createdAt).toLocaleDateString()}</span>
          </div>
        </div>
      </div>
    `;

    return receiptHTML;
  }
}

// Create global payment helper instance
const paymentHelper = new PaymentHelper();

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = paymentHelper;
}
