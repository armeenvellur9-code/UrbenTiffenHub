// HomeChef Registration Handler
document.getElementById('chefRegisterForm').addEventListener('submit', function(e) {
    e.preventDefault();

    // Get form values
    const name = document.getElementById('chefName').value.trim();
    const email = document.getElementById('chefEmail').value.trim();
    const phone = document.getElementById('chefPhone').value.trim();
    const location = document.getElementById('chefLocation').value.trim();
    const password = document.getElementById('chefPassword').value;
    const confirmPassword = document.getElementById('chefConfirmPassword').value;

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

    if (!location || location.length < 3) {
        showError('locationError', 'Please enter a valid location');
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

    if (!isValid) {
        return;
    }

    // Register using database function
    const result = registerChef(name, email, phone, location, password);

    if (!result.success) {
        showError('emailError', result.message);
        return;
    }

    // Show success message
    document.getElementById('successMessage').style.display = 'block';
    document.getElementById('chefRegisterForm').style.display = 'none';

    // Save chef session
    localStorage.setItem('currentChefId', result.chefId);
    localStorage.setItem('currentChefName', name);

    // Redirect to chef dashboard/login page
    setTimeout(() => {
        window.location.href = 'HomeChefLogin.html';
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
