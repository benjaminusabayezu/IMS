// Login Page JavaScript

// Utility Functions
function showLoading(message = 'Processing...') {
    const loading = document.getElementById('loadingOverlay');
    const messageEl = document.getElementById('loadingMessage');
    messageEl.textContent = message;
    loading.classList.add('active');
}

function hideLoading() {
    const loading = document.getElementById('loadingOverlay');
    loading.classList.remove('active');
}

function showError(message, isModal = false) {
    const errorDiv = isModal ? document.getElementById('modalErrorMessage') : document.getElementById('errorMessage');
    const errorText = isModal ? document.getElementById('modalErrorText') : document.getElementById('errorText');
    
    errorText.textContent = message;
    errorDiv.classList.add('show');
    
    // Auto-hide after 5 seconds
    setTimeout(() => {
        errorDiv.classList.remove('show');
    }, 5000);
    
    // Shake animation
    errorDiv.style.animation = 'none';
    setTimeout(() => {
        errorDiv.style.animation = 'shake 0.5s ease';
    }, 10);
}

function openPasswordModal(firstName) {
    const modal = document.getElementById('passwordModal');
    document.getElementById('userFirstName').textContent = firstName;
    document.getElementById('passwordInput').value = '';
    document.getElementById('modalErrorMessage').classList.remove('show');
    modal.classList.add('active');
    
    // Focus on password input
    setTimeout(() => {
        document.getElementById('passwordInput').focus();
    }, 300);
}

function closeModal() {
    const modal = document.getElementById('passwordModal');
    modal.classList.remove('active');
}

// Update System Date
function updateSystemDate() {
    const now = new Date();
    const options = { 
        year: 'numeric', 
        month: 'short', 
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false 
    };
    const dateTimeStr = now.toLocaleString('en-US', options);
    document.getElementById('system-date').textContent = dateTimeStr;
}

// Form Handlers
document.getElementById('phoneForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const phone = document.getElementById('phoneInput').value.trim();
    const continueBtn = document.getElementById('continueBtn');
    const continueText = document.getElementById('continueText');
    
    if (!phone) {
        showError('Please enter your phone number');
        return;
    }

    // Clean phone number
    const cleanPhone = phone.replace(/\D/g, '');
    if (cleanPhone.length < 10) {
        showError('Please enter a valid phone number (at least 10 digits)');
        return;
    }

    // Disable button and show loading
    continueBtn.disabled = true;
    continueText.textContent = 'Checking...';
    showLoading('Checking phone number...');

    try {
        console.log('Sending request to /check_phone with phone:', cleanPhone);
        
        const response = await fetch('/check_phone', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify({ phone: cleanPhone })
        });

        console.log('Response status:', response.status);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        console.log('Response data:', data);
        
        if (data.success) {
            // Phone found, open password modal
            openPasswordModal(data.first_name);
        } else {
            showError(data.message || 'Phone number not found');
        }
    } catch (error) {
        console.error('Network error:', error);
        showError('Network error. Please check your connection and try again.');
    } finally {
        // Re-enable button
        continueBtn.disabled = false;
        continueText.textContent = 'Continue';
        hideLoading();
    }
});

document.getElementById('passwordForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const password = document.getElementById('passwordInput').value.trim();
    const remember = document.getElementById('rememberCheckbox').checked;
    const submitBtn = document.getElementById('submitPasswordBtn');
    const submitText = document.getElementById('submitPasswordText');
    
    if (!password) {
        showError('Please enter your password', true);
        return;
    }

    // Disable button and show loading
    submitBtn.disabled = true;
    submitText.textContent = 'Verifying...';
    showLoading('Verifying password...');

    try {
        console.log('Sending request to /verify_password');
        
        const response = await fetch('/verify_password', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify({ 
                password: password, 
                remember: remember 
            })
        });

        console.log('Response status:', response.status);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        console.log('Response data:', data);
        
        if (data.success) {
            // Password correct, redirect to dashboard
            showLoading('Login successful! Redirecting...');
            setTimeout(() => {
                window.location.href = data.redirect || '/dashboard';
            }, 1000);
        } else {
            showError(data.message || 'Invalid password', true);
            submitBtn.disabled = false;
            submitText.textContent = 'Login';
            hideLoading();
        }
    } catch (error) {
        console.error('Network error:', error);
        showError('Network error. Please try again.', true);
        submitBtn.disabled = false;
        submitText.textContent = 'Login';
        hideLoading();
    }
});

// Close modal when clicking outside
document.getElementById('passwordModal').addEventListener('click', function(e) {
    if (e.target === this) {
        closeModal();
    }
});

// Close modal with Escape key
document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
        const modal = document.getElementById('passwordModal');
        if (modal.classList.contains('active')) {
            closeModal();
        }
    }
});

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    console.log('Login page loaded');
    
    // Update system date
    updateSystemDate();
    setInterval(updateSystemDate, 1000);
    
    // Auto-focus phone input
    setTimeout(() => {
        const phoneInput = document.getElementById('phoneInput');
        if (phoneInput) {
            phoneInput.focus();
        }
    }, 300);
    
    // Check for URL error parameters
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.has('error')) {
        showError('Please login to continue');
    }
    
    // Check for remember me cookie
    function getCookie(name) {
        const value = `; ${document.cookie}`;
        const parts = value.split(`; ${name}=`);
        if (parts.length === 2) return parts.pop().split(';').shift();
    }
    
    const rememberCookie = getCookie('inventor_remember');
    if (rememberCookie) {
        console.log('Remember me cookie found');
    }
});