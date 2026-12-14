/**
 * ==================== PAGE INTEGRATION EXAMPLES ====================
 * 
 * Complete, ready-to-use integration code for all main pages
 * Copy these examples into your respective page JavaScript files
 */

// ==================== REGISTER PAGE (Register.js) ====================

/**
 * Customer Registration Form Handler
 * 
 * Integration: Add this to Register.js
 */
(function() {
    const form = document.getElementById("registrationForm");
    if (!form) return;

    form.addEventListener("submit", function(e) {
        e.preventDefault();

        const inputs = {
            name: document.querySelector('input[placeholder="Full Name"]'),
            email: document.querySelector('input[placeholder="Email ID"]'),
            phone: document.querySelector('input[placeholder="Phone Number"]'),
            password: document.querySelector('input[placeholder="Password"]'),
            confirmPassword: document.querySelector('input[placeholder="Confirm Password"]')
        };

        // Get values
        const name = inputs.name ? inputs.name.value.trim() : '';
        const email = inputs.email ? inputs.email.value.trim() : '';
        const phone = inputs.phone ? inputs.phone.value.trim() : '';
        const password = inputs.password ? inputs.password.value : '';
        const confirmPassword = inputs.confirmPassword ? inputs.confirmPassword.value : '';

        // Client-side validation
        if (!name || name.length < 2) {
            alert('Please enter a valid name (at least 2 characters)');
            return;
        }

        if (!email || !isValidEmail(email)) {
            alert('Please enter a valid email address');
            return;
        }

        if (!phone || !isValidPhone(phone)) {
            alert('Please enter a valid phone number (at least 10 digits)');
            return;
        }

        if (!password || password.length < 6) {
            alert('Password must be at least 6 characters');
            return;
        }

        if (password !== confirmPassword) {
            alert('Passwords do not match');
            return;
        }

        // Register using database function
        const result = registerCustomer(name, email, phone, password);

        if (result.success) {
            // Save user data to localStorage
            localStorage.setItem("currentCustomerId", result.customerId);
            localStorage.setItem("currentCustomerName", name);
            localStorage.setItem("currentCustomerEmail", email);

            // Set session data
            sessionStorage.setItem("uthLoggedIn", "true");
            sessionStorage.setItem("uthCurrentUser", name);
            sessionStorage.setItem("role", "customer");

            alert('Registration successful! Welcome to Urban Tiffin Hub');
            window.location.href = "hotels.html";
        } else {
            // Handle errors gracefully
            if (result.message.includes('already')) {
                alert('This email is already registered. Please login or use a different email.');
            } else {
                alert(result.message || 'Registration failed. Please try again.');
            }
        }
    });
})();

// ==================== LOGIN PAGE (Login.js) ====================

/**
 * Customer Login Form Handler
 * 
 * Integration: Add this to Login.js
 */
(function() {
    const form = document.getElementById("loginForm");
    if (!form) return;

    form.addEventListener("submit", function(e) {
        e.preventDefault();

        const usernameInput = document.getElementById("username") || 
                             document.querySelector('input[placeholder="Full Name or Email ID"]');
        const passwordInput = document.getElementById("password") || 
                             document.querySelector('input[placeholder="Password"]');

        if (!usernameInput || !passwordInput) return;

        const enteredIdentifier = usernameInput.value.trim();
        const enteredPassword = passwordInput.value;

        if (!enteredIdentifier || !enteredPassword) {
            alert('Please enter both username/email and password');
            return;
        }

        // Get all customers
        const customers = getCollection('uthCustomers');

        if (!customers || customers.length === 0) {
            alert('No customer accounts found. Please register first.');
            return;
        }

        // Find customer by name or email (case-insensitive)
        const customer = customers.find(function(c) {
            const nameMatch = String(c.name || '').toLowerCase() === enteredIdentifier.toLowerCase();
            const emailMatch = String(c.email || '').toLowerCase() === enteredIdentifier.toLowerCase();
            return nameMatch || emailMatch;
        });

        if (!customer) {
            alert('Customer not found. Please enter a registered name or email.');
            return;
        }

        // Verify password
        const decodedPassword = decodePassword(customer.password);
        if (enteredPassword !== decodedPassword) {
            alert('Incorrect password. Please try again.');
            return;
        }

        // Check account status
        if (customer.status !== 'active') {
            alert('Your account is ' + customer.status + '. Please contact support.');
            return;
        }

        // Save user data to localStorage
        localStorage.setItem("currentCustomerId", customer.id);
        localStorage.setItem("currentCustomerName", customer.name);
        localStorage.setItem("currentCustomerEmail", customer.email);

        // Set session data
        sessionStorage.setItem("uthLoggedIn", "true");
        sessionStorage.setItem("uthCurrentUser", customer.name);
        sessionStorage.setItem("role", "customer");

        alert("Welcome back, " + customer.name + "!");
        window.location.href = "hotels.html";
    });
})();

// ==================== HOMECHEF LOGIN (HomeChefLogin.html) ====================

/**
 * HomeChef Login Handler
 * 
 * Integration: Add this to HomeChef login page
 */
function handleHomeChefLogin() {
    const form = document.getElementById("homeChefLoginForm");
    if (!form) return;

    form.addEventListener("submit", function(e) {
        e.preventDefault();

        const emailInput = document.querySelector('input[type="email"]');
        const passwordInput = document.querySelector('input[type="password"]');

        if (!emailInput || !passwordInput) return;

        const email = emailInput.value.trim();
        const password = passwordInput.value;

        const chefs = getCollection('uthChefs');
        const chef = chefs.find(function(c) {
            return String(c.email).toLowerCase() === String(email).toLowerCase();
        });

        if (!chef) {
            alert('Chef account not found. Please register first.');
            return;
        }

        const decodedPassword = decodePassword(chef.password);
        if (password !== decodedPassword) {
            alert('Incorrect password.');
            return;
        }

        if (chef.status === 'Pending') {
            alert('Your account is pending admin approval.');
            return;
        }

        if (chef.status === 'Rejected') {
            alert('Your account has been rejected. Please contact support.');
            return;
        }

        // Save chef session
        localStorage.setItem("currentChefId", chef.id);
        localStorage.setItem("currentChefName", chef.name);

        sessionStorage.setItem("uthLoggedIn", "true");
        sessionStorage.setItem("role", "homechef");
        sessionStorage.setItem("uthCurrentUser", chef.name);

        alert("Welcome, Chef " + chef.name + "!");
        window.location.href = "homechef.html";
    });
}

// ==================== ADMIN LOGIN (AdminLogin.html) ====================

/**
 * Admin Login Handler
 * 
 * Integration: Add this to AdminLogin.js
 */
function handleAdminLogin() {
    const form = document.getElementById("adminLoginForm");
    if (!form) return;

    form.addEventListener("submit", function(e) {
        e.preventDefault();

        const emailInput = document.querySelector('input[type="email"]');
        const passwordInput = document.querySelector('input[type="password"]');

        if (!emailInput || !passwordInput) return;

        const email = emailInput.value.trim();
        const password = passwordInput.value;

        const admins = getCollection('uthAdmins');
        const admin = admins.find(function(a) {
            return String(a.email).toLowerCase() === String(email).toLowerCase();
        });

        if (!admin) {
            alert('Admin account not found.');
            return;
        }

        const decodedPassword = decodePassword(admin.password);
        if (password !== decodedPassword) {
            alert('Incorrect password.');
            return;
        }

        if (admin.status !== 'active') {
            alert('Your admin account is ' + admin.status);
            return;
        }

        // Save admin session
        localStorage.setItem("currentAdminId", admin.id);
        localStorage.setItem("currentAdminName", admin.name);

        sessionStorage.setItem("uthLoggedIn", "true");
        sessionStorage.setItem("role", "admin");
        sessionStorage.setItem("uthCurrentUser", admin.name);

        alert("Welcome, Admin " + admin.name + "!");
        window.location.href = "admin.html";
    });
}

// ==================== ORDERS PAGE ====================

/**
 * Display Customer Orders
 * 
 * Integration: Add this to orders page
 */
function loadCustomerOrders() {
    const customerId = localStorage.getItem('currentCustomerId');
    if (!customerId) {
        alert('Please login first');
        window.location.href = 'Login.html';
        return;
    }

    const orders = getOrdersByCustomerId(customerId);
    const container = document.getElementById('ordersContainer') || 
                      document.querySelector('.orders-table tbody');

    if (!container) return;

    container.innerHTML = '';

    if (orders.length === 0) {
        container.innerHTML = '<tr><td colspan="6"><p class="no-data">No orders yet</p></td></tr>';
        return;
    }

    orders.forEach(function(order) {
        const statusColor = {
            'Pending': '#FFA500',
            'Accepted': '#4169E1',
            'Preparing': '#FF6347',
            'Ready': '#228B22',
            'Delivered': '#006400',
            'Cancelled': '#DC143C'
        };

        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${order.id}</td>
            <td>${order.foodItem}</td>
            <td>${order.quantity}</td>
            <td>₹${order.price.toLocaleString('en-IN')}</td>
            <td>${order.chefName}</td>
            <td>
                <span class="status-badge" style="background-color: ${statusColor[order.status]}">
                    ${order.status}
                </span>
            </td>
            <td>${new Date(order.orderDate).toLocaleDateString()}</td>
            <td>
                <button class="btn btn-sm" onclick="viewOrderDetails('${order.id}')">Details</button>
            </td>
        `;
        container.appendChild(row);
    });
}

/**
 * Place new order form
 */
function handleOrderPlacement() {
    const form = document.getElementById("placeOrderForm");
    if (!form) return;

    form.addEventListener("submit", function(e) {
        e.preventDefault();

        const customerId = localStorage.getItem('currentCustomerId');
        const customerName = localStorage.getItem('currentCustomerName');

        if (!customerId) {
            alert('Please login first');
            window.location.href = 'Login.html';
            return;
        }

        const foodItem = document.querySelector('#foodItem')?.value || '';
        const quantity = parseInt(document.querySelector('#quantity')?.value) || 1;
        const price = parseFloat(document.querySelector('#price')?.value) || 0;
        const chefId = document.querySelector('#chefSelect')?.value || null;

        if (!foodItem) {
            alert('Please select a food item');
            return;
        }

        if (quantity < 1) {
            alert('Quantity must be at least 1');
            return;
        }

        if (price <= 0) {
            alert('Invalid price');
            return;
        }

        const result = placeOrder(customerId, customerName, foodItem, quantity, price, chefId);

        if (result.success) {
            alert('Order placed successfully! Order ID: ' + result.orderId);
            form.reset();
            loadCustomerOrders();
        } else {
            alert('Error: ' + result.message);
        }
    });
}

// ==================== SUBSCRIPTION PAGE ====================

/**
 * Subscribe to a chef
 */
function subscribeToChef(chefId, planName, amount) {
    const customerId = localStorage.getItem('currentCustomerId');

    if (!customerId) {
        alert('Please login first');
        window.location.href = 'Login.html';
        return;
    }

    if (!confirm(`Subscribe to ${planName} for ₹${amount}?`)) {
        return;
    }

    const result = createMonthlySubscription(customerId, chefId, planName, amount);

    if (result.success) {
        alert('Subscription successful! Enjoy the meals.');
        loadCustomerSubscriptions();
    } else {
        alert('Error: ' + result.message);
    }
}

/**
 * Display customer subscriptions
 */
function loadCustomerSubscriptions() {
    const customerId = localStorage.getItem('currentCustomerId');
    if (!customerId) {
        alert('Please login first');
        return;
    }

    const subscriptions = getSubscriptionsByCustomerId(customerId);
    const container = document.getElementById('subscriptionsList') || 
                      document.querySelector('.subscriptions-container');

    if (!container) return;

    container.innerHTML = '';

    if (subscriptions.length === 0) {
        container.innerHTML = '<p>No active subscriptions</p>';
        return;
    }

    subscriptions.forEach(function(sub) {
        const chef = getChefById(sub.chefId);
        const plan = getChefMealPlan(sub.chefId);

        const card = document.createElement('div');
        card.className = 'subscription-card';
        card.innerHTML = `
            <h3>${chef ? chef.name : 'Unknown Chef'}</h3>
            <p><strong>Plan:</strong> ${sub.planName}</p>
            <p><strong>Amount:</strong> ₹${sub.amount}</p>
            <p><strong>Status:</strong> ${sub.status}</p>
            <p><strong>Since:</strong> ${new Date(sub.subscribedAt).toLocaleDateString()}</p>
            ${plan ? `<p><strong>Weekly Plan:</strong> ${JSON.stringify(Object.keys(plan.weeklyPlan))}</p>` : ''}
            <button onclick="cancelSubscriptionCustomer('${sub.id}')">Cancel</button>
        `;
        container.appendChild(card);
    });
}

/**
 * Cancel subscription
 */
function cancelSubscriptionCustomer(subscriptionId) {
    if (!confirm('Cancel this subscription?')) {
        return;
    }

    const result = cancelSubscription(subscriptionId);

    if (result.success) {
        alert('Subscription cancelled');
        loadCustomerSubscriptions();
    } else {
        alert('Error: ' + result.message);
    }
}

// ==================== HOMECHEF DASHBOARD ====================

/**
 * Load chef's orders
 */
function loadChefOrders() {
    const chefId = localStorage.getItem('currentChefId');
    if (!chefId) {
        alert('Please login as a chef');
        window.location.href = 'HomeChefLogin.html';
        return;
    }

    const orders = getOrdersByChefId(chefId);
    const container = document.getElementById('chefOrdersContainer') || 
                      document.querySelector('.orders-list');

    if (!container) return;

    container.innerHTML = '';

    if (orders.length === 0) {
        container.innerHTML = '<p>No orders yet</p>';
        return;
    }

    orders.forEach(function(order) {
        const card = document.createElement('div');
        card.className = 'order-card';
        card.innerHTML = `
            <h4>${order.foodItem}</h4>
            <p>Customer: ${order.customerName}</p>
            <p>Quantity: ${order.quantity}</p>
            <p>Price: ₹${order.price}</p>
            <p>Status: ${order.status}</p>
            <button onclick="updateChefOrderStatus('${order.id}')">Update Status</button>
        `;
        container.appendChild(card);
    });
}

/**
 * Update order status by chef
 */
function updateChefOrderStatus(orderId) {
    const order = getOrderById(orderId);
    const chefId = localStorage.getItem('currentChefId');

    if (!chefId || String(order.chefId) !== String(chefId)) {
        alert('Unauthorized');
        return;
    }

    const newStatus = prompt(`Current status: ${order.status}\nNew status (Accepted/Preparing/Ready/Delivered):`);
    if (!newStatus) return;

    const result = updateOrderStatus(orderId, newStatus, chefId);

    if (result.success) {
        alert('Status updated');
        loadChefOrders();
    } else {
        alert('Error: ' + result.message);
    }
}

/**
 * Save meal plan by chef
 */
function handleMealPlanSave() {
    const form = document.getElementById("mealPlanForm");
    if (!form) return;

    form.addEventListener("submit", function(e) {
        e.preventDefault();

        const chefId = localStorage.getItem('currentChefId');
        if (!chefId) {
            alert('Please login first');
            return;
        }

        // Collect meal plan data (customize based on your form structure)
        const weeklyPlan = {
            Monday: { breakfast: '', lunch: '', dinner: '' },
            Tuesday: { breakfast: '', lunch: '', dinner: '' },
            // ... continue for all days
        };

        const festivalMeals = [
            // { festivalName: '', specialFood: '' }
        ];

        const subscriptionFees = {
            standard: 4999,
            premium: 6999
        };

        const result = saveChefMealPlan(chefId, weeklyPlan, festivalMeals, subscriptionFees, {
            chefName: localStorage.getItem('currentChefName')
        });

        if (result.success) {
            alert('Meal plan saved successfully');
            form.reset();
        } else {
            alert('Error: ' + result.message);
        }
    });
}

// ==================== UTILITY FUNCTIONS ====================

/**
 * Check if user is logged in
 */
function checkAuth(requiredRole) {
    const isLoggedIn = sessionStorage.getItem('uthLoggedIn') === 'true';
    const userRole = sessionStorage.getItem('role');

    if (!isLoggedIn) {
        alert('Please login first');
        window.location.href = 'Login.html';
        return false;
    }

    if (requiredRole && userRole !== requiredRole) {
        alert('You do not have permission to access this page');
        window.location.href = 'welcome.html';
        return false;
    }

    return true;
}

/**
 * Logout user
 */
function handleLogout() {
    if (confirm('Are you sure you want to logout?')) {
        localStorage.removeItem('currentCustomerId');
        localStorage.removeItem('currentCustomerName');
        localStorage.removeItem('currentCustomerEmail');
        localStorage.removeItem('currentChefId');
        localStorage.removeItem('currentChefName');
        localStorage.removeItem('currentAdminId');

        sessionStorage.removeItem('uthLoggedIn');
        sessionStorage.removeItem('uthCurrentUser');
        sessionStorage.removeItem('role');

        window.location.href = 'welcome.html';
    }
}

/**
 * Format currency for display
 */
function formatPrice(amount) {
    return '₹' + parseInt(amount || 0).toLocaleString('en-IN');
}

/**
 * View order/subscription details modal
 */
function viewOrderDetails(id) {
    const order = getOrderById(id);
    if (!order) {
        alert('Order not found');
        return;
    }

    alert(`
Order ID: ${order.id}
Food: ${order.foodItem}
Quantity: ${order.quantity}
Price: ${formatPrice(order.price)}
Chef: ${order.chefName}
Status: ${order.status}
Ordered: ${new Date(order.orderDate).toLocaleString()}
    `);
}

// ==================== AUTO-INITIALIZE ====================
document.addEventListener('DOMContentLoaded', function() {
    // Initialize database
    if (typeof initializeDatabase === 'function') {
        initializeDatabase();
    }

    // Check auth for protected pages
    const pageName = window.location.pathname.split('/').pop().toLowerCase();
    
    const customerPages = ['hotels.html', 'orders.html', 'subscription.html'];
    const chefPages = ['homechef.html'];
    const adminPages = ['admin.html'];

    if (customerPages.includes(pageName)) {
        checkAuth('customer');
    } else if (chefPages.includes(pageName)) {
        checkAuth('homechef');
    } else if (adminPages.includes(pageName)) {
        checkAuth('admin');
    }
});
