import { paymentsApi } from '../api/endpoints'

const SCRIPT_URL = 'https://checkout.razorpay.com/v1/checkout.js'
let scriptPromise = null

/** Loads Razorpay Checkout once, only when online payment is actually used. */
const loadCheckoutScript = () => {
  if (window.Razorpay) return Promise.resolve()
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = SCRIPT_URL
      script.async = true
      script.onload = () => resolve()
      script.onerror = () => {
        scriptPromise = null
        reject(new Error('Could not load the payment window. Please check your connection and try again.'))
      }
      document.body.appendChild(script)
    })
  }
  return scriptPromise
}

/**
 * Pays for one of our orders with Razorpay.
 *   1. asks our API to create a Razorpay order (amount set by the server)
 *   2. opens Razorpay Checkout
 *   3. sends the signed result to our API, which verifies the signature
 * Resolves to the verified (paid) order. Rejects with { dismissed: true } if
 * the customer closes the window.
 */
export async function payWithRazorpay(order) {
  await loadCheckoutScript()
  const { data: rzp } = await paymentsApi.createRazorpayOrder(order.id)

  return new Promise((resolve, reject) => {
    const checkout = new window.Razorpay({
      key: rzp.keyId,
      order_id: rzp.razorpayOrderId,
      amount: rzp.amount,
      currency: rzp.currency,
      name: 'AVENZA',
      description: `Order ${rzp.orderNumber}`,
      prefill: rzp.prefill,
      theme: { color: '#0f0f0f' },
      handler: async (response) => {
        try {
          const { data } = await paymentsApi.verifyRazorpay({ orderId: order.id, ...response })
          resolve(data)
        } catch (err) {
          reject(err)
        }
      },
      modal: { ondismiss: () => reject(Object.assign(new Error('Payment window closed'), { dismissed: true })) },
    })
    checkout.on('payment.failed', (resp) => {
      reject(new Error(resp?.error?.description ?? 'The payment failed. You have not been charged.'))
    })
    checkout.open()
  })
}
