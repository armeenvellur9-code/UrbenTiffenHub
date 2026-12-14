/**
 * API Client for Urban Tiffin Hub
 * Centralized API communication layer
 * Handles authentication, error handling, and request/response processing
 */

class APIClient {
  constructor(baseURL = 'http://localhost:5000/api') {
    this.baseURL = baseURL;
    this.token = localStorage.getItem('authToken');
    this.user = JSON.parse(localStorage.getItem('currentUser') || '{}');
  }

  /**
   * Get authorization headers
   */
  getHeaders() {
    const headers = {
      'Content-Type': 'application/json',
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    return headers;
  }

  /**
   * Handle API errors with user-friendly messages
   */
  handleError(error) {
    console.error('API Error:', error);

    if (error.response?.status === 401) {
      // Token expired or invalid
      this.clearAuth();
      window.location.href = 'Login.html';
      throw new Error('Session expired. Please login again.');
    }

    if (error.response?.status === 403) {
      throw new Error('You do not have permission to perform this action.');
    }

    const message = error.response?.data?.message || error.message || 'An error occurred';
    throw new Error(message);
  }

  /**
   * Make HTTP request
   */
  async request(method, endpoint, data = null) {
    try {
      const options = {
        method,
        headers: this.getHeaders(),
      };

      if (data) {
        options.body = JSON.stringify(data);
      }

      const response = await fetch(`${this.baseURL}${endpoint}`, options);
      const result = await response.json();

      if (!response.ok) {
        throw { response: { status: response.status, data: result } };
      }

      return result;
    } catch (error) {
      this.handleError(error);
    }
  }

  /**
   * Set authentication token and user
   */
  setAuth(token, user) {
    this.token = token;
    this.user = user;
    localStorage.setItem('authToken', token);
    localStorage.setItem('currentUser', JSON.stringify(user));
  }

  /**
   * Clear authentication
   */
  clearAuth() {
    this.token = null;
    this.user = {};
    localStorage.removeItem('authToken');
    localStorage.removeItem('currentUser');
  }

  /**
   * Check if user is authenticated
   */
  isAuthenticated() {
    return !!this.token;
  }

  /**
   * Get current user
   */
  getCurrentUser() {
    return this.user;
  }

  /**
   * Check if user has specific role
   */
  hasRole(role) {
    return this.user?.role === role;
  }

  // =====================
  // AUTHENTICATION ROUTES
  // =====================

  /**
   * Register customer
   */
  async registerCustomer(name, email, phone, password) {
    return this.request('POST', '/auth/register-customer', {
      name,
      email,
      phone,
      password,
    });
  }

  /**
   * Register chef
   */
  async registerChef(name, email, phone, location, password) {
    return this.request('POST', '/auth/register-chef', {
      name,
      email,
      phone,
      location,
      password,
    });
  }

  /**
   * Login
   */
  async login(email, password) {
    const result = await this.request('POST', '/auth/login', { email, password });
    if (result.success) {
      this.setAuth(result.data.token, result.data.user);
    }
    return result;
  }

  /**
   * Get current user profile
   */
  async getCurrentUserProfile() {
    return this.request('GET', '/auth/me');
  }

  /**
   * Refresh token
   */
  async refreshToken() {
    const result = await this.request('POST', '/auth/refresh-token');
    if (result.success) {
      this.setAuth(result.data.token, result.data.user);
    }
    return result;
  }

  /**
   * Logout
   */
  logout() {
    this.clearAuth();
  }

  // =====================
  // USER ROUTES
  // =====================

  /**
   * Get user profile
   */
  async getUserProfile() {
    return this.request('GET', '/users/profile');
  }

  /**
   * Update user profile
   */
  async updateUserProfile(name, phone, address) {
    return this.request('PUT', '/users/profile', {
      name,
      phone,
      address,
    });
  }

  /**
   * Change password
   */
  async changePassword(currentPassword, newPassword) {
    return this.request('PUT', '/users/change-password', {
      currentPassword,
      newPassword,
    });
  }

  /**
   * Get all users (admin only)
   */
  async getAllUsers(page = 1, limit = 10) {
    return this.request('GET', `/users?page=${page}&limit=${limit}`);
  }

  /**
   * Get user by ID (admin only)
   */
  async getUserById(userId) {
    return this.request('GET', `/users/${userId}`);
  }

  /**
   * Delete user (admin only)
   */
  async deleteUser(userId) {
    return this.request('DELETE', `/users/${userId}`);
  }

  // =====================
  // HOMECHEF ROUTES
  // =====================

  /**
   * Register as chef
   */
  async registerAsChef(bio, location, mealPlan = {}, subscriptionFee = 500) {
    return this.request('POST', '/chefs', {
      bio,
      location,
      mealPlan,
      subscriptionFee,
    });
  }

  /**
   * Get all approved chefs
   */
  async getAllChefs(page = 1, limit = 12, filters = {}) {
    let query = `/chefs?page=${page}&limit=${limit}`;
    if (filters.minRating) query += `&minRating=${filters.minRating}`;
    if (filters.maxPrice) query += `&maxPrice=${filters.maxPrice}`;
    if (filters.search) query += `&search=${filters.search}`;
    return this.request('GET', query);
  }

  /**
   * Get chef profile
   */
  async getChefProfile(chefId) {
    return this.request('GET', `/chefs/${chefId}`);
  }

  /**
   * Update chef profile
   */
  async updateChefProfile(chefId, bio, location, subscriptionFee) {
    return this.request('PUT', `/chefs/${chefId}/profile`, {
      bio,
      location,
      subscriptionFee,
    });
  }

  /**
   * Get chef meal plan
   */
  async getChefMealPlan(chefId) {
    return this.request('GET', `/chefs/${chefId}/meal-plan`);
  }

  /**
   * Update chef meal plan
   */
  async updateChefMealPlan(chefId, mealPlan) {
    return this.request('PUT', `/chefs/${chefId}/meal-plan`, { mealPlan });
  }

  /**
   * Get all chefs pending approval (admin only)
   */
  async getPendingChefs(page = 1, limit = 10) {
    return this.request('GET', `/chefs/pending?page=${page}&limit=${limit}`);
  }

  /**
   * Approve chef (admin only)
   */
  async approveChef(chefId) {
    return this.request('POST', `/chefs/${chefId}/approve`);
  }

  /**
   * Reject chef (admin only)
   */
  async rejectChef(chefId, reason = '') {
    return this.request('POST', `/chefs/${chefId}/reject`, { reason });
  }

  /**
   * Suspend chef (admin only)
   */
  async suspendChef(chefId, reason = '') {
    return this.request('POST', `/chefs/${chefId}/suspend`, { reason });
  }

  // =====================
  // ORDER ROUTES
  // =====================

  /**
   * Create order
   */
  async createOrder(chefId, items, totalPrice, deliveryAddress, deliveryDate) {
    return this.request('POST', '/orders', {
      chefId,
      items,
      totalPrice,
      deliveryAddress,
      deliveryDate,
    });
  }

  /**
   * Get customer's orders
   */
  async getCustomerOrders(page = 1, limit = 10) {
    return this.request('GET', `/orders/customer?page=${page}&limit=${limit}`);
  }

  /**
   * Get chef's orders
   */
  async getChefOrders(page = 1, limit = 10) {
    return this.request('GET', `/orders/chef?page=${page}&limit=${limit}`);
  }

  /**
   * Get all orders (admin only)
   */
  async getAllOrders(page = 1, limit = 10, filters = {}) {
    let query = `/orders?page=${page}&limit=${limit}`;
    if (filters.status) query += `&status=${filters.status}`;
    if (filters.chefId) query += `&chefId=${filters.chefId}`;
    return this.request('GET', query);
  }

  /**
   * Get order by ID
   */
  async getOrder(orderId) {
    return this.request('GET', `/orders/${orderId}`);
  }

  /**
   * Update order status
   */
  async updateOrderStatus(orderId, status) {
    return this.request('PATCH', `/orders/${orderId}/status`, { status });
  }

  /**
   * Cancel order
   */
  async cancelOrder(orderId) {
    return this.request('DELETE', `/orders/${orderId}`);
  }

  // =====================
  // SUBSCRIPTION ROUTES
  // =====================

  /**
   * Create subscription
   */
  async createSubscription(chefId, planName, amount) {
    return this.request('POST', '/subscriptions', {
      chefId,
      planName,
      amount,
    });
  }

  /**
   * Get customer's subscriptions
   */
  async getCustomerSubscriptions() {
    return this.request('GET', '/subscriptions/customer');
  }

  /**
   * Get chef's subscribers
   */
  async getChefSubscribers(chefId) {
    return this.request('GET', `/subscriptions/chef/${chefId}`);
  }

  /**
   * Get subscription by ID
   */
  async getSubscription(subscriptionId) {
    return this.request('GET', `/subscriptions/${subscriptionId}`);
  }

  /**
   * Update subscription
   */
  async updateSubscription(subscriptionId, planName, amount) {
    return this.request('PUT', `/subscriptions/${subscriptionId}`, {
      planName,
      amount,
    });
  }

  /**
   * Cancel subscription
   */
  async cancelSubscription(subscriptionId) {
    return this.request('POST', `/subscriptions/${subscriptionId}/cancel`);
  }

  /**
   * Delete subscription (admin only)
   */
  async deleteSubscription(subscriptionId) {
    return this.request('DELETE', `/subscriptions/${subscriptionId}`);
  }

  // =====================
  // RATING ROUTES
  // =====================

  /**
   * Create or update rating
   */
  async createRating(chefId, stars, review = '') {
    return this.request('POST', '/ratings', {
      chefId,
      stars,
      review,
    });
  }

  /**
   * Get chef's ratings
   */
  async getChefRatings(chefId, page = 1, limit = 10) {
    return this.request('GET', `/ratings/chef/${chefId}?page=${page}&limit=${limit}`);
  }

  /**
   * Get current user's rating for a chef
   */
  async getMyRating(chefId) {
    return this.request('GET', `/ratings/chef/${chefId}/my-rating`);
  }

  /**
   * Delete rating (admin only)
   */
  async deleteRating(ratingId) {
    return this.request('DELETE', `/ratings/${ratingId}`);
  }

  // =====================
  // PAYMENT ROUTES
  // =====================

  /**
   * Create payment order (Razorpay)
   */
  async createPaymentOrder(orderId, amount) {
    return this.request('POST', '/payments/create-order', {
      orderId,
      amount,
    });
  }

  /**
   * Verify payment
   */
  async verifyPayment(orderId, paymentId, signature) {
    return this.request('POST', '/payments/verify', {
      orderId,
      paymentId,
      signature,
    });
  }

  /**
   * Get payment details
   */
  async getPaymentDetails(paymentId) {
    return this.request('GET', `/payments/${paymentId}`);
  }

  // =====================
  // ANALYTICS ROUTES
  // =====================

  /**
   * Get dashboard analytics (admin only)
   */
  async getDashboardAnalytics() {
    return this.request('GET', '/analytics/dashboard');
  }

  /**
   * Get chef analytics
   */
  async getChefAnalytics(chefId) {
    return this.request('GET', `/analytics/chef/${chefId}`);
  }

  /**
   * Get revenue analytics
   */
  async getRevenueAnalytics(startDate, endDate) {
    return this.request(
      'GET',
      `/analytics/revenue?startDate=${startDate}&endDate=${endDate}`
    );
  }

  // =====================
  // SEARCH & FILTER
  // =====================

  /**
   * Search chefs
   */
  async searchChefs(query, filters = {}) {
    let url = `/chefs/search?q=${encodeURIComponent(query)}`;
    if (filters.minRating) url += `&minRating=${filters.minRating}`;
    if (filters.maxPrice) url += `&maxPrice=${filters.maxPrice}`;
    if (filters.cuisine) url += `&cuisine=${filters.cuisine}`;
    return this.request('GET', url);
  }

  /**
   * Get featured chefs
   */
  async getFeaturedChefs() {
    return this.request('GET', '/chefs?featured=true&limit=6');
  }

  /**
   * Get trending chefs (top rated)
   */
  async getTrendingChefs() {
    return this.request('GET', '/chefs?sort=-averageRating&limit=8');
  }
}

// Create and export global API client instance
const apiClient = new APIClient(
  process.env.REACT_APP_API_URL || 'http://localhost:5000/api'
);

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = apiClient;
}
