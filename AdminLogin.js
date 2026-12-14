// Admin Login Handler
const API_BASE = 'http://localhost:5000/api';

async function logClientLoginToFirebase(payload) {
    try {
        await fetch(`${API_BASE}/auth/client-login-log`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
    } catch (error) {
        console.warn('Unable to capture admin login in Firebase:', error.message);
    }
}

function decodeStoredPassword(value) {
    if (!value) return '';
    try {
        return atob(value);
    } catch (error) {
        // Support legacy plain-text passwords stored without encoding.
        return value;
    }
}

document.getElementById('adminLoginForm').addEventListener('submit', function(e) {
    e.preventDefault();

    // Get form values
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;

    // Clear previous errors
    clearErrors();

    // Basic validation
    if (!email || !password) {
        showError('formError', 'Please fill in all fields');
        return;
    }

    // Show loading message
    document.getElementById('loadingMessage').style.display = 'block';

    loginAdmin(email, password);
});

async function loginAdmin(email, password) {
    try {
        const response = await fetch(`${API_BASE}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        const result = await response.json();
        if (response.ok && result.success && result.user && result.token) {
            if (result.user.role !== 'admin') {
                document.getElementById('loadingMessage').style.display = 'none';
                showError('formError', 'Access denied. Admin account required.');
                return;
            }

            document.getElementById('loadingMessage').style.display = 'none';
            document.getElementById('successMessage').style.display = 'block';

            localStorage.setItem('authToken', result.token);
            localStorage.setItem('currentUser', JSON.stringify(result.user));
            localStorage.setItem('currentAdmin', JSON.stringify({
                id: result.user._id,
                name: result.user.name,
                email: result.user.email,
                phone: result.user.phone,
                role: result.user.role,
                loginTime: new Date().toISOString()
            }));

            sessionStorage.setItem('uthLoggedIn', 'true');
            sessionStorage.setItem('role', 'admin');

            setTimeout(() => {
                window.location.href = 'admin.html';
            }, 700);
            return;
        }

        // Legacy fallback for old local accounts.
        fallbackLegacyLogin(email, password);
    } catch (error) {
        fallbackLegacyLogin(email, password);
    }
}

function fallbackLegacyLogin(email, password) {
    const admins = JSON.parse(localStorage.getItem('uthAdmins')) || [];
    const admin = admins.find(a => a.email === email);

    if (!admin) {
        document.getElementById('loadingMessage').style.display = 'none';
        showError('emailError', 'Email not found. Please register first.');
        return;
    }

    const decodedPassword = decodeStoredPassword(admin.password);
    if (decodedPassword !== password) {
        document.getElementById('loadingMessage').style.display = 'none';
        showError('passwordError', 'Incorrect password. Please try again.');
        return;
    }

    document.getElementById('loadingMessage').style.display = 'none';
    document.getElementById('successMessage').style.display = 'block';

    localStorage.setItem('currentAdmin', JSON.stringify({
        id: admin.id,
        name: admin.name,
        email: admin.email,
        phone: admin.phone,
        role: 'admin',
        loginTime: new Date().toISOString()
    }));

    sessionStorage.setItem('uthLoggedIn', 'true');
    sessionStorage.setItem('role', 'admin');

    logClientLoginToFirebase({
        userId: admin.id,
        email: admin.email,
        name: admin.name,
        role: 'admin',
        loginMethod: 'legacy-localstorage',
        source: 'admin-login-page'
    });

    setTimeout(() => {
        window.location.href = 'admin.html';
    }, 700);
}

// Validation helper functions
function showError(elementId, message) {
    const errorElement = document.getElementById(elementId);
    errorElement.textContent = message;
    errorElement.style.display = 'block';
}

function clearErrors() {
    const errors = document.querySelectorAll('.error');
    errors.forEach(error => {
        error.style.display = 'none';
        error.textContent = '';
    });
    document.getElementById('successMessage').style.display = 'none';
    document.getElementById('loadingMessage').style.display = 'none';
}
