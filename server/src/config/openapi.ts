export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'FreshFlow Smart Fruit Marketplace & Vendor Management API',
    version: '1.0.0',
    description:
      'REST API for FreshFlow — Smart Fruit Marketplace, Rule-Based Inventory & Expiry Management, Order Lifecycle, and Admin Governance.',
  },
  servers: [
    { url: '/api', description: 'Current API Server' },
    { url: 'http://localhost:5000/api', description: 'Local Development Server' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
  },
  paths: {
    '/health': {
      get: { summary: 'API Health Check', responses: { '200': { description: 'Healthy' } } },
    },
    '/auth/register': {
      post: {
        summary: 'Register a Customer or Vendor account',
        responses: { '201': { description: 'Account created' }, '409': { description: 'Duplicate email' } },
      },
    },
    '/auth/login': {
      post: {
        summary: 'Authenticate and receive JWT + HTTP-only cookie',
        responses: { '200': { description: 'Authenticated' }, '401': { description: 'Invalid credentials' } },
      },
    },
    '/auth/logout': {
      post: { summary: 'Clear authentication cookie', responses: { '200': { description: 'Logged out' } } },
    },
    '/auth/me': {
      get: {
        summary: 'Get authenticated user profile',
        security: [{ bearerAuth: [] }],
        responses: { '200': { description: 'Current user' }, '401': { description: 'Unauthorized' } },
      },
    },
    '/products': {
      get: {
        summary: 'List marketplace fruits with search, filters, sorting, and pagination',
        responses: { '200': { description: 'Paginated product list' } },
      },
      post: {
        summary: 'Create a fruit listing (Approved Vendor)',
        security: [{ bearerAuth: [] }],
        responses: { '201': { description: 'Product created' } },
      },
    },
    '/products/{id}': {
      get: { summary: 'Get fruit details', responses: { '200': { description: 'Product details' } } },
      put: {
        summary: 'Update fruit listing (Owner Vendor or Admin)',
        security: [{ bearerAuth: [] }],
        responses: { '200': { description: 'Product updated' } },
      },
      delete: {
        summary: 'Delete fruit listing (Owner Vendor or Admin)',
        security: [{ bearerAuth: [] }],
        responses: { '200': { description: 'Product deleted' } },
      },
    },
    '/inventory': {
      get: {
        summary: 'Get vendor inventory overview, valuation, batches, and recommendations',
        security: [{ bearerAuth: [] }],
        responses: { '200': { description: 'Inventory overview' } },
      },
    },
    '/inventory/batches': {
      post: {
        summary: 'Add procurement inventory batch',
        security: [{ bearerAuth: [] }],
        responses: { '201': { description: 'Batch created' } },
      },
    },
    '/inventory/batches/{id}': {
      put: {
        summary: 'Update inventory batch',
        security: [{ bearerAuth: [] }],
        responses: { '200': { description: 'Batch updated' } },
      },
    },
    '/inventory/alerts': {
      get: {
        summary: 'Get low-stock, near-expiry, and expired alerts with rule-based discount suggestions',
        security: [{ bearerAuth: [] }],
        responses: { '200': { description: 'Alerts list' } },
      },
    },
    '/inventory/wastage': {
      post: {
        summary: 'Record stock wastage or expired write-off',
        security: [{ bearerAuth: [] }],
        responses: { '201': { description: 'Wastage recorded' } },
      },
    },
    '/cart': {
      get: { summary: 'Get customer cart', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Cart' } } },
    },
    '/cart/items': {
      post: { summary: 'Add item to cart', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Updated cart' } } },
    },
    '/cart/items/{productId}': {
      put: { summary: 'Update cart item quantity', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Updated cart' } } },
      delete: { summary: 'Remove item from cart', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Updated cart' } } },
    },
    '/orders': {
      post: { summary: 'Create order(s) from cart or payload with server-side validation', security: [{ bearerAuth: [] }], responses: { '201': { description: 'Order created' } } },
      get: { summary: 'List orders scoped to caller role', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Orders' } } },
    },
    '/orders/{id}/status': {
      patch: { summary: 'Update order fulfilment status (Vendor)', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Status updated' } } },
    },
    '/orders/{id}/cancel': {
      post: { summary: 'Cancel eligible order and restore stock', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Cancelled' } } },
    },
    '/admin/dashboard': {
      get: { summary: 'Admin platform overview', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Dashboard data' } } },
    },
    '/admin/vendors/{id}/approval': {
      patch: { summary: 'Approve or reject vendor application', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Updated vendor approval' } } },
    },
    '/analytics/vendor': {
      get: { summary: 'Vendor sales & inventory analytics', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Vendor analytics' } } },
    },
    '/analytics/admin': {
      get: { summary: 'Platform-wide admin analytics', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Admin analytics' } } },
    },
  },
};
