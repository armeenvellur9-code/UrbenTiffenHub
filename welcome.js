function scrollToCustomer(){
    const section = document.getElementById("customer-section");
    if(!section) return;

    section.scrollIntoView({ behavior: "smooth" });
    section.classList.add("zoom-effect");
    setTimeout(() => { section.classList.remove("zoom-effect"); }, 800);
}

function registerAdmin(){
    // Open admin login modal
    openAdminLoginModal();
}

function openAdminLoginModal() {
    document.getElementById('adminLoginModal').style.display = 'block';
    document.getElementById('quickUsername').focus();
    clearAdminLoginErrors();
}

function closeAdminLoginModal() {
    document.getElementById('adminLoginModal').style.display = 'none';
    clearAdminLoginErrors();
}

function clearAdminLoginErrors() {
    document.getElementById('usernameError').style.display = 'none';
    document.getElementById('usernameError').textContent = '';
    document.getElementById('passwordError').style.display = 'none';
    document.getElementById('passwordError').textContent = '';
    document.getElementById('formError').style.display = 'none';
    document.getElementById('formError').textContent = '';
    document.getElementById('successMessage').style.display = 'none';
    document.getElementById('successMessage').textContent = '';
}

function handleAdminQuickLogin(event) {
    event.preventDefault();
    
    const username = document.getElementById('quickUsername').value.trim();
    const password = document.getElementById('quickPassword').value;
    
    // Fixed admin credentials
    const ADMIN_USERNAME = 'admin';
    const ADMIN_PASSWORD = '123456';
    
    clearAdminLoginErrors();
    
    if (!username || !password) {
        document.getElementById('formError').textContent = 'Please fill in all fields';
        document.getElementById('formError').style.display = 'block';
        return;
    }
    
    if (username !== ADMIN_USERNAME) {
        document.getElementById('usernameError').textContent = 'Invalid username';
        document.getElementById('usernameError').style.display = 'block';
        return;
    }
    
    if (password !== ADMIN_PASSWORD) {
        document.getElementById('passwordError').textContent = 'Invalid password';
        document.getElementById('passwordError').style.display = 'block';
        return;
    }
    
    // Login successful
    document.getElementById('successMessage').textContent = 'Login successful! Redirecting...';
    document.getElementById('successMessage').style.display = 'block';
    
    // Save admin session
    localStorage.setItem('currentAdmin', JSON.stringify({
        id: 'admin',
        name: 'Admin',
        email: 'admin',
        phone: '',
        role: 'admin',
        loginTime: new Date().toISOString()
    }));
    
    // Set session storage for auth
    sessionStorage.setItem('role', 'admin');
    sessionStorage.setItem('uthLoggedIn', 'true');
    
    // Redirect to admin page
    setTimeout(() => {
        window.location.href = 'admin.html';
    }, 1500);
}

// Close modal when clicking outside
window.addEventListener('click', function(event) {
    const modal = document.getElementById('adminLoginModal');
    if (event.target === modal) {
        closeAdminLoginModal();
    }
});

function registerHomechef(){
    sessionStorage.setItem("role","homechef");
    window.location.href = "HomeChefLogin.html";
}

function registerCustomer(){
    sessionStorage.setItem("role","customer");
    window.location.href = "Login.html";
}

function searchKitchen(event){
    if(event) event.preventDefault();

    let input = document.getElementById("searchInput")?.value.trim().toLowerCase();
    let cards = document.querySelectorAll(".card");
    let noResult = document.getElementById("noResult");
    if(!cards.length) return;

    if(input === ""){
        cards.forEach(card => card.style.display = "block");
        if(noResult) noResult.style.display = "none";
        return;
    }

    let visibleCount = 0;
    cards.forEach(card => {
        let title = card.querySelector("h3")?.textContent.toLowerCase();
        if(title && title.includes(input)){
            card.style.display = "block";
            visibleCount++;
        } else card.style.display = "none";
    });

    if(noResult) noResult.style.display = visibleCount === 0 ? "block" : "none";
}

// Enhance Prompt Function
function enhancePrompt() {
    const userPrompt = document.getElementById('userPrompt').value.trim();
    const resultDiv = document.getElementById('enhancedResult');
    const enhancedText = document.getElementById('enhancedText');
    
    if (!userPrompt) {
        alert('Please enter a prompt to enhance');
        return;
    }
    
    // Enhanced prompt with additional context and clarification
    let enhanced = enhanceUserPrompt(userPrompt);
    
    // Display the result
    enhancedText.textContent = enhanced;
    resultDiv.style.display = 'block';
    
    // Add animation effect
    resultDiv.style.opacity = '0';
    setTimeout(() => {
        resultDiv.style.transition = 'opacity 0.5s ease';
        resultDiv.style.opacity = '1';
    }, 50);
}

function enhanceUserPrompt(prompt) {
    // Parse the original prompt and add contextual improvements
    let enhanced = prompt;
    let additions = [];
    
    // Analyze the prompt and add relevant enhancements
    const lowerPrompt = prompt.toLowerCase();
    
    // Add context based on keywords detected
    if (lowerPrompt.includes('order') || lowerPrompt.includes('food') || lowerPrompt.includes('meal')) {
        additions.push('📋 Purpose: Food ordering request for Urban Tiffin Hub platform');
    }
    
    if (lowerPrompt.includes('deliver') || lowerPrompt.includes('delivery')) {
        additions.push('🚚 Delivery context: Requires specific delivery location and time preferences');
    }
    
    if (lowerPrompt.includes('vegetarian') || lowerPrompt.includes('vegan') || lowerPrompt.includes('non-veg')) {
        additions.push('🥗 Dietary consideration: Specific food preference detected');
    }
    
    if (lowerPrompt.includes('tiffin') || lowerPrompt.includes('lunch') || lowerPrompt.includes('dinner')) {
        additions.push('🍱 Meal type: Scheduled meal requirement identified');
    }
    
    if (lowerPrompt.includes('home') || lowerPrompt.includes('chef')) {
        additions.push('👨‍🍳 Service type: Home chef / homemade food service');
    }
    
    // If no specific keywords, add general enhancements
    if (additions.length === 0) {
        additions.push('📝 Context: General inquiry requiring detailed response');
        additions.push('💡 Suggestion: Consider adding specific preferences, quantity, and timing requirements');
    }
    
    // Build the enhanced prompt
    let finalEnhanced = prompt;
    
    if (additions.length > 0) {
        finalEnhanced = prompt + '\n\n--- Enhanced Context ---\n';
        finalEnhanced += additions.join('\n');
        finalEnhanced += '\n\n--- Clarity Improvements ---\n';
        finalEnhanced += '• Original intent has been preserved and clarified\n';
        finalEnhanced += '• Additional context has been provided for better understanding\n';
        finalEnhanced += '• The prompt is now more specific and actionable';
    }
    
    return finalEnhanced;
}