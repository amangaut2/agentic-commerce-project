/**
 * ACP Tool Manifest
 * Defines all ChatGPT function-calling tool schemas for this platform.
 * Consumed by any AI client integrating with this backend.
 */

const tools = [
  {
    type: 'function',
    function: {
      name: 'start_session',
      description: 'Start a new ACP session. Must be called first. Returns a sessionToken required by all other tools.',
      parameters: { type: 'object', properties: {} }
    }
  },
  {
    type: 'function',
    function: {
      name: 'search_products',
      description: 'Search products from multiple merchants. Supports smart ranking: include "cheap", "best", or "premium" in query.',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Search keyword. E.g. "best shirt", "cheap polo", "premium linen"' },
          sessionToken: { type: 'string', description: 'Session token from start_session' }
        },
        required: ['query', 'sessionToken']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'get_product_details',
      description: 'Get full details and similar products for a specific product ID.',
      parameters: {
        type: 'object',
        properties: {
          productId: { type: 'string', description: 'Product ID, e.g. "m1-001"' },
          sessionToken: { type: 'string' }
        },
        required: ['productId', 'sessionToken']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'initiate_checkout',
      description: 'Create a checkout order for a product. Use productId="lastViewed" to buy the last viewed product.',
      parameters: {
        type: 'object',
        properties: {
          productId: { type: 'string', description: 'Product ID or "lastViewed"' },
          sessionToken: { type: 'string' }
        },
        required: ['productId', 'sessionToken']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'get_payment_options',
      description: 'Retrieve available payment methods (CARD, SYNCHRONY with EMI and cashback) for an order.',
      parameters: {
        type: 'object',
        properties: {
          orderId: { type: 'string' },
          sessionToken: { type: 'string' }
        },
        required: ['orderId', 'sessionToken']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'select_payment_method',
      description: 'Select a payment method for an order. Options: CARD or SYNCHRONY.',
      parameters: {
        type: 'object',
        properties: {
          orderId: { type: 'string' },
          method: { type: 'string', enum: ['CARD', 'SYNCHRONY'] },
          sessionToken: { type: 'string' }
        },
        required: ['orderId', 'method', 'sessionToken']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'confirm_payment',
      description: 'Process payment for an order via Synchrony. Returns transactionId, cashback, and EMI info.',
      parameters: {
        type: 'object',
        properties: {
          orderId: { type: 'string' },
          sessionToken: { type: 'string' }
        },
        required: ['orderId', 'sessionToken']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'get_order_details',
      description: 'Retrieve full order details including status, product, and transaction info.',
      parameters: {
        type: 'object',
        properties: {
          orderId: { type: 'string' },
          sessionToken: { type: 'string' }
        },
        required: ['orderId', 'sessionToken']
      }
    }
  }
];

module.exports = tools;
