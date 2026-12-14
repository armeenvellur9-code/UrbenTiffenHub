document.getElementById("registrationForm").addEventListener("submit", function (e) {
    e.preventDefault();

    const fullName = document.querySelector('input[placeholder="Full Name"]').value.trim();
    const email = document.querySelector('input[placeholder="Email ID"]').value.trim();
    const phone = document.querySelector('input[placeholder="Phone Number"]').value.trim();
    const house = document.querySelector('input[placeholder="House / Flat / Building"]').value.trim();
    const area = document.querySelector('input[placeholder="Area / Locality"]').value.trim();
    const district = document.querySelector('input[placeholder="District"]').value.trim();
    const state = document.querySelector('input[placeholder="State"]').value.trim();
    const pincode = document.querySelector('input[placeholder="Pincode"]').value.trim();
    const password = document.querySelector('input[placeholder="Password"]').value;
    const confirmPassword = document.querySelector('input[placeholder="Confirm Password"]').value;

    // Validation
    if (!fullName || fullName.length < 3) {
        alert('Please enter a valid name');
        return;
    }

    if (!email || !email.includes('@')) {
        alert('Please enter a valid email');
        return;
    }

    if (!phone || phone.length < 10) {
        alert('Please enter a valid phone number');
        return;
    }

    if (!house || !area || !district || !state) {
        alert('Please fill in complete address details');
        return;
    }

    if (!/^\d{6}$/.test(pincode)) {
        alert('Please enter a valid 6-digit pincode');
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

    // Register as customer using database
    const address = {
        house: house,
        area: area,
        district: district,
        state: state,
        pincode: pincode
    };

    const result = registerCustomer(fullName, email, phone, password, address);

    if (result.success) {
        localStorage.setItem("currentCustomerId", result.customerId);
        localStorage.setItem("currentCustomerName", fullName);
        localStorage.setItem("currentCustomerEmail", email);
        if (window.uthAuth && typeof window.uthAuth.login === "function") {
            window.uthAuth.login(fullName);
        }
        sessionStorage.setItem("role", "customer");
        alert('Registration successful! Welcome to Urban Tiffin Hub');
        window.location.href = "hotels.html";
    } else {
        alert(result.message);
    }
});