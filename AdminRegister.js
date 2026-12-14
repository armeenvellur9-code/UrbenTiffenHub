// Admin Registration Handler
document.getElementById('adminRegisterForm').addEventListener('submit', function(e) {
    e.preventDefault();

    // Get form values
    const name = document.getElementById('adminName').value.trim();
    const email = document.getElementById('adminEmail').value.trim();
    const phone = document.getElementById('adminPhone').value.trim();
    const password = document.getElementById('adminPassword').value;
    const confirmPassword = document.getElementById('adminConfirmPassword').value;

    // Clear previous errors
    clearErrors();

    // Validation
    let isValid = true;

    if (!name || name.length < 3) {
        showError('nameError', 'Name must be at least 3 characters');
        isValid = false;
    }

    if (!email || !isValidEmail(email)) {
        showError('emailError', 'Please enter a valid email');
        isValid = false;
    }

    if (!phone || phone.length < 10) {
        showError('phoneError', 'Phone number must be at least 10 digits');
        isValid = false;
    }

    if (!password || password.length < 6) {
        showError('passwordError', 'Password must be at least 6 characters');
        isValid = false;
    }

    if (password !== confirmPassword) {
        showError('confirmPasswordError', 'Passwords do not match');
        isValid = false;
    }

    // Check if email already exists in database
    const existingAdmins = JSON.parse(localStorage.getItem('uthAdmins')) || [];
    if (existingAdmins.some(admin => admin.email === email)) {
        showError('emailError', 'This email is already registered');
        isValid = false;
    }

    if (!isValid) {
        return;
    }

    // Create admin object
    const newAdmin = {
        id: Date.now(),
        name: name,
        email: email,
        phone: phone,
        password: btoa(password), // Simple base64 encoding (not for production)
        registeredAt: new Date().toISOString(),
        role: 'admin',
        status: 'active'
    };

    // Save to localStorage (simulating database)
    existingAdmins.push(newAdmin);
    localStorage.setItem('uthAdmins', JSON.stringify(existingAdmins));

    // Keep only a hint of the registered email; user must login explicitly next.
    localStorage.setItem('adminRegisteredEmail', email);

    // Show success message
    document.getElementById('successMessage').style.display = 'block';
    document.getElementById('adminRegisterForm').style.display = 'none';

    // Ask user to login, then redirect to admin login page.
    alert('Registration successful. Please login to continue.');
    setTimeout(() => {
        window.location.href = 'AdminLogin.html';
    }, 2000);
});

// Validation helper functions
function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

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
}
