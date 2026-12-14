function decodeStoredPassword(value) {
    if (!value) return "";
    try {
        return atob(value);
    } catch (error) {
        // Support legacy plain-text passwords stored without encoding.
        return value;
    }
}

const API_BASE = window.UTH_API_BASE || (
    window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
        ? 'http://localhost:5000/api'
        : 'https://urben-tiffen-hub.web.app/api'
);

async function logClientLoginToFirebase(payload) {
    try {
        await fetch(`${API_BASE}/auth/client-login-log`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
    } catch (error) {
        console.warn('Unable to capture login in Firebase:', error.message);
    }
}

async function tryApiLogin(email, password) {
    if (!email) return null;

    const response = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
    });

    const result = await response.json();
    if (!response.ok || !result.success || !result.user || !result.token) {
        return null;
    }

    return result;
}

document.getElementById("loginForm").addEventListener("submit", async function (e) {
    e.preventDefault();

    const enteredIdentifier = document.getElementById("username").value.trim();
    const enteredPassword = document.getElementById("password").value;

    const customers = JSON.parse(localStorage.getItem("uthCustomers")) || [];
    const customer = customers.find(c => {
        const name = (c.name || "").toLowerCase();
        const email = (c.email || "").toLowerCase();
        const input = enteredIdentifier.toLowerCase();
        return input === name || input === email;
    });

    // Prefer API login when an email is supplied or known from local customer mapping.
    const loginEmail = enteredIdentifier.includes('@')
        ? enteredIdentifier
        : (customer && customer.email ? customer.email : '');

    try {
        const apiLogin = await tryApiLogin(loginEmail, enteredPassword);
        if (apiLogin && apiLogin.user.role === 'customer') {
            const apiUser = apiLogin.user;
            localStorage.setItem('authToken', apiLogin.token);
            localStorage.setItem('currentUser', JSON.stringify(apiUser));
            localStorage.setItem('currentCustomerId', apiUser._id);
            localStorage.setItem('currentCustomerName', apiUser.name);
            localStorage.setItem('currentCustomerEmail', apiUser.email);

            if (window.uthAuth) {
                window.uthAuth.login(apiUser.name);
            }

            sessionStorage.setItem('role', 'customer');
            alert('You have successfully logged in.');
            window.location.href = 'hotels.html';
            return;
        }
    } catch (error) {
        console.warn('API login unavailable, using legacy fallback.');
    }

    if (!customers.length) {
        const help = loginEmail
            ? 'Login service is currently unavailable. Please try again shortly.'
            : 'No customer account found. Please register first.';
        alert(help);
        return;
    }

    if (!customer) {
        alert("Customer not found. Enter registered full name or email.");
        return;
    }

    const decodedPassword = decodeStoredPassword(customer.password);
    if (enteredPassword !== decodedPassword) {
        alert("Your password is incorrect.");
        return;
    }

    localStorage.setItem("currentCustomerId", customer.id);
    localStorage.setItem("currentCustomerName", customer.name);
    localStorage.setItem("currentCustomerEmail", customer.email);

    if (window.uthAuth) {
        window.uthAuth.login(customer.name);
    }
    sessionStorage.setItem("role", "customer");

    logClientLoginToFirebase({
        userId: customer.id,
        email: customer.email,
        name: customer.name,
        role: 'customer',
        loginMethod: 'legacy-localstorage',
        source: 'customer-login-page'
    });

    alert("You have successfully logged in.");
    window.location.href = "hotels.html";
});
