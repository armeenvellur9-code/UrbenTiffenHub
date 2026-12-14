/**
 * ==================== ADMIN INTEGRATION GUIDE ====================
 * 
 * This file provides complete integration examples for admin functionality
 * in the Urban Tiffin Hub application.
 * 
 * Include this file in your admin.html:
 * <script src="adminIntegration.js"></script>
 */

// ==================== ADMIN DASHBOARD - INITIALIZATION ====================

/**
 * Initialize admin dashboard on page load
 */
function initializeAdminDashboard() {
    // Check if user is logged in as admin
    if (!isAdminLoggedIn()) {
        window.location.href = 'AdminLogin.html';
        return;
    }

    // Load and display statistics
    updateDashboardCards();
    loadPendingChefApprovals();
    loadRecentOrders();
    loadCustomerList();
    loadChefList();
    loadSubscriptionsList();
}

/**
 * Check if current user is admin
 */
function isAdminLoggedIn() {
    const isLoggedIn = sessionStorage.getItem('uthLoggedIn') === 'true';
    const role = sessionStorage.getItem('role');
    return isLoggedIn && role === 'admin';
}

/**
 * Redirect non-admin users
 */
function requireAdmin() {
    if (!isAdminLoggedIn()) {
        alert('Admin access required');
        window.location.href = 'AdminLogin.html';
    }
}

// ==================== DASHBOARD STATS ====================

/**
 * Update dashboard stat cards
 */
function updateDashboardCards() {
    const stats = getDashboardStats();

    // Update stat cards with IDs from admin.html
    setElementText('totalCustomersCard', stats.totalCustomers.toString());
    setElementText('totalChefsCard', stats.approvedChefs.toString());
    setElementText('totalOrdersCard', stats.totalOrders.toString());
    setElementText('totalRevenueCard', '₹' + formatCurrency(stats.totalRevenue));
    setElementText('pendingOrdersCard', stats.pendingOrders.toString());
    setElementText('activeSubscriptionsCard', stats.activeSubscriptions.toString());
    
    // Update additional stats
    setElementText('cancelledOrdersCard', stats.cancelledOrders || 0);
    setElementText('averageOrderValueCard', '₹' + formatCurrency(stats.averageOrderValue));
    setElementText('pendingChefsCard', stats.pendingChefs.toString());
}

/**
 * Helper: Set element text content
 */
function setElementText(elementId, text) {
    const element = document.getElementById(elementId);
    if (element) element.textContent = text;
}

/**
 * Helper: Format currency
 */
function formatCurrency(amount) {
    return parseInt(amount || 0).toLocaleString('en-IN');
}

function buildAddressText(parts) {
    const values = parts.filter(function (part) {
        return String(part || '').trim();
    });
    return values.length ? values.join(', ') : 'Not provided';
}

function getDefaultCustomerAddress(customerId) {
    if (!customerId) {
        return 'Not provided';
    }

    try {
        const scopedKey = 'uthProfileAddresses:' + String(customerId);
        const scopedValue = localStorage.getItem(scopedKey);
        const storedAddresses = scopedValue ? JSON.parse(scopedValue) : [];

        if (Array.isArray(storedAddresses) && storedAddresses.length) {
            const defaultAddress = storedAddresses.find(function (item) {
                return !!(item && item.isDefault);
            }) || storedAddresses[0];

            if (defaultAddress) {
                return buildAddressText([
                    defaultAddress.house,
                    defaultAddress.street,
                    defaultAddress.city,
                    defaultAddress.state,
                    defaultAddress.pincode
                ]);
            }
        }
    } catch (error) {
        // Fallback to customer record address when profile scope data is unavailable.
    }

    const customer = getCustomerById(customerId);
    if (customer && customer.address) {
        return buildAddressText([
            customer.address.house,
            customer.address.area,
            customer.address.city || customer.address.district,
            customer.address.state,
            customer.address.pincode
        ]);
    }

    return 'Not provided';
}

// ==================== CHEF MANAGEMENT ====================

/**
 * Load pending chef approvals
 */
function loadPendingChefApprovals() {
    const pendingChefs = getPendingChefApprovals();
    const container = document.getElementById('pendingChefsContainer') || 
                      document.querySelector('#chef-approvals') ||
                      document.querySelector('.pending-chefs-list');

    if (!container) return;

    container.innerHTML = '';

    if (pendingChefs.length === 0) {
        container.innerHTML = '<p class="no-data">No pending chef approvals</p>';
        return;
    }

    pendingChefs.forEach(function(chef) {
        const chefCard = document.createElement('div');
        chefCard.className = 'chef-approval-card';
        chefCard.innerHTML = `
            <div class="chef-info">
                <h4>${chef.name}</h4>
                <p><strong>Email:</strong> ${chef.email}</p>
                <p><strong>Phone:</strong> ${chef.phone}</p>
                <p><strong>Location:</strong> ${chef.location || 'Not specified'}</p>
                <p><strong>Status:</strong> <span class="badge badges-pending">${chef.status}</span></p>
                <p><strong>Registered:</strong> ${new Date(chef.registeredAt).toLocaleDateString()}</p>
            </div>
            <div class="action-buttons">
                <button class="btn btn-success" onclick="adminApproveChef('${chef.id}')">
                    ✓ Approve
                </button>
                <button class="btn btn-danger" onclick="adminRejectChef('${chef.id}')">
                    ✗ Reject
                </button>
            </div>
        `;
        container.appendChild(chefCard);
    });
}

/**
 * Admin: Approve chef
 */
function adminApproveChef(chefId) {
    if (!confirm('Approve this chef?')) return;

    const result = approveChef(chefId);
    if (result.success) {
        alert('Chef approved successfully');
        loadPendingChefApprovals();
        updateDashboardCards();
    } else {
        alert('Error: ' + result.message);
    }
}

/**
 * Admin: Reject chef
 */
function adminRejectChef(chefId) {
    const reason = prompt('Enter rejection reason:');
    if (!reason) return;

    const result = rejectChef(chefId, reason);
    if (result.success) {
        alert('Chef rejected successfully');
        loadPendingChefApprovals();
        updateDashboardCards();
    } else {
        alert('Error: ' + result.message);
    }
}

/**
 * Load all chefs list
 */
function loadChefList() {
    const chefs = getChefs();
    const container = document.getElementById('chefsListContainer') || 
                      document.querySelector('#chefs-table tbody') ||
                      document.querySelector('.chefs-list');

    if (!container) return;

    container.innerHTML = '';

    if (chefs.length === 0) {
        container.innerHTML = '<tr><td colspan="6"><p class="no-data">No chefs</p></td></tr>';
        return;
    }

    chefs.forEach(function(chef) {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${chef.name}</td>
            <td>${chef.email}</td>
            <td>${chef.phone}</td>
            <td>${chef.location || '-'}</td>
            <td><span class="badge badge-${chef.status.toLowerCase()}">${chef.status}</span></td>
            <td>
                <button class="btn btn-sm" onclick="viewChefDetails('${chef.id}')">View</button>
                <button class="btn btn-sm btn-danger" onclick="deleteChefAdmin('${chef.id}')">Delete</button>
            </td>
        `;
        container.appendChild(row);
    });
}

/**
 * View chef details modal
 */
function viewChefDetails(chefId) {
    const chef = getChefById(chefId);
    if (!chef) {
        alert('Chef not found');
        return;
    }

    const stats = getChefStats(chefId);
    
    alert(`
Chef: ${chef.name}
Email: ${chef.email}
Phone: ${chef.phone}
Location: ${chef.location}
Status: ${chef.status}
Total Orders: ${stats.totalOrders}
Total Revenue: ₹${stats.totalRevenue}
Joined: ${new Date(chef.registeredAt).toLocaleDateString()}
    `);
}

/**
 * Delete chef (admin)
 */
function deleteChefAdmin(chefId) {
    const chef = getChefById(chefId);
    if (!confirm(`Delete ${chef.name}? This cannot be undone.`)) return;

    const result = deleteChef(chefId);
    if (result.success) {
        alert('Chef deleted successfully');
        loadChefList();
        updateDashboardCards();
    } else {
        alert('Error: ' + result.message);
    }
}

// ==================== CUSTOMER MANAGEMENT ====================

/**
 * Load customers list
 */
function loadCustomerList() {
    const customers = getCustomers();
    const container = document.getElementById('customersListContainer') || 
                      document.querySelector('#customers-table tbody') ||
                      document.querySelector('.customers-list');

    if (!container) return;

    container.innerHTML = '';

    if (customers.length === 0) {
        container.innerHTML = '<tr><td colspan="6"><p class="no-data">No customers</p></td></tr>';
        return;
    }

    customers.forEach(function(customer) {
        const stats = getCustomerStats(customer.id);
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${customer.name}</td>
            <td>${customer.email}</td>
            <td>${customer.phone}</td>
            <td>${stats.totalOrders}</td>
            <td>₹${formatCurrency(stats.totalSpent)}</td>
            <td>
                <button class="btn btn-sm" onclick="viewCustomerDetails('${customer.id}')">View</button>
                <button class="btn btn-sm btn-danger" onclick="deleteCustomerAdmin('${customer.id}')">Delete</button>
            </td>
        `;
        container.appendChild(row);
    });
}

/**
 * View customer details
 */
function viewCustomerDetails(customerId) {
    const customer = getCustomerById(customerId);
    if (!customer) {
        alert('Customer not found');
        return;
    }

    const stats = getCustomerStats(customerId);
    const addressText = getDefaultCustomerAddress(customerId);
    
    alert(`
Customer: ${customer.name}
Email: ${customer.email}
Phone: ${customer.phone}
Address: ${addressText}
Total Orders: ${stats.totalOrders}
Total Spent: ₹${stats.totalSpent}
Active Subscriptions: ${stats.activeSubscriptions}
Joined: ${new Date(customer.registeredAt).toLocaleDateString()}
    `);
}

/**
 * Delete customer (admin)
 */
function deleteCustomerAdmin(customerId) {
    const customer = getCustomerById(customerId);
    if (!confirm(`Delete ${customer.name}? This cannot be undone.`)) return;

    const result = deleteCustomer(customerId);
    if (result.success) {
        alert('Customer deleted successfully');
        loadCustomerList();
        updateDashboardCards();
    } else {
        alert('Error: ' + result.message);
    }
}

// ==================== ORDER MANAGEMENT ====================

/**
 * Load recent orders
 */
function loadRecentOrders() {
    const orders = getOrders();
    const recentOrders = orders.slice(-10).reverse(); // Get last 10
    
    const container = document.getElementById('recentOrdersContainer') || 
                      document.querySelector('#orders-table tbody') ||
                      document.querySelector('.orders-list');

    if (!container) return;

    container.innerHTML = '';

    if (recentOrders.length === 0) {
        container.innerHTML = '<tr><td colspan="7"><p class="no-data">No orders</p></td></tr>';
        return;
    }

    recentOrders.forEach(function(order) {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${order.id}</td>
            <td>${order.customerName}</td>
            <td>${order.chefName}</td>
            <td>${order.foodItem}</td>
            <td>₹${formatCurrency(order.price)}</td>
            <td><span class="badge badge-${order.status.toLowerCase()}">${order.status}</span></td>
            <td>
                <button class="btn btn-sm" onclick="viewOrderDetails('${order.id}')">Details</button>
            </td>
        `;
        container.appendChild(row);
    });
}

/**
 * View order details
 */
function viewOrderDetails(orderId) {
    const order = getOrderById(orderId);
    if (!order) {
        alert('Order not found');
        return;
    }

    const defaultAddress = getDefaultCustomerAddress(order.customerId);

    alert(
'Order ID: ' + order.id + '\n' +
'Customer: ' + (order.customerName || '-') + '\n' +
'Delivery Address: ' + defaultAddress + '\n' +
'Payment Mode: ' + (order.paymentMode || 'N/A') + '\n' +
'HomeChef: ' + (order.chefName || '-') + '\n' +
'Food Item: ' + (order.foodItem || '-') + '\n' +
'Quantity: ' + (order.quantity || 0) + '\n' +
'Price: Rs. ' + formatCurrency(order.price) + '\n' +
'Status: ' + (order.status || '-') + '\n' +
'Customer Mobile: ' + (order.customerMobile || '-') + '\n' +
'Order Date: ' + (order.orderDate ? new Date(order.orderDate).toLocaleString() : '-')
    );
}

/**
 * Update order status
 */
function updateOrderStatusAdmin(orderId) {
    const order = getOrderById(orderId);
    const newStatus = prompt(`Current status: ${order.status}\nEnter new status:\n1. Pending\n2. Accepted\n3. Preparing\n4. Ready\n5. Delivered\n6. Cancelled`);
    
    if (!newStatus) return;

    const statusMap = {
        '1': 'Pending',
        '2': 'Accepted',
        '3': 'Preparing',
        '4': 'Ready',
        '5': 'Delivered',
        '6': 'Cancelled'
    };

    const finalStatus = statusMap[newStatus] || newStatus;

    const result = updateOrderStatus(orderId, finalStatus);
    if (result.success) {
        alert('Order status updated');
        loadRecentOrders();
        updateDashboardCards();
    } else {
        alert('Error: ' + result.message);
    }
}

// ==================== SUBSCRIPTION MANAGEMENT ====================

/**
 * Load subscriptions list
 */
function loadSubscriptionsList() {
    const subscriptions = getSubscriptions();
    const container = document.getElementById('subscriptionsListContainer') || 
                      document.querySelector('#subscriptions-table tbody') ||
                      document.querySelector('.subscriptions-list');

    if (!container) return;

    container.innerHTML = '';

    if (subscriptions.length === 0) {
        container.innerHTML = '<tr><td colspan="6"><p class="no-data">No subscriptions</p></td></tr>';
        return;
    }

    subscriptions.forEach(function(sub) {
        const customer = getCustomerById(sub.customerId);
        const chef = getChefById(sub.chefId);
        
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${customer ? customer.name : 'N/A'}</td>
            <td>${chef ? chef.name : 'N/A'}</td>
            <td>${sub.planName}</td>
            <td>₹${formatCurrency(sub.amount)}</td>
            <td><span class="badge badge-${sub.status.toLowerCase()}">${sub.status}</span></td>
            <td>
                <button class="btn btn-sm" onclick="cancelSubscriptionAdmin('${sub.id}')">Cancel</button>
            </td>
        `;
        container.appendChild(row);
    });
}

/**
 * Cancel subscription (admin)
 */
function cancelSubscriptionAdmin(subscriptionId) {
    if (!confirm('Cancel this subscription?')) return;

    const result = cancelSubscription(subscriptionId);
    if (result.success) {
        alert('Subscription cancelled');
        loadSubscriptionsList();
        updateDashboardCards();
    } else {
        alert('Error: ' + result.message);
    }
}

// ==================== SEARCH & FILTER FUNCTIONS ====================

/**
 * Search customers by name or email
 */
function searchCustomers(query) {
    if (!query) {
        loadCustomerList();
        return;
    }

    const results = getCollection('uthCustomers').filter(function(c) {
        const name = String(c.name || '').toLowerCase();
        const email = String(c.email || '').toLowerCase();
        const q = String(query).toLowerCase();
        return name.includes(q) || email.includes(q);
    });

    const container = document.querySelector('#customers-table tbody');
    if (!container) return;

    container.innerHTML = '';
    results.forEach(function(customer) {
        const stats = getCustomerStats(customer.id);
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${customer.name}</td>
            <td>${customer.email}</td>
            <td>${customer.phone}</td>
            <td>${stats.totalOrders}</td>
            <td>₹${formatCurrency(stats.totalSpent)}</td>
            <td>
                <button class="btn btn-sm" onclick="viewCustomerDetails('${customer.id}')">View</button>
            </td>
        `;
        container.appendChild(row);
    });
}

/**
 * Search chefs by name or location
 */
function searchChefs(query) {
    if (!query) {
        loadChefList();
        return;
    }

    const results = getCollection('uthChefs').filter(function(c) {
        const name = String(c.name || '').toLowerCase();
        const location = String(c.location || '').toLowerCase();
        const q = String(query).toLowerCase();
        return name.includes(q) || location.includes(q);
    });

    const container = document.querySelector('#chefs-table tbody');
    if (!container) return;

    container.innerHTML = '';
    results.forEach(function(chef) {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${chef.name}</td>
            <td>${chef.email}</td>
            <td>${chef.phone}</td>
            <td>${chef.location || '-'}</td>
            <td><span class="badge badge-${chef.status.toLowerCase()}">${chef.status}</span></td>
            <td>
                <button class="btn btn-sm" onclick="viewChefDetails('${chef.id}')">View</button>
            </td>
        `;
        container.appendChild(row);
    });
}

// ==================== DATA EXPORT/IMPORT ====================

/**
 * Export database to JSON file
 */
function exportDatabaseToFile() {
    const data = exportDatabase();
    const jsonString = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'tiffin_hub_backup_' + new Date().getTime() + '.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
}

/**
 * Import database from file
 */
function importDatabaseFromFile(file) {
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const data = JSON.parse(e.target.result);
            const result = importDatabase(data);
            
            if (result.success) {
                alert('Database imported successfully');
                location.reload();
            } else {
                alert('Import failed: ' + result.message);
            }
        } catch (error) {
            alert('Invalid file format: ' + error.message);
        }
    };
    reader.readAsText(file);
}

/**
 * Generate admin report
 */
function generateAdminReport() {
    const stats = getDashboardStats();
    const timestamp = new Date().toLocaleString();
    
    const report = `
URBAN TIFFIN HUB - ADMIN REPORT
Generated: ${timestamp}

=== CUSTOMER STATISTICS ===
Total Customers: ${stats.totalCustomers}
Active Customers: ${stats.activeCustomers}

=== CHEF STATISTICS ===
Total Chefs: ${stats.totalChefs}
Approved Chefs: ${stats.approvedChefs}
Pending Approvals: ${stats.pendingChefs}

=== ORDER STATISTICS ===
Total Orders: ${stats.totalOrders}
Pending Orders: ${stats.pendingOrders}
Delivered Orders: ${stats.deliveredOrders}
Total Revenue: ₹${stats.totalRevenue}
Average Order Value: ₹${stats.averageOrderValue}

=== SUBSCRIPTION STATISTICS ===
Total Subscriptions: ${stats.totalSubscriptions}
Active Subscriptions: ${stats.activeSubscriptions}
Subscription Revenue: ₹${stats.subscriptionRevenue}

Generated at: ${timestamp}
    `;

    const blob = new Blob([report], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'admin_report_' + new Date().getTime() + '.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
}

// ==================== INITIALIZE ON PAGE LOAD ====================
document.addEventListener('DOMContentLoaded', function() {
    if (typeof initializeAdminDashboard === 'function') {
        initializeAdminDashboard();
    }
});
