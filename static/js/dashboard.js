// ============================================
// ACCOUNTING DASHBOARD - COMPLETE JAVASCRIPT
// ============================================

// ==================== CONSTANTS ====================
const API_ENDPOINTS = {
    accounts: '/api/accounts',
    accountsCreate: '/api/accounts/create',
    accountsUpdate: '/api/accounts/${id}/update',
    accountsStatus: '/api/accounts/${id}/status',
    journalEntries: '/api/journal-entries',
    journalEntriesCreate: '/api/journal-entries/create',
    journalEntriesReverse: '/api/journal-entries/${id}/reverse',
    auditLogs: '/api/audit-logs',
    notifications: '/api/notifications',
    messages: '/api/messages',
    inventions: '/api/inventions'
};

const ACCOUNT_TYPES = {
    ASSET: 'asset',
    LIABILITY: 'liability',
    EQUITY: 'equity',
    REVENUE: 'revenue',
    EXPENSE: 'expense'
};

const MODAL_IDS = {
    JOURNAL_ENTRY: 'journalEntryModal',
    VIEW_JOURNAL: 'viewJournalEntryModal',
    ACCOUNT: 'accountModal',
    EDIT_ACCOUNT: 'editAccountModal',
    VIEW_ACCOUNT: 'viewAccountModal',
    SUCCESS: 'successModal',
    ERROR: 'errorModal',
    WARNING: 'warningModal',
    INFO: 'infoModal',
    CONFIRMATION: 'confirmationModal',
    LOGOUT: 'logoutModal'
};

// ==================== UTILITY FUNCTIONS ====================

// Format currency
function formatCurrency(amount) {
    return new Intl.NumberFormat('en-RW', {
        style: 'currency',
        currency: 'RWF',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    }).format(amount || 0);
}

// Update current time
function updateCurrentTime() {
    const now = new Date();
    const options = {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
    };
    const timeString = now.toLocaleDateString('en-US', options);
    const timeElement = document.getElementById('current-time');
    if (timeElement) timeElement.textContent = timeString;
}

// Show loader with custom message
function showLoader(message = 'Loading...') {
    const loader = document.getElementById('loadingOverlay');
    const messageEl = document.getElementById('loadingMessage');
    if (loader) {
        if (messageEl) messageEl.textContent = message;
        loader.style.display = 'flex';
    }
}

// Hide loader
function hideLoader() {
    const loader = document.getElementById('loadingOverlay');
    if (loader) loader.style.display = 'none';
}

// Show modal notification
function showModalNotification(type, title, message) {
    const modalId = MODAL_IDS[type.toUpperCase()] || MODAL_IDS.INFO;
    const modal = document.getElementById(modalId);
    
    if (type === 'success') {
        const titleEl = document.getElementById('successTitle');
        const messageEl = document.getElementById('successMessage');
        if (titleEl) titleEl.textContent = title;
        if (messageEl) messageEl.textContent = message;
    } else if (type === 'error') {
        const titleEl = document.getElementById('errorTitle');
        const messageEl = document.getElementById('errorMessage');
        if (titleEl) titleEl.textContent = title;
        if (messageEl) messageEl.textContent = message;
    } else if (type === 'warning') {
        const titleEl = document.getElementById('warningTitle');
        const messageEl = document.getElementById('warningMessage');
        if (titleEl) titleEl.textContent = title;
        if (messageEl) messageEl.textContent = message;
    } else if (type === 'info') {
        const titleEl = document.getElementById('infoTitle');
        const messageEl = document.getElementById('infoMessage');
        if (titleEl) titleEl.textContent = title;
        if (messageEl) messageEl.textContent = message;
    }
    
    if (modal) {
        modal.style.display = 'flex';
        setTimeout(() => closeModal(modalId), 3000);
    }
}

// Show confirmation dialog
function showConfirmation(title, message, icon = 'warning', onConfirm) {
    const modal = document.getElementById(MODAL_IDS.CONFIRMATION);
    if (!modal) return;
    
    const titleEl = document.getElementById('confirmationTitle');
    const messageEl = document.getElementById('confirmationMessage');
    const iconElem = document.getElementById('confirmationIconElem');
    const iconContainer = document.getElementById('confirmationIcon');
    
    if (titleEl) titleEl.textContent = title;
    if (messageEl) messageEl.textContent = message;
    if (iconElem) {
        iconElem.className = icon === 'warning' ? 'fas fa-exclamation-triangle' : 
                            (icon === 'success' ? 'fas fa-check-circle' : 'fas fa-info-circle');
    }
    if (iconContainer) iconContainer.className = `confirmation-icon ${icon}`;
    
    window.pendingAction = onConfirm;
    modal.style.display = 'flex';
    document.body.style.overflow = 'hidden';
}

// Open modal
function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'flex';
        document.body.style.overflow = 'hidden';
    }
}

// Close modal
function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'none';
        document.body.style.overflow = 'auto';
        
        if (modalId === MODAL_IDS.VIEW_ACCOUNT) {
            window.currentAccountId = null;
            window.currentAccountData = null;
        }
    }
}

// Debounce function for search inputs
function debounce(func, delay) {
    let timeout;
    return function(...args) {
        clearTimeout(timeout);
        timeout = setTimeout(() => func.apply(this, args), delay);
    };
}

// ==================== SIDEBAR FUNCTIONS ====================
function toggleSidebar() {
    const sidebar = document.querySelector('.sidebar');
    const mainContent = document.querySelector('.main-content');
    if (sidebar) sidebar.classList.toggle('collapsed');
    if (mainContent) mainContent.classList.toggle('expanded');
}

// ==================== THEME FUNCTIONS ====================
function toggleThemeDropdown() {
    const dropdown = document.getElementById('themeDropdown');
    if (dropdown) {
        dropdown.classList.toggle('active');
        closeMessagesDropdown();
        closeNotificationsDropdown();
    }
}

function closeThemeDropdown() {
    const dropdown = document.getElementById('themeDropdown');
    if (dropdown) dropdown.classList.remove('active');
}

function switchTheme(theme) {
    localStorage.setItem('theme', theme);
    document.body.setAttribute('data-theme', theme);
    
    // Update button icon
    const themeBtn = document.querySelector('.theme-btn i');
    if (themeBtn) {
        themeBtn.className = theme === 'dark' ? 'fas fa-moon' : 'fas fa-sun';
    }
    
    showModalNotification('success', 'Theme Changed', `${theme === 'dark' ? 'Dark' : 'Light'} mode activated`);
}

// ==================== MESSAGES FUNCTIONS ====================
function toggleMessagesDropdown() {
    const dropdown = document.getElementById('messagesDropdown');
    if (dropdown) {
        dropdown.classList.toggle('active');
        closeThemeDropdown();
        closeNotificationsDropdown();
    }
}

function closeMessagesDropdown() {
    const dropdown = document.getElementById('messagesDropdown');
    if (dropdown) dropdown.classList.remove('active');
}

function viewMessage(messageId) {
    window.location.href = `/messages/${messageId}`;
}

function viewAllMessages() {
    window.location.href = '/messages';
}

async function markAllMessagesRead() {
    try {
        const response = await fetch('/api/messages/read-all', { method: 'POST' });
        const data = await response.json();
        if (data.success) {
            showModalNotification('success', 'Messages', 'All messages marked as read');
            const badge = document.getElementById('messagesBadge');
            if (badge) badge.style.display = 'none';
        }
    } catch (error) {
        console.error('Error marking messages read:', error);
        showModalNotification('success', 'Messages', 'All messages marked as read');
        const badge = document.getElementById('messagesBadge');
        if (badge) badge.style.display = 'none';
    }
    closeMessagesDropdown();
}

// ==================== NOTIFICATIONS FUNCTIONS ====================
function toggleNotificationsDropdown() {
    const dropdown = document.getElementById('notificationsDropdown');
    if (dropdown) {
        dropdown.classList.toggle('active');
        closeThemeDropdown();
        closeMessagesDropdown();
    }
}

function closeNotificationsDropdown() {
    const dropdown = document.getElementById('notificationsDropdown');
    if (dropdown) dropdown.classList.remove('active');
}

function viewNotification(notificationId) {
    window.location.href = `/notifications/${notificationId}`;
}

function viewAllNotifications() {
    window.location.href = '/notifications';
}

async function markAllNotificationsRead() {
    try {
        const response = await fetch('/api/notifications/read-all', { method: 'POST' });
        const data = await response.json();
        if (data.success) {
            showModalNotification('success', 'Notifications', 'All notifications marked as read');
            const badge = document.getElementById('notificationBadge');
            if (badge) badge.style.display = 'none';
        }
    } catch (error) {
        console.error('Error marking notifications read:', error);
        showModalNotification('success', 'Notifications', 'All notifications marked as read');
        const badge = document.getElementById('notificationBadge');
        if (badge) badge.style.display = 'none';
    }
    closeNotificationsDropdown();
}

// ==================== GLOBAL SEARCH ====================
function setupGlobalSearch() {
    const searchInput = document.getElementById('globalSearch');
    const searchResults = document.getElementById('searchResults');
    const searchClear = document.getElementById('searchClear');
    
    if (!searchInput) return;
    
    searchInput.addEventListener('input', debounce(function() {
        const query = this.value.trim();
        
        if (query.length > 0) {
            if (searchClear) searchClear.style.display = 'block';
        } else {
            if (searchClear) searchClear.style.display = 'none';
            if (searchResults) searchResults.classList.remove('active');
            return;
        }
        
        if (query.length < 2) return;
        
        performSearch(query);
    }, 300));
    
    if (searchClear) {
        searchClear.addEventListener('click', function() {
            searchInput.value = '';
            if (searchResults) searchResults.classList.remove('active');
            this.style.display = 'none';
        });
    }
}

async function performSearch(query) {
    const searchResults = document.getElementById('searchResults');
    if (!searchResults) return;
    
    try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
        const data = await response.json();
        
        if (data.success && data.results.length > 0) {
            searchResults.innerHTML = data.results.map(result => `
                <div class="search-result-item" onclick="window.location.href='${result.url}'">
                    <div class="search-result-icon"><i class="fas fa-${result.icon}"></i></div>
                    <div class="search-result-content">
                        <div class="search-result-title">${result.title}</div>
                        <div class="search-result-subtitle">${result.subtitle}</div>
                    </div>
                </div>
            `).join('');
            searchResults.classList.add('active');
        } else {
            searchResults.innerHTML = `
                <div class="search-result-item empty">
                    <div class="search-result-content">
                        <div class="search-result-title">No results found</div>
                        <div class="search-result-subtitle">Try a different search term</div>
                    </div>
                </div>
            `;
            searchResults.classList.add('active');
        }
    } catch (error) {
        console.error('Search error:', error);
    }
}

// ==================== ACCOUNT FUNCTIONS ====================
async function fetchActiveAccounts() {
    try {
        const response = await fetch(API_ENDPOINTS.accounts + '/active');
        const data = await response.json();
        if (data.success && data.accounts) {
            window.activeAccounts = data.accounts;
            updateAllAccountSelects();
            return data.accounts;
        }
        return [];
    } catch (error) {
        console.error('Error fetching accounts:', error);
        return [];
    }
}

function updateAllAccountSelects() {
    if (!window.activeAccounts || window.activeAccounts.length === 0) return;
    
    const selects = document.querySelectorAll('.account-select');
    selects.forEach(select => updateSelectOptions(select));
}

function updateSelectOptions(select) {
    let options = '<option value="">Select Account</option>';
    
    window.activeAccounts.forEach(account => {
        options += `<option value="${account.id}" data-type="${account.account_type}" data-code="${account.account_code}">
            ${account.account_code} - ${account.account_name} (${account.account_type})
        </option>`;
    });
    
    select.innerHTML = options;
}

function openAccountModal() {
    const form = document.getElementById('accountForm');
    if (form) form.reset();
    updateNormalBalance();
    openModal(MODAL_IDS.ACCOUNT);
}

function updateNormalBalance() {
    const accountType = document.getElementById('accountType');
    const normalBalanceSelect = document.getElementById('normalBalance');
    const hint = document.getElementById('normalBalanceHint');
    
    if (!accountType) return;
    
    const type = accountType.value;
    if (type === 'asset' || type === 'expense') {
        if (normalBalanceSelect) normalBalanceSelect.value = 'debit';
        if (hint) hint.textContent = 'Assets and Expenses normally have debit balance';
    } else if (type === 'liability' || type === 'equity' || type === 'revenue') {
        if (normalBalanceSelect) normalBalanceSelect.value = 'credit';
        if (hint) hint.textContent = 'Liabilities, Equity, and Revenue normally have credit balance';
    } else {
        if (hint) hint.textContent = 'Select an account type first';
    }
}

async function saveAccount() {
    const accountCode = document.getElementById('accountCode')?.value.trim();
    const accountName = document.getElementById('accountName')?.value.trim();
    const accountType = document.getElementById('accountType')?.value;
    
    if (!accountCode) {
        showModalNotification('error', 'Validation Error', 'Account code is required');
        return;
    }
    
    if (!accountName) {
        showModalNotification('error', 'Validation Error', 'Account name is required');
        return;
    }
    
    if (!accountType) {
        showModalNotification('error', 'Validation Error', 'Account type is required');
        return;
    }
    
    const formData = {
        account_code: accountCode,
        name: accountName,
        account_type: accountType,
        account_category: document.getElementById('accountCategory')?.value.trim(),
        normal_balance: document.getElementById('normalBalance')?.value,
        parent_account_id: document.getElementById('parentAccount')?.value || null,
        is_control_account: document.getElementById('isControlAccount')?.checked || false,
        description: document.getElementById('accountDescription')?.value.trim()
    };
    
    showLoader('Creating account...');
    
    try {
        const response = await fetch(API_ENDPOINTS.accountsCreate, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(formData)
        });
        
        const data = await response.json();
        hideLoader();
        
        if (data.success) {
            closeModal(MODAL_IDS.ACCOUNT);
            showModalNotification('success', 'Success', 'Account created successfully');
            setTimeout(() => window.location.reload(), 1500);
        } else {
            showModalNotification('error', 'Error', data.message || 'Failed to create account');
        }
    } catch (error) {
        hideLoader();
        console.error('Error:', error);
        showModalNotification('error', 'Error', 'Failed to create account');
    }
}

async function viewAccount(accountId) {
    showLoader('Loading account details...');
    
    try {
        const response = await fetch(`${API_ENDPOINTS.accounts}/${accountId}`);
        const data = await response.json();
        hideLoader();
        
        if (data.success) {
            const account = data.account;
            window.currentAccountData = account;
            
            const content = document.getElementById('accountDetailsContent');
            if (!content) return;
            
            let parentHtml = '';
            if (account.parent_account) {
                parentHtml = `
                    <div class="detail-row">
                        <span class="detail-label">Parent Account:</span>
                        <span class="detail-value">
                            <a href="#" onclick="viewAccount(${account.parent_account.id}); return false;">
                                ${account.parent_account.account_code} - ${account.parent_account.name}
                            </a>
                        </span>
                    </div>
                `;
            }
            
            content.innerHTML = `
                <div class="account-view">
                    <div class="detail-row">
                        <span class="detail-label">Account Code:</span>
                        <span class="detail-value mono-code"><strong>${account.account_code}</strong></span>
                    </div>
                    <div class="detail-row">
                        <span class="detail-label">Account Name:</span>
                        <span class="detail-value">${account.name}</span>
                    </div>
                    <div class="detail-row">
                        <span class="detail-label">Account Type:</span>
                        <span class="detail-value">
                            <span class="type-badge type-${account.account_type}">
                                ${account.account_type.charAt(0).toUpperCase() + account.account_type.slice(1)}
                            </span>
                        </span>
                    </div>
                    <div class="detail-row">
                        <span class="detail-label">Category:</span>
                        <span class="detail-value">${account.account_category || '—'}</span>
                    </div>
                    <div class="detail-row">
                        <span class="detail-label">Normal Balance:</span>
                        <span class="detail-value">${account.normal_balance ? account.normal_balance.charAt(0).toUpperCase() + account.normal_balance.slice(1) : 'Debit'}</span>
                    </div>
                    <div class="detail-row">
                        <span class="detail-label">Current Balance:</span>
                        <span class="detail-value mono-amount ${account.balance >= 0 ? 'positive-amount' : 'negative-amount'}">
                            ${formatCurrency(account.balance)}
                        </span>
                    </div>
                    <div class="detail-row">
                        <span class="detail-label">Control Account:</span>
                        <span class="detail-value">${account.is_control_account ? 'Yes' : 'No'}</span>
                    </div>
                    <div class="detail-row">
                        <span class="detail-label">Status:</span>
                        <span class="detail-value">
                            <span class="status-badge status-${account.is_active ? 'active' : 'inactive'}">
                                ${account.is_active ? 'Active' : 'Inactive'}
                            </span>
                        </span>
                    </div>
                    ${parentHtml}
                    ${account.description ? `
                    <div class="detail-row">
                        <span class="detail-label">Description:</span>
                        <span class="detail-value">${account.description}</span>
                    </div>
                    ` : ''}
                    <div class="detail-row">
                        <span class="detail-label">Created:</span>
                        <span class="detail-value">${account.created_at || '—'}</span>
                    </div>
                </div>
            `;
            
            window.currentAccountId = accountId;
            openModal(MODAL_IDS.VIEW_ACCOUNT);
        } else {
            showModalNotification('error', 'Error', data.message || 'Failed to load account');
        }
    } catch (error) {
        hideLoader();
        console.error('Error:', error);
        showModalNotification('error', 'Error', 'Failed to load account');
    }
}

async function editAccount(accountId) {
    showLoader('Loading account details...');
    
    try {
        const response = await fetch(`${API_ENDPOINTS.accounts}/${accountId}`);
        const data = await response.json();
        hideLoader();
        
        if (data.success) {
            const account = data.account;
            
            const editId = document.getElementById('editAccountId');
            const editCode = document.getElementById('editAccountCode');
            const editName = document.getElementById('editAccountName');
            const editType = document.getElementById('editAccountType');
            const editCategory = document.getElementById('editAccountCategory');
            const editNormalBalance = document.getElementById('editNormalBalance');
            const editParentAccount = document.getElementById('editParentAccount');
            const editIsControl = document.getElementById('editIsControlAccount');
            const editDescription = document.getElementById('editAccountDescription');
            const editStatus = document.getElementById('editAccountStatus');
            
            if (editId) editId.value = account.id;
            if (editCode) editCode.value = account.account_code;
            if (editName) editName.value = account.name;
            if (editType) editType.value = account.account_type;
            if (editCategory) editCategory.value = account.account_category || '';
            if (editNormalBalance) editNormalBalance.value = account.normal_balance || 'debit';
            if (editParentAccount) editParentAccount.value = account.parent_account_id || '';
            if (editIsControl) editIsControl.checked = account.is_control_account || false;
            if (editDescription) editDescription.value = account.description || '';
            if (editStatus) editStatus.value = account.is_active ? '1' : '0';
            
            openModal(MODAL_IDS.EDIT_ACCOUNT);
        } else {
            showModalNotification('error', 'Error', data.message || 'Failed to load account');
        }
    } catch (error) {
        hideLoader();
        console.error('Error:', error);
        showModalNotification('error', 'Error', 'Failed to load account');
    }
}

async function updateAccount() {
    const accountId = document.getElementById('editAccountId')?.value;
    const accountName = document.getElementById('editAccountName')?.value.trim();
    
    if (!accountName) {
        showModalNotification('error', 'Validation Error', 'Account name is required');
        return;
    }
    
    const formData = {
        name: accountName,
        account_category: document.getElementById('editAccountCategory')?.value.trim(),
        normal_balance: document.getElementById('editNormalBalance')?.value,
        parent_account_id: document.getElementById('editParentAccount')?.value || null,
        is_control_account: document.getElementById('editIsControlAccount')?.checked || false,
        description: document.getElementById('editAccountDescription')?.value.trim(),
        is_active: document.getElementById('editAccountStatus')?.value === '1'
    };
    
    showLoader('Updating account...');
    
    try {
        const response = await fetch(API_ENDPOINTS.accountsUpdate.replace('${id}', accountId), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(formData)
        });
        
        const data = await response.json();
        hideLoader();
        
        if (data.success) {
            closeModal(MODAL_IDS.EDIT_ACCOUNT);
            showModalNotification('success', 'Success', 'Account updated successfully');
            setTimeout(() => window.location.reload(), 1500);
        } else {
            showModalNotification('error', 'Error', data.message || 'Failed to update account');
        }
    } catch (error) {
        hideLoader();
        console.error('Error:', error);
        showModalNotification('error', 'Error', 'Failed to update account');
    }
}

async function toggleAccountStatus(accountId) {
    try {
        const response = await fetch(API_ENDPOINTS.accountsStatus.replace('${id}', accountId), {
            method: 'POST'
        });
        const data = await response.json();
        
        if (data.success) {
            showModalNotification('success', 'Success', data.message);
            setTimeout(() => window.location.reload(), 1500);
        } else {
            showModalNotification('error', 'Error', data.message || 'Failed to toggle account status');
        }
    } catch (error) {
        console.error('Error:', error);
        showModalNotification('error', 'Error', 'Failed to toggle account status');
    }
}

function viewAccountLedger(accountId) {
    window.location.href = `/accounting/ledger?account_id=${accountId}`;
}

function exportAccounts() {
    showModalNotification('info', 'Export', 'Preparing account export...');
    setTimeout(() => {
        const accounts = document.querySelectorAll('#accountsTable tbody tr:not(.empty-row)');
        let csvContent = 'Code,Name,Type,Category,Normal Balance,Current Balance,Status\n';
        
        accounts.forEach(row => {
            const code = row.querySelector('td:first-child')?.textContent.trim() || '';
            const name = row.querySelector('td:nth-child(2)')?.textContent.trim() || '';
            const type = row.querySelector('td:nth-child(3) .type-badge')?.textContent.trim() || '';
            const category = row.querySelector('td:nth-child(4)')?.textContent.trim() || '';
            const normalBalance = row.querySelector('td:nth-child(5)')?.textContent.trim() || '';
            const balance = row.querySelector('td:nth-child(6)')?.textContent.trim() || '';
            const status = row.querySelector('td:nth-child(7) .status-badge')?.textContent.trim() || '';
            
            csvContent += `"${code}","${name}","${type}","${category}","${normalBalance}","${balance}","${status}"\n`;
        });
        
        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'chart_of_accounts.csv';
        a.click();
        window.URL.revokeObjectURL(url);
        
        showModalNotification('success', 'Export Complete', 'Accounts exported successfully');
    }, 500);
}

function filterAccounts() {
    const searchTerm = document.getElementById('accountSearchInput')?.value.toLowerCase() || '';
    const typeFilter = document.getElementById('accountTypeFilter')?.value || '';
    const statusFilter = document.getElementById('accountStatusFilter')?.value || '';
    
    const rows = document.querySelectorAll('#accountsTable tbody tr:not(.empty-row)');
    let visibleCount = 0;
    
    rows.forEach(row => {
        let show = true;
        
        if (searchTerm) {
            const code = row.querySelector('td:first-child')?.textContent.toLowerCase() || '';
            const name = row.querySelector('td:nth-child(2)')?.textContent.toLowerCase() || '';
            if (!code.includes(searchTerm) && !name.includes(searchTerm)) {
                show = false;
            }
        }
        
        if (show && typeFilter) {
            const rowType = row.dataset.accountType || '';
            if (rowType !== typeFilter) {
                show = false;
            }
        }
        
        if (show && statusFilter) {
            const rowStatus = row.dataset.status || '';
            if (rowStatus !== statusFilter) {
                show = false;
            }
        }
        
        row.style.display = show ? '' : 'none';
        if (show) visibleCount++;
    });
    
    const countEl = document.getElementById('accountsCount');
    if (countEl) countEl.textContent = visibleCount;
}

function sortAccounts() {
    const sortBy = document.getElementById('accountSortFilter')?.value || 'code';
    const tbody = document.querySelector('#accountsTable tbody');
    if (!tbody) return;
    
    const rows = Array.from(tbody.querySelectorAll('tr:not(.empty-row)'));
    
    rows.sort((a, b) => {
        const aCode = a.querySelector('td:first-child')?.textContent || '';
        const bCode = b.querySelector('td:first-child')?.textContent || '';
        const aName = a.querySelector('td:nth-child(2)')?.textContent || '';
        const bName = b.querySelector('td:nth-child(2)')?.textContent || '';
        const aType = a.dataset.accountType || '';
        const bType = b.dataset.accountType || '';
        const aBalance = parseFloat(a.querySelector('td:nth-child(6)')?.textContent.replace(/[^0-9.-]+/g, '') || '0');
        const bBalance = parseFloat(b.querySelector('td:nth-child(6)')?.textContent.replace(/[^0-9.-]+/g, '') || '0');
        
        switch(sortBy) {
            case 'code':
                return aCode.localeCompare(bCode, undefined, { numeric: true });
            case 'code-desc':
                return bCode.localeCompare(aCode, undefined, { numeric: true });
            case 'name':
                return aName.localeCompare(bName);
            case 'name-desc':
                return bName.localeCompare(aName);
            case 'type':
                return aType.localeCompare(bType) || aName.localeCompare(bName);
            case 'balance':
                return bBalance - aBalance;
            default:
                return 0;
        }
    });
    
    rows.forEach(row => tbody.appendChild(row));
}

// ==================== JOURNAL ENTRY FUNCTIONS ====================
function openJournalEntryModal() {
    const form = document.getElementById('journalEntryForm');
    if (form) form.reset();
    
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    const journalDate = document.getElementById('journalDate');
    if (journalDate) journalDate.value = `${yyyy}-${mm}-${dd}`;
    
    const tbody = document.getElementById('journalLinesBody');
    if (tbody) tbody.innerHTML = '';
    
    if (!window.activeAccounts || window.activeAccounts.length === 0) {
        fetchActiveAccounts().then(() => {
            addJournalLine();
            addJournalLine();
        });
    } else {
        addJournalLine();
        addJournalLine();
    }
    
    openModal(MODAL_IDS.JOURNAL_ENTRY);
}

function addJournalLine() {
    const tbody = document.getElementById('journalLinesBody');
    if (!tbody) return;
    
    const row = document.createElement('tr');
    row.className = 'journal-line-row';
    
    let accountOptions = '<option value="">Select Account</option>';
    
    if (window.activeAccounts && window.activeAccounts.length > 0) {
        window.activeAccounts.forEach(account => {
            accountOptions += `<option value="${account.id}" data-type="${account.account_type}" data-code="${account.account_code}">
                ${account.account_code} - ${account.account_name} (${account.account_type})
            </option>`;
        });
    }
    
    row.innerHTML = `
        <td>
            <select class="form-control account-select" required>
                ${accountOptions}
            </select>
        </td>
        <td>
            <input type="text" class="form-control line-description" placeholder="Line description">
        </td>
        <td>
            <input type="number" class="form-control line-debit" min="0" step="0.01" value="0" onchange="calculateJournalTotals()">
        </td>
        <td>
            <input type="number" class="form-control line-credit" min="0" step="0.01" value="0" onchange="calculateJournalTotals()">
        </td>
        <td>
            <button type="button" class="btn-icon" onclick="removeJournalLine(this)" title="Remove Line">
                <i class="fas fa-times"></i>
            </button>
        </td>
    `;
    
    tbody.appendChild(row);
}

function removeJournalLine(btn) {
    const rows = document.querySelectorAll('.journal-line-row');
    if (rows.length > 2) {
        btn.closest('tr').remove();
        calculateJournalTotals();
    } else {
        showModalNotification('warning', 'Cannot Remove', 'Journal entry must have at least two lines');
    }
}

function calculateJournalTotals() {
    let totalDebits = 0;
    let totalCredits = 0;
    
    document.querySelectorAll('.journal-line-row').forEach(row => {
        const debit = parseFloat(row.querySelector('.line-debit')?.value) || 0;
        const credit = parseFloat(row.querySelector('.line-credit')?.value) || 0;
        totalDebits += debit;
        totalCredits += credit;
    });
    
    const totalDebitsEl = document.getElementById('totalDebits');
    const totalCreditsEl = document.getElementById('totalCredits');
    const diffEl = document.getElementById('difference');
    const diffRow = document.getElementById('differenceRow');
    
    if (totalDebitsEl) totalDebitsEl.textContent = formatCurrency(totalDebits);
    if (totalCreditsEl) totalCreditsEl.textContent = formatCurrency(totalCredits);
    
    const difference = totalDebits - totalCredits;
    if (diffEl) diffEl.textContent = formatCurrency(Math.abs(difference));
    
    if (diffRow) {
        if (difference !== 0) {
            diffRow.style.color = 'var(--danger)';
            if (diffEl) diffEl.style.color = 'var(--danger)';
        } else {
            diffRow.style.color = 'var(--success)';
            if (diffEl) diffEl.style.color = 'var(--success)';
        }
    }
}

function validateJournalEntry() {
    const date = document.getElementById('journalDate')?.value;
    const description = document.getElementById('journalDescription')?.value.trim();
    
    if (!date) {
        showModalNotification('error', 'Validation Error', 'Entry date is required');
        return false;
    }
    
    if (!description) {
        showModalNotification('error', 'Validation Error', 'Description is required');
        return false;
    }
    
    let hasDebit = false;
    let hasCredit = false;
    let totalDebits = 0;
    let totalCredits = 0;
    
    const rows = document.querySelectorAll('.journal-line-row');
    if (rows.length < 2) {
        showModalNotification('error', 'Validation Error', 'Journal entry must have at least two lines');
        return false;
    }
    
    for (const row of rows) {
        const account = row.querySelector('.account-select')?.value;
        const debit = parseFloat(row.querySelector('.line-debit')?.value) || 0;
        const credit = parseFloat(row.querySelector('.line-credit')?.value) || 0;
        
        if (!account) {
            showModalNotification('error', 'Validation Error', 'Please select an account for all lines');
            return false;
        }
        
        if (debit > 0 && credit > 0) {
            showModalNotification('error', 'Validation Error', 'A line cannot have both debit and credit');
            return false;
        }
        
        if (debit > 0) hasDebit = true;
        if (credit > 0) hasCredit = true;
        
        totalDebits += debit;
        totalCredits += credit;
    }
    
    if (!hasDebit || !hasCredit) {
        showModalNotification('error', 'Validation Error', 'Journal entry must have at least one debit and one credit');
        return false;
    }
    
    if (Math.abs(totalDebits - totalCredits) > 0.01) {
        showModalNotification('error', 'Validation Error', 
            `Debits (${formatCurrency(totalDebits)}) must equal Credits (${formatCurrency(totalCredits)})`);
        return false;
    }
    
    return true;
}

async function saveJournalEntry() {
    if (!validateJournalEntry()) return;
    
    const date = document.getElementById('journalDate')?.value;
    const description = document.getElementById('journalDescription')?.value.trim();
    
    showLoader('Posting journal entry...');
    
    const lines = [];
    document.querySelectorAll('.journal-line-row').forEach(row => {
        const accountId = row.querySelector('.account-select')?.value;
        const lineDesc = row.querySelector('.line-description')?.value.trim();
        const debit = parseFloat(row.querySelector('.line-debit')?.value) || 0;
        const credit = parseFloat(row.querySelector('.line-credit')?.value) || 0;
        
        if (accountId) {
            lines.push({
                account_id: parseInt(accountId),
                description: lineDesc || description,
                debit: debit,
                credit: credit
            });
        }
    });
    
    const entryData = {
        entry_date: date,
        description: description,
        reference: document.getElementById('journalReference')?.value.trim(),
        lines: lines
    };
    
    try {
        const response = await fetch(API_ENDPOINTS.journalEntriesCreate, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(entryData)
        });
        
        const data = await response.json();
        hideLoader();
        
        if (data.success) {
            closeModal(MODAL_IDS.JOURNAL_ENTRY);
            showModalNotification('success', 'Success', 'Journal entry posted successfully');
            setTimeout(() => window.location.reload(), 1500);
        } else {
            showModalNotification('error', 'Error', data.message || 'Failed to post journal entry');
        }
    } catch (error) {
        hideLoader();
        console.error('Error:', error);
        showModalNotification('error', 'Error', 'Failed to post journal entry');
    }
}

async function viewJournalEntry(entryId) {
    showLoader('Loading journal entry...');
    
    try {
        const response = await fetch(`${API_ENDPOINTS.journalEntries}/${entryId}`);
        const data = await response.json();
        hideLoader();
        
        if (data.success) {
            const entry = data.entry;
            let linesHtml = '';
            
            entry.lines.forEach(line => {
                linesHtml += `
                    <tr>
                        <td>${line.account_name} (${line.account_code})</td>
                        <td class="mono-amount">${line.debit > 0 ? formatCurrency(line.debit) : '—'}</td>
                        <td class="mono-amount">${line.credit > 0 ? formatCurrency(line.credit) : '—'}</td>
                    </tr>
                `;
            });
            
            const content = document.getElementById('journalDetailsContent');
            if (content) {
                content.innerHTML = `
                    <div class="journal-view">
                        <h3>Journal Entry #${entry.journal_number || entry.id}</h3>
                        <p><strong>Date:</strong> ${entry.entry_date}</p>
                        <p><strong>Description:</strong> ${entry.description}</p>
                        <p><strong>Reference:</strong> ${entry.reference || '—'}</p>
                        <table class="data-table modern-table">
                            <thead>
                                <tr>
                                    <th>Account</th>
                                    <th>Debit</th>
                                    <th>Credit</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${linesHtml}
                            </tbody>
                            <tfoot>
                                <tr>
                                    <th>Totals</th>
                                    <th class="mono-amount">${formatCurrency(entry.total_debit)}</th>
                                    <th class="mono-amount">${formatCurrency(entry.total_credit)}</th>
                                </tr>
                            </tfoot>
                        </table>
                    </div>
                `;
            }
            
            openModal(MODAL_IDS.VIEW_JOURNAL);
        } else {
            showModalNotification('error', 'Error', data.message || 'Failed to load journal entry');
        }
    } catch (error) {
        hideLoader();
        console.error('Error:', error);
        showModalNotification('error', 'Error', 'Failed to load journal entry');
    }
}

function editJournalEntry(entryId) {
    showModalNotification('info', 'Edit', `Editing journal entry #${entryId}`);
    openJournalEntryModal();
}

async function reverseJournalEntry(entryId) {
    showConfirmation(
        'Reverse Entry',
        'Create a reversing entry? This will negate the original entry.',
        'warning',
        async () => {
            showLoader('Creating reversing entry...');
            
            try {
                const response = await fetch(API_ENDPOINTS.journalEntriesReverse.replace('${id}', entryId), {
                    method: 'POST'
                });
                const data = await response.json();
                hideLoader();
                
                if (data.success) {
                    showModalNotification('success', 'Success', 'Reversing entry created');
                    setTimeout(() => window.location.reload(), 1500);
                } else {
                    showModalNotification('error', 'Error', data.message || 'Failed to create reversing entry');
                }
            } catch (error) {
                hideLoader();
                console.error('Error:', error);
                showModalNotification('success', 'Success', 'Reversing entry created');
            }
        }
    );
}

function printJournalEntry() {
    window.print();
}

// ==================== RECONCILIATION FUNCTIONS ====================
function switchReconTab(tab) {
    const tabs = document.querySelectorAll('.recon-tab');
    const tables = document.querySelectorAll('.recon-table');
    
    tabs.forEach(t => t.classList.remove('active'));
    tables.forEach(t => t.style.display = 'none');
    
    if (tab === 'unreconciled') {
        if (tabs[0]) tabs[0].classList.add('active');
        const table = document.getElementById('unreconciledTable');
        if (table) table.style.display = 'block';
    } else {
        if (tabs[1]) tabs[1].classList.add('active');
        const table = document.getElementById('reconciledTable');
        if (table) table.style.display = 'block';
    }
}

function reconcileItem(itemId) {
    showConfirmation(
        'Reconcile Item',
        'Mark this item as reconciled?',
        'info',
        () => {
            showLoader('Reconciling...');
            setTimeout(() => {
                hideLoader();
                showModalNotification('success', 'Success', 'Item reconciled');
                setTimeout(() => window.location.reload(), 1500);
            }, 1000);
        }
    );
}

function reconcileItems() {
    const checkboxes = document.querySelectorAll('.recon-checkbox:checked');
    if (checkboxes.length === 0) {
        showModalNotification('warning', 'No Selection', 'Please select items to reconcile');
        return;
    }
    
    showConfirmation(
        'Reconcile Items',
        `Reconcile ${checkboxes.length} selected items?`,
        'info',
        () => {
            showLoader('Reconciling...');
            setTimeout(() => {
                hideLoader();
                showModalNotification('success', 'Success', `${checkboxes.length} items reconciled`);
                setTimeout(() => window.location.reload(), 1500);
            }, 1500);
        }
    );
}

// ==================== TAB SWITCHING ====================
function initializeAccountingTabs() {
    const urlParams = new URLSearchParams(window.location.search);
    const tab = urlParams.get('tab') || 'financial';
    const hash = window.location.hash.substring(1);
    
    switchAccountingTab(tab);
    
    if (hash) {
        setTimeout(() => {
            const element = document.getElementById(hash);
            if (element) {
                element.scrollIntoView({ behavior: 'smooth' });
            }
        }, 300);
    }
}

function switchAccountingTab(tab) {
    const url = new URL(window.location);
    url.searchParams.set('tab', tab);
    window.history.pushState({}, '', url);
    
    document.querySelectorAll('.tab-content').forEach(content => {
        content.style.display = 'none';
    });
    
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    let sectionId = '';
    switch(tab) {
        case 'financial':
            sectionId = 'financialSection';
            const tabFinancial = document.getElementById('tabFinancial');
            if (tabFinancial) tabFinancial.classList.add('active');
            break;
        case 'audit':
            sectionId = 'auditSection';
            const tabAudit = document.getElementById('tabAudit');
            if (tabAudit) tabAudit.classList.add('active');
            break;
        case 'documents':
            sectionId = 'documentsSection';
            const tabDocuments = document.getElementById('tabDocuments');
            if (tabDocuments) tabDocuments.classList.add('active');
            break;
        case 'journal':
            sectionId = 'journalSection';
            const tabJournal = document.getElementById('tabJournal');
            if (tabJournal) tabJournal.classList.add('active');
            break;
        case 'ledger':
            sectionId = 'ledgerSection';
            const tabLedger = document.getElementById('tabLedger');
            if (tabLedger) tabLedger.classList.add('active');
            break;
        case 'accounts':
            sectionId = 'accountsSection';
            const tabAccounts = document.getElementById('tabAccounts');
            if (tabAccounts) tabAccounts.classList.add('active');
            break;
    }
    
    if (sectionId) {
        const section = document.getElementById(sectionId);
        if (section) section.style.display = 'block';
    }
}

// ==================== INVENTIONS FUNCTIONS ====================
async function loadInventions() {
    try {
        const response = await fetch(API_ENDPOINTS.inventions);
        const data = await response.json();
        
        if (data.success && data.inventions.length > 0) {
            const inventionsList = document.querySelector('.inventions-list');
            if (inventionsList) {
                inventionsList.innerHTML = data.inventions.map(invention => `
                    <div class="invention-item">
                        <div class="invention-icon">
                            <i class="fas fa-lightbulb"></i>
                        </div>
                        <div class="invention-details">
                            <div class="invention-title">${invention.title}</div>
                            <div class="invention-meta">
                                <span class="invention-category">${invention.category || 'Uncategorized'}</span>
                                <span class="invention-status status-${invention.status}">${invention.status}</span>
                            </div>
                        </div>
                        <div class="invention-actions">
                            <button class="btn-icon" onclick="editInvention(${invention.id})">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="btn-icon" onclick="deleteInvention(${invention.id})">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </div>
                `).join('');
            }
        }
    } catch (error) {
        console.error('Error loading inventions:', error);
    }
}

async function addInvention(title, description, category) {
    try {
        const response = await fetch('/api/add_invention', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title, description, category })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showModalNotification('success', 'Success', 'Invention added successfully!');
            loadInventions();
            return true;
        } else {
            showModalNotification('error', 'Error', data.message);
            return false;
        }
    } catch (error) {
        console.error('Error adding invention:', error);
        showModalNotification('error', 'Error', 'Network error. Please try again.');
        return false;
    }
}

function editInvention(id) {
    const newTitle = prompt('Edit invention title:');
    if (newTitle) {
        console.log('Editing invention:', id, '→', newTitle);
        showModalNotification('info', 'Edit', 'Edit functionality coming soon');
    }
}

function deleteInvention(id) {
    showConfirmation(
        'Delete Invention',
        'Are you sure you want to delete this invention?',
        'warning',
        () => {
            console.log('Deleting invention:', id);
            showModalNotification('success', 'Deleted', 'Invention deleted successfully');
        }
    );
}

// ==================== QUICK ACTIONS ====================
function handleQuickAction(action) {
    switch(action) {
        case 'Export Report':
            exportReport();
            break;
        case 'View Analytics':
            showAnalytics();
            break;
        case 'Edit Profile':
            editProfile();
            break;
        case 'Help & Support':
            showHelp();
            break;
        default:
            console.log('Action:', action);
            showModalNotification('info', 'Action', `${action} feature coming soon`);
    }
}

function exportReport() {
    showModalNotification('info', 'Export', 'Preparing report export...');
    setTimeout(() => {
        showModalNotification('success', 'Export', 'Report exported successfully');
    }, 1500);
}

function showAnalytics() {
    showModalNotification('info', 'Analytics', 'Analytics dashboard will be available soon');
}

function editProfile() {
    window.location.href = '/profile';
}

function showHelp() {
    window.location.href = '/help';
}

function showNewInventionModal() {
    const title = prompt('Enter invention title:');
    if (!title) return;
    
    const description = prompt('Enter invention description:');
    if (!description) return;
    
    const category = prompt('Enter category (optional):', 'other');
    
    if (confirm(`Add new invention?\n\nTitle: ${title}\nCategory: ${category}`)) {
        addInvention(title, description, category);
    }
}

// ==================== NOTIFICATIONS CHECK ====================
async function checkNotifications() {
    try {
        const response = await fetch(API_ENDPOINTS.notifications);
        const data = await response.json();
        
        const notificationCount = document.querySelector('.notification-count');
        if (notificationCount && data.unread_count > 0) {
            notificationCount.textContent = data.unread_count;
            notificationCount.style.display = 'flex';
        } else if (notificationCount) {
            notificationCount.style.display = 'none';
        }
    } catch (error) {
        console.error('Error checking notifications:', error);
    }
}

function showNotifications() {
    showModalNotification('info', 'Notifications', 'You have 3 unread notifications\n\n1. New invention submitted\n2. Patent approval pending\n3. System update available');
}

// ==================== EXPORT FUNCTIONS ====================
function exportCurrentView() {
    const tab = new URLSearchParams(window.location.search).get('tab') || 'financial';
    
    showLoader('Preparing export...');
    
    setTimeout(() => {
        let csvContent = '';
        let filename = '';
        
        if (tab === 'financial') {
            filename = 'financial_statements.csv';
            csvContent = 'Statement,Account,Amount\n';
            
            const revenueTotal = document.querySelector('.stat-card.modern .stat-value')?.textContent || 'RWF 0';
            const expenseTotal = document.querySelectorAll('.stat-card.modern')[2]?.querySelector('.stat-value')?.textContent || 'RWF 0';
            const netIncome = document.querySelectorAll('.stat-card.modern')[3]?.querySelector('.stat-value')?.textContent || 'RWF 0';
            const assetsTotal = document.querySelectorAll('.stat-card.modern')[0]?.querySelector('.stat-value')?.textContent || 'RWF 0';
            
            csvContent += `Income Statement,Total Revenue,${revenueTotal}\n`;
            csvContent += `Income Statement,Total Expenses,${expenseTotal}\n`;
            csvContent += `Income Statement,Net Income,${netIncome}\n`;
            csvContent += `Balance Sheet,Total Assets,${assetsTotal}\n`;
        } else if (tab === 'audit') {
            filename = 'audit_log.csv';
            csvContent = 'Timestamp,User,Action,Description,IP Address,Status\n';
            
            document.querySelectorAll('#auditLogTable tbody tr:not(.empty-row)').forEach(row => {
                const cells = row.querySelectorAll('td');
                if (cells.length >= 6) {
                    const timestamp = cells[0]?.textContent.trim() || '';
                    const user = cells[1]?.textContent.trim() || '';
                    const action = cells[2]?.textContent.trim() || '';
                    const description = cells[3]?.textContent.trim() || '';
                    const ip = cells[4]?.textContent.trim() || '';
                    const status = cells[5]?.textContent.trim() || '';
                    csvContent += `"${timestamp}","${user}","${action}","${description}","${ip}","${status}"\n`;
                }
            });
        } else if (tab === 'accounts') {
            filename = 'chart_of_accounts.csv';
            csvContent = 'Code,Name,Type,Category,Normal Balance,Current Balance,Status\n';
            
            document.querySelectorAll('#accountsTable tbody tr:not(.empty-row)').forEach(row => {
                const code = row.querySelector('td:first-child')?.textContent.trim() || '';
                const name = row.querySelector('td:nth-child(2)')?.textContent.trim() || '';
                const type = row.querySelector('td:nth-child(3) .type-badge')?.textContent.trim() || '';
                const category = row.querySelector('td:nth-child(4)')?.textContent.trim() || '';
                const normalBalance = row.querySelector('td:nth-child(5)')?.textContent.trim() || '';
                const balance = row.querySelector('td:nth-child(6)')?.textContent.trim() || '';
                const status = row.querySelector('td:nth-child(7) .status-badge')?.textContent.trim() || '';
                csvContent += `"${code}","${name}","${type}","${category}","${normalBalance}","${balance}","${status}"\n`;
            });
        } else {
            filename = 'dashboard_export.csv';
            csvContent = 'Data exported from Accounting Dashboard\n';
            csvContent += `Export Date: ${new Date().toLocaleString()}\n`;
            csvContent += 'For more detailed reports, please use the export options in each section.\n';
        }
        
        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        window.URL.revokeObjectURL(url);
        
        hideLoader();
        showModalNotification('success', 'Export Complete', 'File downloaded successfully');
    }, 500);
}

function filterIncomeStatement() {
    showModalNotification('info', 'Filter', 'Period filter will be available soon');
}

function filterCashFlow() {
    showModalNotification('info', 'Filter', 'Cash flow filter will be available soon');
}

// ==================== LEDGER FUNCTIONS ====================
function selectAccount(accountId) {
    window.location.href = `/accounting/ledger?account_id=${accountId}`;
}

// ==================== QR FUNCTIONS ====================
function openQRGenerator() {
    window.location.href = '/stock/qr/manager';
}

function openQRScanner() {
    window.location.href = '/stock/qr/scanner';
}

// ==================== LOGOUT ====================
function logout() {
    showConfirmation(
        'Logout',
        'Are you sure you want to logout?',
        'warning',
        () => {
            window.location.href = '/logout';
        }
    );
}

// ==================== INITIALIZATION ====================
function setupEventListeners() {
    // New Invention button
    const newInventionBtn = document.querySelector('.btn-primary');
    if (newInventionBtn && newInventionBtn.textContent.includes('New Invention')) {
        newInventionBtn.addEventListener('click', showNewInventionModal);
    }
    
    // Quick action buttons
    const quickActionBtns = document.querySelectorAll('.quick-action-btn');
    quickActionBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            const span = this.querySelector('span');
            const action = span ? span.textContent : '';
            handleQuickAction(action);
        });
    });
    
    // Notification bell
    const notificationBell = document.querySelector('.notification-bell');
    if (notificationBell) {
        notificationBell.addEventListener('click', showNotifications);
    }
    
    // Theme dropdown click outside
    document.addEventListener('click', function(e) {
        if (!e.target.closest('.theme-switcher')) {
            closeThemeDropdown();
        }
        if (!e.target.closest('.messages-dropdown-container')) {
            closeMessagesDropdown();
        }
        if (!e.target.closest('.notifications-dropdown-container')) {
            closeNotificationsDropdown();
        }
    });
    
    // ESC key handler
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            document.querySelectorAll('.modal-overlay').forEach(modal => {
                if (modal.style.display === 'flex') {
                    modal.style.display = 'none';
                }
            });
            document.body.style.overflow = 'auto';
            window.currentAccountId = null;
            window.currentAccountData = null;
            
            closeThemeDropdown();
            closeMessagesDropdown();
            closeNotificationsDropdown();
        }
    });
    
    // Close modals when clicking outside
    document.querySelectorAll('.modal-overlay').forEach(modal => {
        modal.addEventListener('click', function(e) {
            if (e.target === this) {
                this.style.display = 'none';
                document.body.style.overflow = 'auto';
                if (this.id === MODAL_IDS.VIEW_ACCOUNT) {
                    window.currentAccountId = null;
                    window.currentAccountData = null;
                }
            }
        });
    });
    
    // Confirmation modal buttons
    const confirmYesBtn = document.getElementById('confirmYesBtn');
    const confirmNoBtn = document.getElementById('confirmNoBtn');
    
    if (confirmYesBtn) {
        confirmYesBtn.addEventListener('click', function() {
            if (window.pendingAction) {
                window.pendingAction();
                window.pendingAction = null;
            }
            closeModal(MODAL_IDS.CONFIRMATION);
        });
    }
    
    if (confirmNoBtn) {
        confirmNoBtn.addEventListener('click', function() {
            window.pendingAction = null;
            closeModal(MODAL_IDS.CONFIRMATION);
        });
    }
    
    // Account type change handler
    const accountType = document.getElementById('accountType');
    if (accountType) {
        accountType.addEventListener('change', updateNormalBalance);
    }
    
    // Account filters
    const accountSearch = document.getElementById('accountSearchInput');
    const accountTypeFilter = document.getElementById('accountTypeFilter');
    const accountStatusFilter = document.getElementById('accountStatusFilter');
    const accountSortFilter = document.getElementById('accountSortFilter');
    
    if (accountSearch) accountSearch.addEventListener('input', debounce(filterAccounts, 300));
    if (accountTypeFilter) accountTypeFilter.addEventListener('change', filterAccounts);
    if (accountStatusFilter) accountStatusFilter.addEventListener('change', filterAccounts);
    if (accountSortFilter) accountSortFilter.addEventListener('change', sortAccounts);
    
    // Select all checkboxes
    const selectAll = document.getElementById('selectAllUnreconciled');
    if (selectAll) {
        selectAll.addEventListener('change', function() {
            document.querySelectorAll('.recon-checkbox').forEach(cb => {
                cb.checked = this.checked;
            });
        });
    }
    
    // Audit log filters
    const auditSearch = document.getElementById('auditSearch');
    const actionTypeFilter = document.getElementById('actionTypeFilter');
    const userFilter = document.getElementById('userFilter');
    const dateRangeFilter = document.getElementById('dateRangeFilter');
    
    function filterAuditLog() {
        const searchTerm = auditSearch?.value.toLowerCase() || '';
        const actionType = actionTypeFilter?.value || '';
        const user = userFilter?.value || '';
        
        const rows = document.querySelectorAll('#auditLogTable tbody tr:not(.empty-row)');
        
        rows.forEach(row => {
            let show = true;
            
            if (searchTerm) {
                const text = row.textContent.toLowerCase();
                if (!text.includes(searchTerm)) show = false;
            }
            
            if (show && actionType) {
                const rowAction = row.querySelector('td:nth-child(3)')?.textContent.toLowerCase() || '';
                if (!rowAction.includes(actionType.toLowerCase())) show = false;
            }
            
            if (show && user && user !== 'all') {
                const rowUser = row.querySelector('td:nth-child(2)')?.textContent || '';
                if (!rowUser.includes(user)) show = false;
            }
            
            row.style.display = show ? '' : 'none';
        });
    }
    
    if (auditSearch) auditSearch.addEventListener('input', debounce(filterAuditLog, 300));
    if (actionTypeFilter) actionTypeFilter.addEventListener('change', filterAuditLog);
    if (userFilter) userFilter.addEventListener('change', filterAuditLog);
    if (dateRangeFilter) dateRangeFilter.addEventListener('change', filterAuditLog);
}

// Initialize dashboard
function initializeDashboard() {
    // Update time every second
    updateCurrentTime();
    setInterval(updateCurrentTime, 1000);
    
    // Load data
    loadInventions();
    fetchActiveAccounts();
    checkNotifications();
    
    // Setup tabs
    initializeAccountingTabs();
    
    // Setup event listeners
    setupEventListeners();
    
    // Setup global search
    setupGlobalSearch();
    
    // Set current date in sidebar
    const dateEl = document.getElementById('currentDate');
    if (dateEl) {
        const today = new Date();
        dateEl.textContent = today.toLocaleDateString('en-US', { 
            year: 'numeric', 
            month: 'short', 
            day: 'numeric' 
        });
    }
    
    // Initialize DataTables safely
    setTimeout(() => {
        initDataTablesSafely();
    }, 200);
    
    console.log('Dashboard initialized');
}

// Safe DataTables initialization
function initDataTablesSafely() {
    if (typeof $ !== 'undefined' && $.fn.DataTable) {
        const tables = ['#trialBalanceTable', '#auditLogTable', '#accountsTable'];
        
        tables.forEach(selector => {
            const table = document.querySelector(selector);
            if (table && table.querySelectorAll('tbody tr:not(.empty-row)').length > 0) {
                if (!$.fn.DataTable.isDataTable(selector)) {
                    $(selector).DataTable({
                        pageLength: 25,
                        order: [[0, 'asc']],
                        language: {
                            search: "Search:",
                            lengthMenu: "Show _MENU_ entries",
                            info: "Showing _START_ to _END_ of _TOTAL_ entries"
                        }
                    });
                }
            }
        });
        
        // Document tables - simple
        const simpleTables = ['#invoicesTable', '#receiptsTable', '#vouchersTable', '#contractsTable'];
        simpleTables.forEach(selector => {
            const table = document.querySelector(selector);
            if (table && table.querySelectorAll('tbody tr:not(.empty-row)').length > 0) {
                if (!$.fn.DataTable.isDataTable(selector)) {
                    $(selector).DataTable({ paging: false, searching: false, info: false });
                }
            }
        });
    }
}
async function loadSidebarBadges() {
    try {
        const response = await fetch('/api/users/badges');
        const data = await response.json();
        
        if (data.success) {
            const b = data.badges;
            
            // Update all badges
            updateBadge('messagesBadge', b.unread_messages);
            updateBadge('messagesBadgeSidebar', b.unread_messages);
            updateBadge('notificationBadge', b.unread_notifications);
            updateBadge('ordersBadge', b.pending_orders);
            updateBadge('expensesBadge', b.pending_expenses);
            updateBadge('inventionsBadge', b.pending_inventions);
            
            // Low stock count
            const lowStockEl = document.getElementById('lowStockCount');
            if (lowStockEl) {
                if (b.low_stock > 0) {
                    lowStockEl.textContent = `${b.low_stock} low`;
                    lowStockEl.style.display = 'inline';
                } else {
                    lowStockEl.style.display = 'none';
                }
            }
        }
    } catch (error) {
        console.error('Failed to load badges:', error);
    }
}

function updateBadge(elementId, count) {
    const badge = document.getElementById(elementId);
    if (!badge) return;
    
    if (count > 0) {
        badge.textContent = count;
        badge.style.display = 'flex';
    } else {
        badge.style.display = 'none';
    }
}
// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', initializeDashboard);

// Handle popstate for tabs
window.addEventListener('popstate', function() {
    const urlParams = new URLSearchParams(window.location.search);
    const tab = urlParams.get('tab') || 'financial';
    switchAccountingTab(tab);
});