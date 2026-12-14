/**
 * ==================== URBAN TIFFIN HUB - COMPLETE DATABASE SYSTEM ====================
 * 
 * A comprehensive LocalStorage-based database for managing:
 * - Users/Customers
 * - HomeChefs
 * - Orders
 * - Subscriptions
 * - Admin Users
 * - Meal Plans & Catalogs
 * - Ratings & Reviews
 * 
 * All data persists in browser localStorage and is retained across sessions.
 * ==================== STORAGE COLLECTIONS ====================
 * - uthCustomers: Array of customer objects
 * - uthChefs: Array of chef objects
 * - uthOrders: Array of order objects
 * - uthSubscriptions: Array of subscription objects
 * - uthAdmins: Array of admin users
 * - uthChefRatings: Array of ratings/reviews
 * - uthChefMealPlans: Object of meal plans by chefId
 * - uthChefMealDrafts: Object of draft meal plans
 * - uthChefCatalog: Object of chef catalog entries
 */

// ==================== FIREBASE-BACKED STORAGE BRIDGE ====================
(function initializeRemoteStorageBridge() {
    if (typeof window === 'undefined' || !window.localStorage || window.__uthRemoteStorageBridgeReady) {
        return;
    }

    window.__uthRemoteStorageBridgeReady = true;

    const API_BASE = window.UTH_API_BASE || 'http://localhost:5000/api';
    const FIREBASE_DB_URL = window.UTH_FIREBASE_DB_URL || 'https://urben-tiffen-hub-default-rtdb.firebaseio.com';
    const storageCache = new Map();

    const commonKeys = [
        'uthCustomers', 'uthChefs', 'uthOrders', 'uthSubscriptions', 'uthAdmins',
        'uthChefRatings', 'uthComplaints', 'uthChefMealPlans', 'uthChefMealDrafts',
        'uthChefCatalog', 'authToken', 'currentUser', 'currentAdmin', 'currentChef',
        'currentCustomerId', 'currentCustomerName', 'currentCustomerEmail'
    ];

    function getCookieValue(name) {
        const cookie = document.cookie
            .split(';')
            .map((part) => part.trim())
            .find((part) => part.startsWith(`${name}=`));
        return cookie ? decodeURIComponent(cookie.split('=')[1]) : '';
    }

    function ensureClientId() {
        const existing = getCookieValue('uthClientId');
        if (existing) return existing;

        const generated = `uth-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
        document.cookie = `uthClientId=${encodeURIComponent(generated)}; path=/; max-age=31536000; SameSite=Lax`;
        return generated;
    }

    function getAuthToken() {
        try {
            if (storageCache.has('authToken')) {
                return storageCache.get('authToken');
            }
            return (window.sessionStorage && window.sessionStorage.getItem('uthAuthToken')) || '';
        } catch (error) {
            return '';
        }
    }

    function firebaseScopePath(scope) {
        return `${FIREBASE_DB_URL}/client_storage/${encodeURIComponent(scope)}.json`;
    }

    function firebaseKeyPath(scope, key) {
        return `${FIREBASE_DB_URL}/client_storage/${encodeURIComponent(scope)}/${encodeURIComponent(key)}.json`;
    }

    function firebaseFallbackRequest(method, path, body) {
        try {
            const clientScope = `client:${ensureClientId()}`;
            if (method === 'POST' && path === '/storage/bulk-get' && body && Array.isArray(body.keys)) {
                const xhr = new XMLHttpRequest();
                xhr.open('GET', firebaseScopePath(clientScope), false);
                xhr.send(null);

                const values = {};
                body.keys.forEach(function (key) { values[String(key)] = null; });

                if (xhr.status >= 200 && xhr.status < 300 && xhr.responseText && xhr.responseText !== 'null') {
                    const payload = JSON.parse(xhr.responseText);
                    Object.keys(values).forEach(function (key) {
                        if (payload[key] && typeof payload[key].value === 'string') {
                            values[key] = payload[key].value;
                        }
                    });
                }

                return { success: true, values: values };
            }

            if (!path.startsWith('/storage/')) {
                return null;
            }

            const key = decodeURIComponent(path.replace('/storage/', ''));
            const xhr = new XMLHttpRequest();

            if (method === 'GET') {
                xhr.open('GET', firebaseKeyPath(clientScope, key), false);
                xhr.send(null);
                if (xhr.status >= 200 && xhr.status < 300) {
                    if (!xhr.responseText || xhr.responseText === 'null') {
                        return { success: true, value: null };
                    }
                    const payload = JSON.parse(xhr.responseText);
                    return { success: true, value: (payload && typeof payload.value === 'string') ? payload.value : null };
                }
            }

            if (method === 'PUT') {
                xhr.open('PUT', firebaseKeyPath(clientScope, key), false);
                xhr.setRequestHeader('Content-Type', 'application/json');
                xhr.send(JSON.stringify({
                    value: body && typeof body.value === 'string' ? body.value : '',
                    updatedAt: new Date().toISOString()
                }));
                if (xhr.status >= 200 && xhr.status < 300) {
                    return { success: true };
                }
            }

            if (method === 'DELETE') {
                xhr.open('DELETE', firebaseKeyPath(clientScope, key), false);
                xhr.send(null);
                if (xhr.status >= 200 && xhr.status < 300) {
                    return { success: true };
                }
            }
        } catch (error) {
            console.warn('Firebase fallback storage request failed:', error.message);
        }

        return null;
    }

    function remoteRequest(method, path, body) {
        try {
            const xhr = new XMLHttpRequest();
            xhr.open(method, `${API_BASE}${path}`, false);
            xhr.setRequestHeader('Content-Type', 'application/json');
            xhr.setRequestHeader('X-Client-Id', ensureClientId());

            const token = getAuthToken();
            if (token) {
                xhr.setRequestHeader('Authorization', `Bearer ${token}`);
            }

            xhr.send(body ? JSON.stringify(body) : null);

            if (xhr.status >= 200 && xhr.status < 300) {
                return xhr.responseText ? JSON.parse(xhr.responseText) : null;
            }
        } catch (error) {
            console.warn('Remote storage request failed:', error.message);
        }

        return firebaseFallbackRequest(method, path, body);
    }

    const primed = remoteRequest('POST', '/storage/bulk-get', { keys: commonKeys });
    if (primed && primed.success && primed.values) {
        Object.keys(primed.values).forEach(function (key) {
            if (typeof primed.values[key] === 'string') {
                storageCache.set(key, primed.values[key]);
            }
        });
    }

    // Write a lightweight heartbeat so Firebase visibility is easy to verify.
    remoteRequest('PUT', '/storage/__bridge_last_seen', {
        value: JSON.stringify({
            at: new Date().toISOString(),
            page: window.location.pathname || '/'
        })
    });

    const localStorageProto = Object.getPrototypeOf(window.localStorage);
    if (!localStorageProto || localStorageProto.__uthRemoteStoragePatched) {
        return;
    }

    const originalGetItem = localStorageProto.getItem;
    const originalSetItem = localStorageProto.setItem;
    const originalRemoveItem = localStorageProto.removeItem;
    const originalClear = localStorageProto.clear;
    const originalKey = localStorageProto.key;

    Object.defineProperty(localStorageProto, '__uthRemoteStoragePatched', {
        value: true,
        enumerable: false,
        configurable: false,
        writable: false
    });

    localStorageProto.getItem = function (key) {
        if (this !== window.localStorage) {
            return originalGetItem.call(this, key);
        }

        const normalizedKey = String(key);
        if (storageCache.has(normalizedKey)) {
            return storageCache.get(normalizedKey);
        }

        const response = remoteRequest('GET', `/storage/${encodeURIComponent(normalizedKey)}`);
        if (response && response.success && typeof response.value === 'string') {
            storageCache.set(normalizedKey, response.value);
            return response.value;
        }

        return null;
    };

    localStorageProto.setItem = function (key, value) {
        if (this !== window.localStorage) {
            return originalSetItem.call(this, key, value);
        }

        const normalizedKey = String(key);
        const normalizedValue = String(value);
        storageCache.set(normalizedKey, normalizedValue);
        remoteRequest('PUT', `/storage/${encodeURIComponent(normalizedKey)}`, { value: normalizedValue });
    };

    localStorageProto.removeItem = function (key) {
        if (this !== window.localStorage) {
            return originalRemoveItem.call(this, key);
        }

        const normalizedKey = String(key);
        storageCache.delete(normalizedKey);
        remoteRequest('DELETE', `/storage/${encodeURIComponent(normalizedKey)}`);
    };

    localStorageProto.clear = function () {
        if (this !== window.localStorage) {
            return originalClear.call(this);
        }

        Array.from(storageCache.keys()).forEach(function (key) {
            remoteRequest('DELETE', `/storage/${encodeURIComponent(key)}`);
        });
        storageCache.clear();
    };

    localStorageProto.key = function (index) {
        if (this !== window.localStorage) {
            return originalKey.call(this, index);
        }

        const keys = Array.from(storageCache.keys());
        return keys[index] || null;
    };
})();

// ==================== DATABASE INITIALIZATION ====================
function initializeDatabase() {
    const defaultCollections = {
        'uthCustomers': [],
        'uthChefs': [],
        'uthOrders': [],
        'uthSubscriptions': [],
        'uthAdmins': [],
        'uthChefRatings': [],
        'uthComplaints': [],
        'uthChefMealPlans': {},
        'uthChefMealDrafts': {},
        'uthChefCatalog': {}
    };

    Object.keys(defaultCollections).forEach(function(key) {
        if (!localStorage.getItem(key)) {
            localStorage.setItem(key, JSON.stringify(defaultCollections[key]));
        }
    });

    // Initialize default admin if none exists
    const admins = JSON.parse(localStorage.getItem('uthAdmins')) || [];
    if (admins.length === 0) {
        const defaultAdmin = {
            id: 'ADMIN' + Date.now(),
            name: 'System Administrator',
            email: 'admin@urbantiffinhub.com',
            password: btoa('admin123'), // Default password: admin123
            phone: '+91-0000000000',
            role: 'admin',
            createdAt: new Date().toISOString(),
            status: 'active'
        };
        admins.push(defaultAdmin);
        localStorage.setItem('uthAdmins', JSON.stringify(admins));
    }
}

// ==================== CORE UTILITY FUNCTIONS ====================
/**
 * Generic data operations for any collection
 */

/**
 * Generate unique ID with prefix
 */
function generateId(prefix) {
    prefix = prefix || 'ID';
    return prefix + String(Date.now()).slice(-6) + Math.random().toString(36).substr(2, 9);
}

/**
 * Save any collection to localStorage
 */
function saveCollection(collectionName, data) {
    try {
        localStorage.setItem(collectionName, JSON.stringify(data));
        return { success: true };
    } catch (error) {
        console.error('Storage error:', error);
        return { success: false, message: 'Storage error: ' + error.message };
    }
}

/**
 * Get any collection from localStorage
 */
function getCollection(collectionName) {
    try {
        const data = localStorage.getItem(collectionName);
        const isObject = collectionName.includes('Plan') || collectionName.includes('Catalog') || 
                        collectionName.includes('Draft');
        return data ? JSON.parse(data) : (isObject ? {} : []);
    } catch (error) {
        console.error('Storage retrieval error:', error);
        const isObject = collectionName.includes('Plan') || collectionName.includes('Catalog') || 
                        collectionName.includes('Draft');
        return isObject ? {} : [];
    }
}

/**
 * Add item to array collection
 */
function addToCollection(collectionName, item) {
    const data = getCollection(collectionName);
    if (!Array.isArray(data)) {
        return { success: false, message: 'Collection is not an array' };
    }
    data.push(item);
    return saveCollection(collectionName, data);
}

/**
 * Update item in collection by ID
 */
function updateInCollection(collectionName, id, updatedFields) {
    const data = getCollection(collectionName);
    if (!Array.isArray(data)) {
        return { success: false, message: 'Collection is not an array' };
    }

    const index = data.findIndex(function(i) { 
        return String(i.id) === String(id); 
    });
    if (index === -1) {
        return { success: false, message: 'Item not found' };
    }

    data[index] = Object.assign(data[index], updatedFields);
    return saveCollection(collectionName, data);
}

/**
 * Delete item from collection by ID
 */
function deleteFromCollection(collectionName, id) {
    const data = getCollection(collectionName);
    if (!Array.isArray(data)) {
        return { success: false, message: 'Collection is not an array' };
    }

    const index = data.findIndex(function(i) { 
        return String(i.id) === String(id); 
    });
    if (index === -1) {
        return { success: false, message: 'Item not found' };
    }

    data.splice(index, 1);
    return saveCollection(collectionName, data);
}

/**
 * Find item in collection by ID
 */
function findInCollection(collectionName, id) {
    const data = getCollection(collectionName);
    if (!Array.isArray(data)) return null;
    return data.find(function(i) { 
        return String(i.id) === String(id); 
    }) || null;
}

/**
 * Search collection by property
 */
function searchInCollection(collectionName, searchField, searchValue) {
    const data = getCollection(collectionName);
    if (!Array.isArray(data)) return [];
    
    return data.filter(function(item) {
        const field = String(item[searchField] || '').toLowerCase();
        const value = String(searchValue || '').toLowerCase();
        return field.includes(value);
    });
}

/**
 * Filter collection by condition
 */
function filterCollection(collectionName, condition) {
    const data = getCollection(collectionName);
    if (!Array.isArray(data)) return [];
    return data.filter(condition);
}

/**
 * Count items in collection
 */
function countInCollection(collectionName, condition) {
    const data = getCollection(collectionName);
    if (!Array.isArray(data)) return 0;
    return condition ? data.filter(condition).length : data.length;
}

/**
 * Get statistics about a collection
 */
function getCollectionStats(collectionName) {
    const data = getCollection(collectionName);
    return {
        count: Array.isArray(data) ? data.length : Object.keys(data).length,
        isEmpty: Array.isArray(data) ? data.length === 0 : Object.keys(data).length === 0,
        lastUpdated: new Date().toISOString()
    };
}

// ==================== GENERIC USER/ENTITY CRUD WRAPPERS ====================

/**
 * Generic function to add a user/entity to any collection
 * @param {string} entityType - Type of entity ('customer', 'chef', 'admin', etc.)
 * @param {object} entityData - User/entity object with id field
 */
function addUser(entityType, entityData) {
    const collectionMap = {
        'customer': 'uthCustomers',
        'chef': 'uthChefs',
        'admin': 'uthAdmins'
    };
    const collectionName = collectionMap[entityType] || ('uth' + entityType);
    return addToCollection(collectionName, entityData);
}

/**
 * Generic function to get all users/entities of a specific type
 * @param {string} entityType - Type of entity ('customer', 'chef', 'admin', etc.)
 */
function getUsers(entityType) {
    const collectionMap = {
        'customer': 'uthCustomers',
        'chef': 'uthChefs',
        'admin': 'uthAdmins'
    };
    const collectionName = collectionMap[entityType] || ('uth' + entityType);
    return getCollection(collectionName);
}

/**
 * Generic function to get a specific user/entity by ID
 * @param {string} entityType - Type of entity ('customer', 'chef', 'admin', etc.)
 * @param {string|number} entityId - User/entity ID
 */
function getUserById(entityType, entityId) {
    const collectionMap = {
        'customer': 'uthCustomers',
        'chef': 'uthChefs',
        'admin': 'uthAdmins'
    };
    const collectionName = collectionMap[entityType] || ('uth' + entityType);
    return findInCollection(collectionName, entityId);
}

/**
 * Generic function to update a user/entity
 * @param {string} entityType - Type of entity ('customer', 'chef', 'admin', etc.)
 * @param {string|number} entityId - User/entity ID
 * @param {object} updateData - Fields to update
 */
function updateUser(entityType, entityId, updateData) {
    const collectionMap = {
        'customer': 'uthCustomers',
        'chef': 'uthChefs',
        'admin': 'uthAdmins'
    };
    const collectionName = collectionMap[entityType] || ('uth' + entityType);
    updateData.updatedAt = new Date().toISOString();
    return updateInCollection(collectionName, entityId, updateData);
}

/**
 * Generic function to delete a user/entity
 * @param {string} entityType - Type of entity ('customer', 'chef', 'admin', etc.)
 * @param {string|number} entityId - User/entity ID
 */
function deleteUser(entityType, entityId) {
    const collectionMap = {
        'customer': 'uthCustomers',
        'chef': 'uthChefs',
        'admin': 'uthAdmins'
    };
    const collectionName = collectionMap[entityType] || ('uth' + entityType);
    return deleteFromCollection(collectionName, entityId);
}

/**
 * Generic function to filter users/entities
 * @param {string} entityType - Type of entity ('customer', 'chef', 'admin', etc.)
 * @param {function} condition - Filter condition function
 */
function filterUsers(entityType, condition) {
    const collectionMap = {
        'customer': 'uthCustomers',
        'chef': 'uthChefs',
        'admin': 'uthAdmins'
    };
    const collectionName = collectionMap[entityType] || ('uth' + entityType);
    return filterCollection(collectionName, condition);
}

/**
 * Generic function to search for a user/entity by a field
 * @param {string} entityType - Type of entity ('customer', 'chef', 'admin', etc.)
 * @param {string} fieldName - Field to search in
 * @param {string} value - Value to find
 */
function searchUser(entityType, fieldName, value) {
    const collectionMap = {
        'customer': 'uthCustomers',
        'chef': 'uthChefs',
        'admin': 'uthAdmins'
    };
    const collectionName = collectionMap[entityType] || ('uth' + entityType);
    return searchInCollection(collectionName, fieldName, value);
}

// ==================== VALIDATION UTILITIES ====================
function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(String(email || ''));
}

function isValidPassword(password) {
    return password && String(password).length >= 6;
}

function isValidPhone(phone) {
    return phone && String(phone).length >= 10;
}

function isValidName(name) {
    return name && String(name).trim().length >= 2;
}

function isValidPrice(price) {
    const p = Number(price);
    return !isNaN(p) && p > 0;
}

// ==================== ENCODING/DECODING ====================
function encodePassword(password) {
    try {
        return btoa(String(password || ''));
    } catch (e) {
        return String(password || '');
    }
}

function decodePassword(encodedPassword) {
    try {
        return atob(String(encodedPassword || ''));
    } catch (e) {
        return String(encodedPassword || ''); // Support legacy passwords
    }
}

// ==================== CUSTOMER FUNCTIONS ====================

/**
 * Register a new customer
 */
function registerCustomer(name, email, phone, password, address) {
    // Validation
    if (!isValidName(name)) {
        return { success: false, message: 'Name must be at least 2 characters' };
    }
    if (!isValidEmail(email)) {
        return { success: false, message: 'Invalid email format' };
    }
    if (!isValidPhone(phone)) {
        return { success: false, message: 'Phone must be at least 10 digits' };
    }
    if (!isValidPassword(password)) {
        return { success: false, message: 'Password must be at least 6 characters' };
    }

    const normalizedAddress = {
        house: String(address && address.house ? address.house : '').trim(),
        area: String(address && address.area ? address.area : '').trim(),
        district: String(address && address.district ? address.district : '').trim(),
        state: String(address && address.state ? address.state : '').trim(),
        pincode: String(address && address.pincode ? address.pincode : '').trim()
    };

    const customers = getCollection('uthCustomers');
    
    // Check duplicate email
    if (customers.some(function(c) { return c.email === String(email).toLowerCase().trim(); })) {
        return { success: false, message: 'Email already registered' };
    }

    const newCustomer = {
        id: generateId('CUST'),
        name: String(name).trim(),
        email: String(email).toLowerCase().trim(),
        phone: String(phone).trim(),
        password: encodePassword(password),
        registeredAt: new Date().toISOString(),
        joined: new Date().toISOString().split('T')[0],
        totalOrders: 0,
        totalSpent: 0,
        status: 'active',
        role: 'customer'
    };

    if (normalizedAddress.house || normalizedAddress.area || normalizedAddress.district || normalizedAddress.state || normalizedAddress.pincode) {
        newCustomer.address = normalizedAddress;
    }

    const result = addToCollection('uthCustomers', newCustomer);
    if (result.success) {
        return { success: true, customerId: newCustomer.id, message: 'Registration successful' };
    }
    return result;
}

/**
 * Get all customers
 */
function getCustomers() {
    return getCollection('uthCustomers');
}

/**
 * Get customer by ID
 */
function getCustomerById(customerId) {
    return findInCollection('uthCustomers', customerId);
}

/**
 * Get customer by email
 */
function getCustomerByEmail(email) {
    const customers = getCollection('uthCustomers');
    return customers.find(function(c) { 
        return c.email === String(email).toLowerCase().trim(); 
    }) || null;
}

/**
 * Update customer info
 */
function updateCustomer(customerId, updateData) {
    const customer = getCustomerById(customerId);
    if (!customer) {
        return { success: false, message: 'Customer not found' };
    }

    // Don't allow email change to existing email
    if (updateData.email && updateData.email !== customer.email) {
        if (getCustomerByEmail(updateData.email)) {
            return { success: false, message: 'Email already in use' };
        }
        updateData.email = String(updateData.email).toLowerCase().trim();
    }

    if (updateData.phone && !isValidPhone(updateData.phone)) {
        return { success: false, message: 'Invalid phone number' };
    }

    updateData.updatedAt = new Date().toISOString();
    return updateInCollection('uthCustomers', customerId, updateData);
}

/**
 * Delete customer
 */
function deleteCustomer(customerId) {
    return deleteFromCollection('uthCustomers', customerId);
}

/**
 * Get customer statistics
 */
function getCustomerStats(customerId) {
    const customer = getCustomerById(customerId);
    if (!customer) return null;

    const orders = filterCollection('uthOrders', function(o) {
        return String(o.customerId) === String(customerId);
    });
    
    const subscriptions = filterCollection('uthSubscriptions', function(s) {
        return String(s.customerId) === String(customerId);
    });

    return {
        customerId: customerId,
        customerName: customer.name,
        totalOrders: orders.length,
        totalSpent: orders.reduce(function(sum, o) { return sum + (o.price || 0); }, 0),
        activeSubscriptions: subscriptions.filter(function(s) {
            return !s.status || s.status.toLowerCase() === 'active';
        }).length,
        joinedDate: customer.registeredAt
    };
}

// ==================== CHEF FUNCTIONS ====================

/**
 * Register a new chef
 */
function registerChef(name, email, phone, location, password) {
    // Validation
    if (!isValidName(name)) {
        return { success: false, message: 'Name must be at least 2 characters' };
    }
    if (!isValidEmail(email)) {
        return { success: false, message: 'Invalid email format' };
    }
    if (!isValidPhone(phone)) {
        return { success: false, message: 'Phone must be at least 10 digits' };
    }
    if (!isValidPassword(password)) {
        return { success: false, message: 'Password must be at least 6 characters' };
    }

    const chefs = getCollection('uthChefs');
    
    // Check duplicate email
    if (chefs.some(function(c) { return c.email === String(email).toLowerCase().trim(); })) {
        return { success: false, message: 'Email already registered' };
    }

    const newChef = {
        id: generateId('CHEF'),
        name: String(name).trim(),
        email: String(email).toLowerCase().trim(),
        phone: String(phone).trim(),
        location: String(location).trim(),
        password: encodePassword(password),
        registeredAt: new Date().toISOString(),
        status: 'Pending', // Changed from 'Available' to 'Pending' for approval workflow
        activeOrders: 0,
        role: 'chef',
        image: '',
        approvedAt: null
    };

    const result = addToCollection('uthChefs', newChef);
    if (result.success) {
        return { success: true, chefId: newChef.id, message: 'Registration successful. Awaiting admin approval.' };
    }
    return result;
}

/**
 * Get all chefs
 */
function getChefs() {
    return getCollection('uthChefs');
}

/**
 * Get chef by ID
 */
function getChefById(chefId) {
    return findInCollection('uthChefs', chefId);
}

/**
 * Get chef by email
 */
function getChefByEmail(email) {
    const chefs = getCollection('uthChefs');
    return chefs.find(function(c) { 
        return c.email === String(email).toLowerCase().trim(); 
    }) || null;
}

/**
 * Update chef status
 */
function updateChefStatus(chefId, status) {
    const validStatuses = ['Pending', 'Approved', 'Rejected', 'Suspended'];
    if (!validStatuses.includes(status)) {
        return { success: false, message: 'Invalid status. Must be: ' + validStatuses.join(', ') };
    }

    const updateData = { status: status };
    if (status === 'Approved') {
        updateData.approvedAt = new Date().toISOString();
    }

    return updateInCollection('uthChefs', chefId, updateData);
}

/**
 * Update chef image
 */
function updateChefImage(chefId, image) {
    return updateInCollection('uthChefs', chefId, { image: String(image || '') });
}

/**
 * Update chef info
 */
function updateChef(chefId, updateData) {
    const chef = getChefById(chefId);
    if (!chef) {
        return { success: false, message: 'Chef not found' };
    }

    if (updateData.email && updateData.email !== chef.email) {
        if (getChefByEmail(updateData.email)) {
            return { success: false, message: 'Email already in use' };
        }
        updateData.email = String(updateData.email).toLowerCase().trim();
    }

    if (updateData.phone && !isValidPhone(updateData.phone)) {
        return { success: false, message: 'Invalid phone number' };
    }

    updateData.updatedAt = new Date().toISOString();
    return updateInCollection('uthChefs', chefId, updateData);
}

/**
 * Delete chef
 */
function deleteChef(chefId) {
    return deleteFromCollection('uthChefs', chefId);
}

/**
 * Get chef statistics
 */
function getChefStats(chefId) {
    const chef = getChefById(chefId);
    if (!chef) return null;

    const orders = filterCollection('uthOrders', function(o) {
        return String(o.chefId) === String(chefId);
    });

    const recipes = filterCollection('uthChefMealPlans', function(plan) {
        return String(plan.chefId) === String(chefId);
    });

    return {
        chefId: chefId,
        chefName: chef.name,
        totalOrders: orders.length,
        totalRevenue: orders.reduce(function(sum, o) { return sum + (o.price || 0); }, 0),
        mealPlans: recipes.length,
        status: chef.status,
        joinedDate: chef.registeredAt
    };
}

// ==================== ORDER FUNCTIONS ====================

/**
 * Place a new order
 */
function placeOrder(customerId, customerName, foodItem, quantity, price, chefId) {
    // Validation
    if (!customerId || !customerName || !foodItem || !quantity || !price) {
        return { success: false, message: 'Missing required order information' };
    }

    if (!isValidPrice(price)) {
        return { success: false, message: 'Invalid price' };
    }

    if (Number(quantity) < 1) {
        return { success: false, message: 'Quantity must be at least 1' };
    }

    const orders = getCollection('uthOrders');
    
    const newOrder = {
        id: 'ORD' + String(Date.now()).slice(-6),
        customerId: customerId,
        customerName: String(customerName).trim(),
        foodItem: String(foodItem).trim(),
        quantity: Number(quantity),
        price: Number(price) * Number(quantity),
        chefId: chefId || null,
        chefName: (chefId && getChefById(chefId)) ? getChefById(chefId).name : 'Not Assigned',
        status: 'Pending',
        orderDate: new Date().toISOString(),
        createdAt: Date.now(),
        deliveryDate: null
    };

    const result = addToCollection('uthOrders', newOrder);
    if (result.success) {
        // Update customer's total orders and spent
        const customer = getCustomerById(customerId);
        if (customer) {
            const totalOrders = countInCollection('uthOrders', function(o) {
                return String(o.customerId) === String(customerId);
            });
            updateCustomer(customerId, { totalOrders: totalOrders });
        }
        return { success: true, orderId: newOrder.id, message: 'Order placed successfully' };
    }
    return result;
}

/**
 * Get all orders
 */
function getOrders() {
    return getCollection('uthOrders');
}

/**
 * Get order by ID
 */
function getOrderById(orderId) {
    return findInCollection('uthOrders', orderId);
}

/**
 * Get orders by customer
 */
function getOrdersByCustomerId(customerId) {
    return filterCollection('uthOrders', function(o) {
        return String(o.customerId) === String(customerId);
    });
}

/**
 * Get orders by chef
 */
function getOrdersByChefId(chefId) {
    return filterCollection('uthOrders', function(o) {
        return String(o.chefId) === String(chefId);
    });
}

/**
 * Update order status
 */
function updateOrderStatus(orderId, newStatus, assignChef) {
    const validStatuses = ['Pending', 'Accepted', 'Preparing', 'Ready', 'Delivered', 'Cancelled'];
    if (!validStatuses.includes(newStatus)) {
        return { success: false, message: 'Invalid status. Must be: ' + validStatuses.join(', ') };
    }

    const updateData = { status: newStatus };
    
    if (newStatus === 'Delivered') {
        updateData.deliveryDate = new Date().toISOString();
    }

    if (assignChef) {
        const chef = getChefById(assignChef);
        if (!chef) {
            return { success: false, message: 'Chef not found' };
        }
        updateData.chefId = assignChef;
        updateData.chefName = chef.name;
    }

    return updateInCollection('uthOrders', orderId, updateData);
}

/**
 * Delete order
 */
function deleteOrder(orderId) {
    return deleteFromCollection('uthOrders', orderId);
}

/**
 * Get order statistics
 */
function getOrderStats() {
    const orders = getCollection('uthOrders');
    
    return {
        totalOrders: orders.length,
        pendingOrders: countInCollection('uthOrders', function(o) { return o.status === 'Pending'; }),
        acceptedOrders: countInCollection('uthOrders', function(o) { return o.status === 'Accepted'; }),
        preparingOrders: countInCollection('uthOrders', function(o) { return o.status === 'Preparing'; }),
        deliveredOrders: countInCollection('uthOrders', function(o) { return o.status === 'Delivered'; }),
        cancelledOrders: countInCollection('uthOrders', function(o) { return o.status === 'Cancelled'; }),
        totalRevenue: orders.reduce(function(sum, o) { return sum + (o.price || 0); }, 0)
    };
}

// ==================== SUBSCRIPTION FUNCTIONS ====================

/**
 * Create a monthly subscription
 */
function createMonthlySubscription(customerId, chefId, planName, amount) {
    const subscriptions = getCollection('uthSubscriptions');
    
    // Prevent duplicate pending/active subscription for the same customer-chef pair.
    const hasExistingOpenSubscription = subscriptions.some(function(s) {
        const status = String(s.status || '').toLowerCase();
        const isOpen = status === 'active' || status === 'pending_approval';
        return String(s.customerId) === String(customerId) && 
               String(s.chefId) === String(chefId) &&
               isOpen;
    });

    if (hasExistingOpenSubscription) {
        return { success: false, message: 'You already have a pending or active subscription for this HomeChef.' };
    }

    const customer = getCustomerById(customerId);
    if (!customer) {
        return { success: false, message: 'Customer not found' };
    }

    const chef = getChefById(chefId);
    if (!chef) {
        return { success: false, message: 'Chef not found' };
    }

    if (!isValidPrice(amount)) {
        return { success: false, message: 'Invalid subscription amount' };
    }

    const record = {
        id: generateId('SUB'),
        customerId: customerId,
        chefId: chefId,
        planName: String(planName).trim(),
        amount: Number(amount),
        billingCycle: 'monthly',
        status: 'pending_approval',
        subscribedAt: new Date().toISOString(),
        expiresAt: null,
        paymentStatus: 'Paid',
        approvedAt: null,
        orderId: null
    };
    
    const result = addToCollection('uthSubscriptions', record);
    if (result.success) {
        return { success: true, subscription: record, message: 'Subscription created successfully' };
    }
    return result;
}

/**
 * Get all subscriptions
 */
function getSubscriptions() {
    return getCollection('uthSubscriptions');
}

/**
 * Get subscription by ID
 */
function getSubscriptionById(subscriptionId) {
    return findInCollection('uthSubscriptions', subscriptionId);
}

/**
 * Get subscriptions by customer
 */
function getSubscriptionsByCustomerId(customerId) {
    return filterCollection('uthSubscriptions', function(s) {
        return String(s.customerId) === String(customerId);
    });
}

/**
 * Get subscriptions by chef
 */
function getSubscriptionsByChefId(chefId) {
    return filterCollection('uthSubscriptions', function(s) {
        return String(s.chefId) === String(chefId);
    });
}

/**
 * Update subscription
 */
function updateSubscription(subscriptionId, updateData) {
    updateData.updatedAt = new Date().toISOString();
    return updateInCollection('uthSubscriptions', subscriptionId, updateData);
}

/**
 * Cancel subscription
 */
function cancelSubscription(subscriptionId) {
    return updateInCollection('uthSubscriptions', subscriptionId, { 
        status: 'inactive',
        cancelledAt: new Date().toISOString()
    });
}

/**
 * Delete subscription
 */
function deleteSubscription(subscriptionId) {
    return deleteFromCollection('uthSubscriptions', subscriptionId);
}

// ==================== ADMIN FUNCTIONS ====================

/**
 * Register admin user
 */
function registerAdmin(name, email, phone, password) {
    if (!isValidName(name)) {
        return { success: false, message: 'Name must be at least 2 characters' };
    }
    if (!isValidEmail(email)) {
        return { success: false, message: 'Invalid email' };
    }
    if (!isValidPassword(password)) {
        return { success: false, message: 'Password must be at least 6 characters' };
    }

    const admins = getCollection('uthAdmins');
    if (admins.some(function(a) { return a.email === String(email).toLowerCase().trim(); })) {
        return { success: false, message: 'Admin email already exists' };
    }

    const newAdmin = {
        id: generateId('ADMIN'),
        name: String(name).trim(),
        email: String(email).toLowerCase().trim(),
        phone: String(phone).trim(),
        password: encodePassword(password),
        role: 'admin',
        createdAt: new Date().toISOString(),
        status: 'active'
    };

    return addToCollection('uthAdmins', newAdmin);
}

/**
 * Get all admins
 */
function getAdmins() {
    return getCollection('uthAdmins');
}

/**
 * Get admin by ID
 */
function getAdminById(adminId) {
    return findInCollection('uthAdmins', adminId);
}

/**
 * Update admin info
 */
function updateAdmin(adminId, updateData) {
    const admin = getAdminById(adminId);
    if (!admin) {
        return { success: false, message: 'Admin not found' };
    }

    if (updateData.email && updateData.email !== admin.email) {
        const admins = getCollection('uthAdmins');
        if (admins.some(function(a) { return a.email === String(updateData.email).toLowerCase().trim(); })) {
            return { success: false, message: 'Email already in use' };
        }
        updateData.email = String(updateData.email).toLowerCase().trim();
    }

    if (updateData.phone && !isValidPhone(updateData.phone)) {
        return { success: false, message: 'Invalid phone number' };
    }

    updateData.updatedAt = new Date().toISOString();
    return updateInCollection('uthAdmins', adminId, updateData);
}

/**
 * Delete admin
 */
function deleteAdmin(adminId) {
    const admin = getAdminById(adminId);
    if (!admin) {
        return { success: false, message: 'Admin not found' };
    }
    return deleteFromCollection('uthAdmins', adminId);
}

/**
 * Approve chef (by admin)
 */
function approveChef(chefId) {
    return updateChefStatus(chefId, 'Approved');
}

/**
 * Reject chef (by admin)
 */
function rejectChef(chefId, reason) {
    return updateInCollection('uthChefs', chefId, {
        status: 'Rejected',
        rejectionReason: String(reason || ''),
        rejectedAt: new Date().toISOString()
    });
}

/**
 * Get pending chef approvals
 */
function getPendingChefApprovals() {
    return filterCollection('uthChefs', function(c) {
        return c.status === 'Pending';
    });
}

// ==================== COMPLAINT FUNCTIONS ====================

/**
 * Raise complaint for a chef from subscription page
 */
function raiseComplaint(customerId, customerName, chefId, chefName, issueText) {
    const issue = String(issueText || '').trim();
    if (!issue) {
        return { success: false, message: 'Issue text is required' };
    }

    const complaints = getCollection('uthComplaints');
    const complaint = {
        id: generateId('CMP'),
        customerId: customerId,
        customerName: String(customerName || 'Customer').trim(),
        chefId: chefId,
        chefName: String(chefName || 'HomeChef').trim(),
        issue: issue,
        status: 'Open',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };

    const result = addToCollection('uthComplaints', complaint);
    if (result.success) {
        return { success: true, complaint: complaint, message: 'Complaint submitted successfully' };
    }
    return result;
}

/**
 * Get complaints by chef ID
 */
function getComplaintsByChefId(chefId) {
    return filterCollection('uthComplaints', function(item) {
        return String(item.chefId) === String(chefId);
    });
}

/**
 * Get complaints by customer ID
 */
function getComplaintsByCustomerId(customerId) {
    return filterCollection('uthComplaints', function(item) {
        return String(item.customerId) === String(customerId);
    });
}

// ==================== MEAL PLAN FUNCTIONS ====================

/**
 * Save chef meal plan
 */
function saveChefMealPlan(chefId, weeklyPlan, festivalMeals, subscriptionFees, chefProfile, deliveryTimings) {
    const plans = getCollection('uthChefMealPlans');
    const chefRecord = getChefById(chefId) || {};
    const chefName = (chefProfile && chefProfile.chefName) || chefRecord.name || 'HomeChef';
    const image = (chefProfile && chefProfile.image) || chefRecord.image || '';

    const normalizedPlan = {
        chefId: chefId,
        chefName: chefName,
        image: image,
        weeklyPlan: weeklyPlan || {},
        deliveryTimings: deliveryTimings || {},
        festivalMeals: festivalMeals || [],
        subscriptionFees: subscriptionFees || {},
        updatedAt: new Date().toISOString()
    };

    plans[String(chefId)] = normalizedPlan;
    const result = saveCollection('uthChefMealPlans', plans);
    
    if (result.success) {
        // Update catalog
        updateChefCatalogEntry(chefId, {
            chefName: chefName,
            image: image,
            subscriptionPrice: Number(subscriptionFees && subscriptionFees.standard) || 4699,
            weeklyPlan: weeklyPlan,
            festivalMeals: festivalMeals
        });
    }

    return result;
}

/**
 * Get chef meal plan
 */
function getChefMealPlan(chefId) {
    const plans = getCollection('uthChefMealPlans');
    return plans[String(chefId)] || null;
}

/**
 * Get plan by ID (alias)
 */
function getChefPlanById(chefId) {
    return getChefMealPlan(chefId);
}

/**
 * Delete chef meal plan
 */
function deleteChefMealPlan(chefId) {
    const plans = getCollection('uthChefMealPlans');
    if (!plans[String(chefId)]) {
        return { success: false, message: 'No meal plan found' };
    }
    delete plans[String(chefId)];
    return saveCollection('uthChefMealPlans', plans);
}

/**
 * Save chef meal plan draft (auto-save)
 */
function saveChefMealPlanDraft(chefId, weeklyPlan, festivalMeals, subscriptionFees, chefProfile, deliveryTimings) {
    const drafts = getCollection('uthChefMealDrafts');
    const chefRecord = getChefById(chefId) || {};
    const chefName = (chefProfile && chefProfile.chefName) || chefRecord.name || 'HomeChef';
    const image = (chefProfile && chefProfile.image) || chefRecord.image || '';

    const normalizedDraft = {
        chefId: chefId,
        chefName: chefName,
        image: image,
        weeklyPlan: weeklyPlan || {},
        deliveryTimings: deliveryTimings || {},
        festivalMeals: festivalMeals || [],
        subscriptionFees: subscriptionFees || {},
        updatedAt: new Date().toISOString()
    };

    drafts[String(chefId)] = normalizedDraft;
    return saveCollection('uthChefMealDrafts', drafts);
}

/**
 * Get chef meal plan draft
 */
function getChefMealPlanDraft(chefId) {
    const drafts = getCollection('uthChefMealDrafts');
    return drafts[String(chefId)] || null;
}

/**
 * Delete chef meal plan draft
 */
function deleteChefMealPlanDraft(chefId) {
    const drafts = getCollection('uthChefMealDrafts');
    if (!drafts[String(chefId)]) {
        return { success: false, message: 'No draft found' };
    }
    delete drafts[String(chefId)];
    return saveCollection('uthChefMealDrafts', drafts);
}

// ==================== CHEF RATING FUNCTIONS ====================

/**
 * Save or update chef rating
 */
function upsertChefRating(chefId, customerId, customerName, stars, review) {
    const safeStars = Number(stars);
    if (!safeStars || safeStars < 1 || safeStars > 5) {
        return { success: false, message: 'Rating must be between 1 and 5 stars' };
    }

    // Check if customer subscribed to this chef
    if (!hasCustomerSubscribedToChef(customerId, chefId)) {
        return { success: false, message: 'Only subscribed customers can rate' };
    }

    const ratings = getCollection('uthChefRatings');
    const index = ratings.findIndex(function(r) {
        return String(r.chefId) === String(chefId) && String(r.customerId) === String(customerId);
    });

    const record = {
        id: index >= 0 ? ratings[index].id : generateId('RAT'),
        chefId: chefId,
        customerId: customerId,
        customerName: String(customerName || 'Customer').trim(),
        stars: safeStars,
        review: String(review || '').trim(),
        updatedAt: new Date().toISOString()
    };

    if (index >= 0) {
        ratings[index] = record;
    } else {
        ratings.push(record);
    }

    const result = saveCollection('uthChefRatings', ratings);
    if (result.success) {
        return { success: true, message: 'Rating saved', rating: record };
    }
    return result;
}

/**
 * Get chef rating summary
 */
function getChefRatingSummary(chefId) {
    const ratings = filterCollection('uthChefRatings', function(r) {
        return String(r.chefId) === String(chefId);
    });

    if (!ratings.length) {
        return { averageRating: 0, ratingsCount: 0 };
    }

    const total = ratings.reduce(function(sum, r) {
        return sum + (Number(r.stars) || 0);
    }, 0);

    return {
        averageRating: Number((total / ratings.length).toFixed(1)),
        ratingsCount: ratings.length,
        totalRatings: ratings
    };
}

/**
 * Get customer's rating for chef
 */
function getCustomerChefRating(chefId, customerId) {
    const ratings = getCollection('uthChefRatings');
    return ratings.find(function(r) {
        return String(r.chefId) === String(chefId) && String(r.customerId) === String(customerId);
    }) || null;
}

/**
 * Check if customer subscribed to chef
 */
function hasCustomerSubscribedToChef(customerId, chefId) {
    const subscriptions = getCollection('uthSubscriptions');
    return subscriptions.some(function(s) {
        return String(s.customerId) === String(customerId) && 
               String(s.chefId) === String(chefId) &&
               (!s.status || s.status.toLowerCase() === 'active');
    });
}

// ==================== CHEF CATALOG FUNCTIONS ====================

/**
 * Update chef catalog entry
 */
function updateChefCatalogEntry(chefId, data) {
    const catalog = getCollection('uthChefCatalog');
    catalog[String(chefId)] = {
        id: chefId,
        chefName: data.chefName,
        image: data.image,
        subscriptionPrice: data.subscriptionPrice,
        weeklyPlan: data.weeklyPlan || {},
        festivalMeals: data.festivalMeals || [],
        updatedAt: new Date().toISOString()
    };
    return saveCollection('uthChefCatalog', catalog);
}

/**
 * Get home chef catalog
 */
function getHomeChefCatalog() {
    const chefs = getChefs();
    const plans = getCollection('uthChefMealPlans');
    const catalog = getCollection('uthChefCatalog');

    return chefs.map(function(chef) {
        const chefId = String(chef.id);
        const plan = plans[chefId] || null;
        const catalogEntry = catalog[chefId] || {};
        const ratingSummary = getChefRatingSummary(chef.id);

        return {
            id: chef.id,
            chefName: plan ? plan.chefName : (catalogEntry.chefName || chef.name || 'HomeChef'),
            image: chef.image || (plan && plan.image) || catalogEntry.image || '',
            subscriptionPrice: plan && plan.subscriptionFees ? Number(plan.subscriptionFees.standard) : (catalogEntry.subscriptionPrice || 4699),
            weeklyPlan: plan ? plan.weeklyPlan : (catalogEntry.weeklyPlan || {}),
            festivalMeals: plan ? plan.festivalMeals : (catalogEntry.festivalMeals || []),
            averageRating: ratingSummary.averageRating,
            ratingsCount: ratingSummary.ratingsCount,
            status: chef.status,
            updatedAt: plan ? plan.updatedAt : catalogEntry.updatedAt
        };
    });
}

// ==================== DASHBOARD STATISTICS ====================

/**
 * Get complete dashboard statistics (for admin)
 */
function getDashboardStats() {
    const customers = getCollection('uthCustomers');
    const chefs = getCollection('uthChefs');
    const orders = getOrders();
    const subscriptions = getCollection('uthSubscriptions');

    return {
        // Customer stats
        totalCustomers: customers.length,
        activeCustomers: countInCollection('uthCustomers', function(c) { return c.status === 'active'; }),
        
        // Chef stats
        totalChefs: chefs.length,
        approvedChefs: countInCollection('uthChefs', function(c) { return c.status === 'Approved'; }),
        pendingChefs: countInCollection('uthChefs', function(c) { return c.status === 'Pending'; }),
        
        // Order stats
        totalOrders: orders.length,
        pendingOrders: countInCollection('uthOrders', function(o) { return o.status === 'Pending'; }),
        deliveredOrders: countInCollection('uthOrders', function(o) { return o.status === 'Delivered'; }),
        totalRevenue: orders.reduce(function(sum, o) { return sum + (o.price || 0); }, 0),
        averageOrderValue: orders.length > 0 ? 
            (orders.reduce(function(sum, o) { return sum + (o.price || 0); }, 0) / orders.length).toFixed(2) : 0,
        
        // Subscription stats
        totalSubscriptions: subscriptions.length,
        activeSubscriptions: countInCollection('uthSubscriptions', function(s) { return !s.status || s.status.toLowerCase() === 'active'; }),
        subscriptionRevenue: subscriptions.reduce(function(sum, s) { return sum + (s.amount || 0); }, 0),
        
        // Timestamps
        generatedAt: new Date().toISOString()
    };
}

// ==================== DATA EXPORT/IMPORT ====================

/**
 * Export all database data as JSON
 */
function exportDatabase() {
    return {
        customers: getCollection('uthCustomers'),
        chefs: getCollection('uthChefs'),
        orders: getCollection('uthOrders'),
        subscriptions: getCollection('uthSubscriptions'),
        admins: getCollection('uthAdmins'),
        ratings: getCollection('uthChefRatings'),
        complaints: getCollection('uthComplaints'),
        mealPlans: getCollection('uthChefMealPlans'),
        catalog: getCollection('uthChefCatalog'),
        exportedAt: new Date().toISOString()
    };
}

/**
 * Import database data from JSON
 */
function importDatabase(data) {
    try {
        if (data.customers) saveCollection('uthCustomers', data.customers);
        if (data.chefs) saveCollection('uthChefs', data.chefs);
        if (data.orders) saveCollection('uthOrders', data.orders);
        if (data.subscriptions) saveCollection('uthSubscriptions', data.subscriptions);
        if (data.admins) saveCollection('uthAdmins', data.admins);
        if (data.ratings) saveCollection('uthChefRatings', data.ratings);
        if (data.complaints) saveCollection('uthComplaints', data.complaints);
        if (data.mealPlans) saveCollection('uthChefMealPlans', data.mealPlans);
        if (data.catalog) saveCollection('uthChefCatalog', data.catalog);
        
        return { success: true, message: 'Database imported successfully' };
    } catch (error) {
        return { success: false, message: 'Import failed: ' + error.message };
    }
}

/**
 * Clear entire database (USE WITH CAUTION!)
 */
function clearDatabase() {
    if (!confirm('Are you sure you want to clear ALL data? This cannot be undone!')) {
        return { success: false, message: 'Operation cancelled' };
    }

    const collections = [
        'uthCustomers', 'uthChefs', 'uthOrders', 'uthSubscriptions',
        'uthAdmins', 'uthChefRatings', 'uthComplaints', 'uthChefMealPlans', 'uthChefCatalog'
    ];

    collections.forEach(function(collection) {
        const isObject = collection.includes('Plan') || collection.includes('Catalog');
        saveCollection(collection, isObject ? {} : []);
    });

    return { success: true, message: 'Database cleared' };
}

// ==================== INITIALIZATION ====================
// Always initialize database on page load
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeDatabase);
} else {
    initializeDatabase();
}
