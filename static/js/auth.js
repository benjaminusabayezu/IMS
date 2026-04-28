// Authentication functions
class AuthManager {
    constructor() {
        this.apiBase = '/';
        this.initEventListeners();
    }

    initEventListeners() {
        const phoneForm = document.getElementById('phoneForm');
        const passwordForm = document.getElementById('passwordForm');

        if (phoneForm) {
            phoneForm.addEventListener('submit', (e) => this.handlePhoneSubmit(e));
        }

        if (passwordForm) {
            passwordForm.addEventListener('submit', (e) => this.handlePasswordSubmit(e));
        }
    }

    async handlePhoneSubmit(e) {
        e.preventDefault();
        const phone = document.getElementById('phoneInput').value.trim();
        const continueBtn = document.getElementById('continueBtn');

        if (!this.validatePhone(phone)) {
            this.showError('Please enter a valid phone number (at least 10 digits)');
            return;
        }

        continueBtn.disabled = true;
        continueBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Checking...';
        this.showLoading('Checking phone number...');

        try {
            const response = await fetch(`${this.apiBase}check_phone`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ phone })
            });

            const data = await response.json();

            if (data.success) {
                this.openPasswordModal(data.first_name);
            } else {
                this.showError(data.message || 'Phone number not found');
            }
        } catch (error) {
            console.error('Error:', error);
            this.showError('Network error. Please try again.');
        } finally {
            continueBtn.disabled = false;
            continueBtn.innerHTML = 'Continue <i class="fas fa-arrow-right"></i>';
            this.hideLoading();
        }
    }

    async handlePasswordSubmit(e) {
        e.preventDefault();
        const password = document.getElementById('passwordInput').value.trim();
        const remember = document.getElementById('rememberCheckbox').checked;
        const submitBtn = document.getElementById('submitPasswordBtn');

        if (!password) {
            this.showError('Please enter your password');
            return;
        }

        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Verifying...';
        this.showLoading('Verifying password...');

        try {
            const response = await fetch(`${this.apiBase}verify_password`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ password, remember })
            });

            const data = await response.json();

            if (data.success) {
                this.showLoading('Login successful! Redirecting...');
                setTimeout(() => {
                    window.location.href = data.redirect;
                }, 1000);
            } else {
                this.showError(data.message || 'Invalid password');
                submitBtn.disabled = false;
                submitBtn.innerHTML = 'Login <i class="fas fa-sign-in-alt"></i>';
                this.hideLoading();
            }
        } catch (error) {
            console.error('Error:', error);
            this.showError('Network error. Please try again.');
            submitBtn.disabled = false;
            submitBtn.innerHTML = 'Login <i class="fas fa-sign-in-alt"></i>';
            this.hideLoading();
        }
    }

    validatePhone(phone) {
        const digits = phone.replace(/\D/g, '');
        return digits.length >= 10;
    }

    showLoading(message = 'Processing...') {
        const loading = document.getElementById('loadingOverlay');
        const messageEl = document.getElementById('loadingMessage');
        if (loading && messageEl) {
            messageEl.textContent = message;
            loading.classList.add('active');
        }
    }

    hideLoading() {
        const loading = document.getElementById('loadingOverlay');
        if (loading) {
            loading.classList.remove('active');
        }
    }

    showError(message) {
        const errorDiv = document.getElementById('modalErrorMessage');
        const errorText = document.getElementById('modalErrorText');
        
        if (errorDiv && errorText) {
            errorText.textContent = message;
            errorDiv.classList.add('show');
            
            setTimeout(() => {
                errorDiv.classList.remove('show');
            }, 5000);
            
            errorDiv.style.animation = 'none';
            setTimeout(() => {
                errorDiv.style.animation = 'shake 0.5s ease';
            }, 10);
        }
    }

    openPasswordModal(firstName) {
        const modal = document.getElementById('passwordModal');
        const firstNameEl = document.getElementById('userFirstName');
        
        if (modal && firstNameEl) {
            firstNameEl.textContent = firstName;
            document.getElementById('passwordInput').value = '';
            document.getElementById('modalErrorMessage').classList.remove('show');
            modal.classList.add('active');
            
            setTimeout(() => {
                document.getElementById('passwordInput').focus();
            }, 300);
        }
    }

    closeModal() {
        const modal = document.getElementById('passwordModal');
        if (modal) {
            modal.classList.remove('active');
        }
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.authManager = new AuthManager();
});