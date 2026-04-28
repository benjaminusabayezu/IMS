// static/js/stock.js

// Global stock variables
let currentStockId = 0;
let currentUserId = 0;

// Initialize when document is ready
$(document).ready(function() {
    // Get user info from global variables or data attributes
    currentUserId = window.currentUserId || $('#user-id').data('value') || 0;
    
    // Initialize DataTables if available
    initDataTables();
    
    // Initialize modals and event handlers
    initModals();
    
    // Initialize form validations
    initFormValidations();
});

// Initialize DataTables
function initDataTables() {
    try {
        // Items table
        if ($('#itemsTable').length) {
            $('#itemsTable').DataTable({
                "pageLength": 25,
                "order": [[0, 'desc']],
                "language": {
                    "search": "Search items:",
                    "lengthMenu": "Show _MENU_ items per page",
                    "info": "Showing _START_ to _END_ of _TOTAL_ items"
                },
                "responsive": true,
                "autoWidth": false,
                "dom": '<"top"lf>rt<"bottom"ip><"clear">'
            });
        }
        
        // Transactions table
        if ($('#transactionsTable').length) {
            $('#transactionsTable').DataTable({
                "pageLength": 25,
                "order": [[0, 'desc']],
                "language": {
                    "search": "Search transactions:",
                    "lengthMenu": "Show _MENU_ transactions per page",
                    "info": "Showing _START_ to _END_ of _TOTAL_ transactions"
                },
                "responsive": true,
                "autoWidth": false,
                "dom": '<"top"lf>rt<"bottom"ip><"clear">'
            });
        }
        
        // Stocks table
        if ($('#stocksTable').length) {
            $('#stocksTable').DataTable({
                "pageLength": 25,
                "order": [[0, 'desc']],
                "language": {
                    "search": "Search stocks:",
                    "lengthMenu": "Show _MENU_ stocks per page",
                    "info": "Showing _START_ to _END_ of _TOTAL_ stocks"
                },
                "responsive": true,
                "autoWidth": false,
                "dom": '<"top"lf>rt<"bottom"ip><"clear">'
            });
        }
        
    } catch (error) {
        console.error('DataTables initialization error:', error);
    }
}

// Initialize modals
function initModals() {
    // Close modal when clicking outside
    $('.modal-overlay').on('click', function(e) {
        if (e.target === this) {
            $(this).hide();
        }
    });
    
    // Prevent modal clicks from closing modal
    $('.modal').on('click', function(e) {
        e.stopPropagation();
    });
    
    // Close modal with escape key
    $(document).on('keydown', function(e) {
        if (e.key === 'Escape') {
            $('.modal-overlay').hide();
        }
    });
    
    // Initialize tab switching
    $('.tab-link').on('click', function() {
        const tabName = $(this).data('tab');
        switchTab(tabName, this);
    });
    
    // Initialize batch rows
    initBatchRows();
}

// Initialize form validations
function initFormValidations() {
    // Real-time validation for required fields
    $('input[required], select[required], textarea[required]').on('blur', function() {
        validateField($(this));
    });
    
    // Numeric field validation
    $('input[type="number"]').on('input', function() {
        const min = $(this).attr('min');
        const max = $(this).attr('max');
        const value = parseFloat($(this).val());
        
        if (min && value < parseFloat(min)) {
            $(this).val(min);
        }
        if (max && value > parseFloat(max)) {
            $(this).val(max);
        }
    });
}

// Initialize batch rows
function initBatchRows() {
    // Add initial batch row if batchRows exists and is empty
    if ($('#batchRows').length && $('#batchRows').children().length === 0) {
        addBatchRow();
    }
}

// Modal functions
function openModal(modalId) {
    $('#' + modalId).show();
}

function closeModal(modalId) {
    $('#' + modalId).hide();
}

function openCreateStockModal() {
    openModal('createStockModal');
}

function openAddItemsModal(stockId = 0) {
    // Set stock selection if stockId is provided
    if (stockId > 0) {
        $('#stockSelect').val(stockId);
        $('#batchStockSelect').val(stockId);
    }
    
    // Load categories and stocks
    loadCategories();
    loadStocksForSelection();
    openModal('addItemsModal');
}

function openTransactionModal() {
    console.log('Opening transaction modal...');
    
    // Reset form
    $('#transactionForm')[0].reset();
    
    // Load data
    Promise.all([
        loadItemsForTransaction(),
        loadStocksForTransaction()
    ]).then(() => {
        openModal('transactionModal');
    }).catch(error => {
        console.error('Error loading transaction data:', error);
        openModal('transactionModal');
    });
}

function openReviewModal() {
    openModal('reviewModal');
}

function openEditStockModal(stockId) {
    if (!stockId) return;
    
    // Fetch stock data and open edit modal
    fetch(`/api/stock/${stockId}`)
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                // Populate form fields
                $('#editStockForm input[name="stock_name"]').val(data.stock.stock_name);
                $('#editStockForm select[name="stock_term"]').val(data.stock.term);
                $('#editStockForm select[name="status"]').val(data.stock.status);
                $('#editStockForm textarea[name="description"]').val(data.stock.description);
                $('#editStockForm input[name="stock_id"]').val(stockId);
                
                openModal('editStockModal');
            } else {
                showNotification('Error', data.message, 'error');
            }
        })
        .catch(error => {
            console.error('Error loading stock:', error);
            showNotification('Error', 'Failed to load stock data', 'error');
        });
}

function openEditItemModal(itemId) {
    if (!itemId) return;
    
    // Fetch item data
    fetch(`/api/stock/item/${itemId}`)
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                // Populate form fields
                $('#editItemForm input[name="item_name"]').val(data.item.item_name);
                $('#editItemForm input[name="category"]').val(data.item.category);
                $('#editItemForm input[name="current_quantity"]').val(data.item.current_quantity);
                $('#editItemForm select[name="unit"]').val(data.item.unit);
                $('#editItemForm input[name="unit_price"]').val(data.item.unit_price);
                $('#editItemForm input[name="reorder_level"]').val(data.item.reorder_level);
                $('#editItemForm select[name="status"]').val(data.item.status);
                $('#editItemForm textarea[name="description"]').val(data.item.description);
                $('#editItemForm input[name="item_id"]').val(itemId);
                
                openModal('editItemModal');
            } else {
                showNotification('Error', data.message, 'error');
            }
        })
        .catch(error => {
            console.error('Error loading item:', error);
            showNotification('Error', 'Failed to load item data', 'error');
        });
}

// Tab switching
function switchTab(tabName, element) {
    // Remove active class from all tabs
    $('.tab-link').removeClass('active');
    $('.tab-content').removeClass('active');
    
    // Activate selected tab
    $(element).addClass('active');
    $('#' + tabName + 'Tab').addClass('active');
}

// Batch item rows
function addBatchRow() {
    const batchRows = $('#batchRows');
    const rowCount = batchRows.children().length;
    const rowId = 'row_' + (rowCount + 1);
    
    const row = $(`
        <div class="batch-row" id="${rowId}">
            <input type="text" class="form-input" name="batch_items[${rowCount}][item_name]" placeholder="Item Name" required>
            <input type="text" class="form-input" name="batch_items[${rowCount}][category]" placeholder="Category">
            <input type="number" class="form-input" name="batch_items[${rowCount}][initial_quantity]" placeholder="Qty" min="1" required>
            <select class="form-select" name="batch_items[${rowCount}][unit]">
                <option value="pcs">Pcs</option>
                <option value="kg">Kg</option>
                <option value="liters">Liters</option>
                <option value="boxes">Boxes</option>
                <option value="cartons">Cartons</option>
                <option value="meters">Meters</option>
                <option value="pairs">Pairs</option>
                <option value="sets">Sets</option>
            </select>
            <input type="number" class="form-input" name="batch_items[${rowCount}][unit_price]" placeholder="Price" step="0.01" min="0" required>
            <button type="button" class="remove-row" onclick="removeBatchRow('${rowId}')">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `);
    
    batchRows.append(row);
}

function removeBatchRow(rowId) {
    $('#' + rowId).remove();
}

// Validation functions
function validateField(field) {
    const value = field.val().trim();
    const isRequired = field.attr('required');
    
    if (isRequired && !value) {
        field.addClass('error');
        return false;
    } else {
        field.removeClass('error');
        return true;
    }
}

function validateForm(form) {
    let isValid = true;
    
    $(form).find('[required]').each(function() {
        if (!validateField($(this))) {
            isValid = false;
        }
    });
    
    return isValid;
}

// Data loading functions
function loadCategories() {
    fetch('/api/stock/categories')
        .then(response => response.json())
        .then(data => {
            if (data.success && data.categories) {
                const datalist = $('#categories');
                datalist.empty();
                
                data.categories.forEach(category => {
                    datalist.append(`<option value="${category.name}">`);
                });
            }
        })
        .catch(error => {
            console.error('Error loading categories:', error);
        });
}

function loadStocksForSelection() {
    fetch('/api/stock/user_stocks')
        .then(response => response.json())
        .then(data => {
            if (data.success && data.stocks) {
                const stockSelect = $('#stockSelect, #batchStockSelect, #filterStockSelect');
                
                stockSelect.each(function() {
                    const select = $(this);
                    const currentValue = select.val();
                    select.empty().append('<option value="">Select Stock...</option>');
                    
                    data.stocks.forEach(stock => {
                        const option = $('<option>')
                            .val(stock.stock_id)
                            .text(`${stock.stock_name} (${stock.stock_id})`);
                        
                        if (currentValue == stock.stock_id) {
                            option.attr('selected', true);
                        }
                        
                        select.append(option);
                    });
                });
            }
        })
        .catch(error => {
            console.error('Error loading stocks:', error);
        });
}

function loadItemsForTransaction() {
    return fetch('/api/stock/items')
        .then(response => response.json())
        .then(data => {
            if (data.success && data.items) {
                const select = $('#itemSelect');
                select.empty().append('<option value="">Select Item</option>');
                
                data.items.forEach(item => {
                    const option = $('<option>')
                        .val(item.item_id)
                        .text(`${item.item_name} (${item.current_quantity} ${item.unit}) - Stock: ${item.stock_name}`)
                        .data('price', item.unit_price);
                    
                    select.append(option);
                });
            }
        })
        .catch(error => {
            console.error('Error loading items:', error);
            throw error;
        });
}

function loadStocksForTransaction() {
    return fetch('/api/stock/user_stocks')
        .then(response => response.json())
        .then(data => {
            if (data.success && data.stocks) {
                const fromSelect = $('#fromStockSelect');
                const toSelect = $('#toStockSelect');
                
                fromSelect.empty().append('<option value="">Select Stock</option>');
                toSelect.empty().append('<option value="">Select Stock</option>');
                
                data.stocks.forEach(stock => {
                    fromSelect.append($('<option>').val(stock.stock_id).text(stock.stock_name));
                    toSelect.append($('<option>').val(stock.stock_id).text(stock.stock_name));
                });
            }
        })
        .catch(error => {
            console.error('Error loading stocks:', error);
            throw error;
        });
}

// Transaction type field toggling
function toggleTransactionFields(select) {
    const type = $(select).val();
    const fromGroup = $('#fromStockGroup');
    const toGroup = $('#toStockGroup');
    const unitPriceGroup = $('#unitPriceGroup');
    
    if (type === 'transfer') {
        fromGroup.show();
        toGroup.show();
        unitPriceGroup.hide();
    } else if (type === 'in' || type === 'manufacturing') {
        fromGroup.hide();
        toGroup.hide();
        unitPriceGroup.show();
    } else {
        fromGroup.hide();
        toGroup.hide();
        unitPriceGroup.show();
    }
}

// Form submission handlers
function createStock(event) {
    event.preventDefault();
    
    const form = event.target;
    
    if (!validateForm(form)) {
        showNotification('Error', 'Please fill all required fields', 'error');
        return false;
    }
    
    const formData = new FormData(form);
    const data = Object.fromEntries(formData.entries());
    
    // Validate dates
    if (data.end_date && data.start_date > data.end_date) {
        showNotification('Error', 'End date must be after start date', 'error');
        return false;
    }
    
    const loadingId = showLoadingNotification('Creating stock...');
    
    fetch('/api/stock/create', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(data)
    })
    .then(response => response.json())
    .then(data => {
        removeNotification(loadingId);
        
        if (data.success) {
            showEnhancedItemNotification(
                'Stock Created Successfully!',
                `"${data.stock.name}" has been created.`,
                data.stock,
                'success'
            );
            
            closeModal('createStockModal');
            form.reset();
            
            // Redirect to stock dashboard after 2 seconds
            setTimeout(() => {
                window.location.href = '/stock/dashboard';
            }, 2000);
        } else {
            showNotification('Error', data.message || 'Failed to create stock', 'error');
        }
    })
    .catch(error => {
        console.error('Error creating stock:', error);
        removeNotification(loadingId);
        showNotification('Error', 'Network error occurred', 'error');
    });
    
    return false;
}

function addSingleItem(event) {
    event.preventDefault();
    
    const form = event.target;
    
    if (!validateForm(form)) {
        showNotification('Error', 'Please fill all required fields', 'error');
        return false;
    }
    
    const formData = new FormData(form);
    const data = Object.fromEntries(formData.entries());
    
    // Validate stock selection
    if (!data.stock_id) {
        showNotification('Error', 'Please select a stock', 'error');
        return false;
    }
    
    const loadingId = showLoadingNotification('Adding item...');
    
    fetch(`/api/stock/${data.stock_id}/add_item`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(data)
    })
    .then(response => response.json())
    .then(data => {
        removeNotification(loadingId);
        
        if (data.success) {
            showEnhancedItemNotification(
                'Item Added Successfully!',
                `"${data.item.name}" has been added to stock.`,
                data.item,
                'success'
            );
            
            if (data.stock_value) {
                showStockChangeNotification(data.stock_value);
            }
            
            closeModal('addItemsModal');
            form.reset();
            
            // Refresh page if on stock items page
            if (window.location.pathname.includes('/stock/items')) {
                setTimeout(() => {
                    window.location.reload();
                }, 2000);
            }
        } else {
            showNotification('Error', data.message || 'Failed to add item', 'error');
        }
    })
    .catch(error => {
        console.error('Error adding item:', error);
        removeNotification(loadingId);
        showNotification('Error', 'Network error occurred', 'error');
    });
    
    return false;
}

function addBatchItems(event) {
    event.preventDefault();
    
    const form = event.target;
    const stockId = $('#batchStockSelect').val();
    
    if (!stockId) {
        showNotification('Error', 'Please select a stock for batch items', 'error');
        return false;
    }
    
    // Collect batch items data
    const batchItems = [];
    let isValid = true;
    
    $('#batchRows .batch-row').each(function() {
        const row = $(this);
        const itemName = row.find('input[name$="[item_name]"]').val();
        const quantity = row.find('input[name$="[initial_quantity]"]').val();
        
        if (!itemName || !quantity) {
            isValid = false;
            row.addClass('error');
        } else {
            row.removeClass('error');
            batchItems.push({
                item_name: itemName,
                category: row.find('input[name$="[category]"]').val(),
                initial_quantity: parseInt(quantity),
                unit: row.find('select[name$="[unit]"]').val(),
                unit_price: parseFloat(row.find('input[name$="[unit_price]"]').val() || 0),
                reorder_level: 10,
                description: ''
            });
        }
    });
    
    if (!isValid) {
        showNotification('Error', 'Please fill all required fields in batch rows', 'error');
        return false;
    }
    
    if (batchItems.length === 0) {
        showNotification('Error', 'Please add at least one item', 'error');
        return false;
    }
    
    const loadingId = showLoadingNotification('Adding batch items...');
    
    fetch('/api/stock/add_batch_items', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            stock_id: stockId,
            items: batchItems
        })
    })
    .then(response => response.json())
    .then(data => {
        removeNotification(loadingId);
        
        if (data.success) {
            showBatchSuccessNotification(data);
            
            if (data.stock_value) {
                showStockChangeNotification(data.stock_value);
            }
            
            closeModal('addItemsModal');
            form.reset();
            
            // Clear batch rows and add initial row
            $('#batchRows').empty();
            addBatchRow();
            
            // Refresh page if on stock items page
            if (window.location.pathname.includes('/stock/items')) {
                setTimeout(() => {
                    window.location.reload();
                }, 2500);
            }
        } else {
            showNotification('Error', data.message || 'Failed to add items', 'error');
        }
    })
    .catch(error => {
        console.error('Error adding batch items:', error);
        removeNotification(loadingId);
        showNotification('Error', 'Network error occurred', 'error');
    });
    
    return false;
}

function processTransaction(event) {
    event.preventDefault();
    
    const form = event.target;
    
    if (!validateForm(form)) {
        showNotification('Error', 'Please fill all required fields', 'error');
        return false;
    }
    
    const formData = new FormData(form);
    const data = Object.fromEntries(formData.entries());
    
    // Additional validation based on transaction type
    if (data.transaction_type === 'transfer') {
        if (!data.from_stock || !data.to_stock) {
            showNotification('Error', 'Please select both from and to stocks for transfer', 'error');
            return false;
        }
        
        if (data.from_stock === data.to_stock) {
            showNotification('Error', 'Cannot transfer to the same stock', 'error');
            return false;
        }
    }
    
    const loadingId = showLoadingNotification('Processing transaction...');
    
    fetch('/api/stock/transaction', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(data)
    })
    .then(response => response.json())
    .then(data => {
        removeNotification(loadingId);
        
        if (data.success) {
            showNotification('Success', 'Transaction processed successfully!', 'success');
            
            if (data.transaction) {
                showTransactionNotification(data.transaction);
            }
            
            closeModal('transactionModal');
            form.reset();
            
            // Refresh page if on transactions page
            if (window.location.pathname.includes('/stock/transactions')) {
                setTimeout(() => {
                    window.location.reload();
                }, 1500);
            }
        } else {
            showNotification('Error', data.message || 'Failed to process transaction', 'error');
        }
    })
    .catch(error => {
        console.error('Error processing transaction:', error);
        removeNotification(loadingId);
        showNotification('Error', 'Network error occurred', 'error');
    });
    
    return false;
}

function updateStock(event) {
    event.preventDefault();
    
    const form = event.target;
    const stockId = form.stock_id.value;
    
    if (!validateForm(form)) {
        showNotification('Error', 'Please fill all required fields', 'error');
        return false;
    }
    
    const formData = new FormData(form);
    const data = Object.fromEntries(formData.entries());
    
    const loadingId = showLoadingNotification('Updating stock...');
    
    fetch(`/api/stock/${stockId}/update`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(data)
    })
    .then(response => response.json())
    .then(data => {
        removeNotification(loadingId);
        
        if (data.success) {
            showNotification('Success', 'Stock updated successfully!', 'success');
            
            closeModal('editStockModal');
            
            // Refresh page
            setTimeout(() => {
                window.location.reload();
            }, 1500);
        } else {
            showNotification('Error', data.message || 'Failed to update stock', 'error');
        }
    })
    .catch(error => {
        console.error('Error updating stock:', error);
        removeNotification(loadingId);
        showNotification('Error', 'Network error occurred', 'error');
    });
    
    return false;
}

function updateStockItem(event) {
    event.preventDefault();
    
    const form = event.target;
    const itemId = form.item_id.value;
    
    if (!validateForm(form)) {
        showNotification('Error', 'Please fill all required fields', 'error');
        return false;
    }
    
    const formData = new FormData(form);
    const data = Object.fromEntries(formData.entries());
    
    // Validate quantity and price
    if (data.current_quantity && parseFloat(data.current_quantity) < 0) {
        showNotification('Error', 'Quantity cannot be negative', 'error');
        return false;
    }
    
    if (data.unit_price && parseFloat(data.unit_price) < 0) {
        showNotification('Error', 'Unit price cannot be negative', 'error');
        return false;
    }
    
    const loadingId = showLoadingNotification('Updating item...');
    
    fetch(`/api/stock/item/${itemId}/update`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(data)
    })
    .then(response => response.json())
    .then(data => {
        removeNotification(loadingId);
        
        if (data.success) {
            showNotification('Success', 'Item updated successfully!', 'success');
            
            if (data.stock_value) {
                showStockChangeNotification(data.stock_value);
            }
            
            closeModal('editItemModal');
            
            // Refresh page
            setTimeout(() => {
                window.location.reload();
            }, 1500);
        } else {
            showNotification('Error', data.message || 'Failed to update item', 'error');
        }
    })
    .catch(error => {
        console.error('Error updating item:', error);
        removeNotification(loadingId);
        showNotification('Error', 'Network error occurred', 'error');
    });
    
    return false;
}

// Notification functions
function showNotification(title, message, type = 'success') {
    const container = $('#notificationContainer');
    const notificationId = 'notification_' + Date.now();
    
    const icons = {
        'success': 'check-circle',
        'error': 'exclamation-circle',
        'warning': 'exclamation-triangle',
        'info': 'info-circle'
    };
    
    const notification = $(`
        <div class="notification ${type}" id="${notificationId}">
            <div class="notification-header">
                <div class="notification-title">
                    <i class="fas fa-${icons[type] || 'info-circle'}"></i>
                    ${title}
                </div>
                <button class="notification-close" onclick="removeNotification('${notificationId}')">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <div class="notification-message">${message}</div>
        </div>
    `);
    
    container.append(notification);
    
    // Auto remove after appropriate time
    const duration = type === 'error' ? 8000 : 5000;
    setTimeout(() => {
        removeNotification(notificationId);
    }, duration);
    
    return notificationId;
}

function showEnhancedItemNotification(title, message, itemDetails, type = 'success') {
    const container = $('#notificationContainer');
    const notificationId = 'notification_' + Date.now();
    
    const itemValue = parseFloat(itemDetails.total_value || 0).toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
    
    const notification = $(`
        <div class="notification ${type}" id="${notificationId}">
            <div class="notification-header">
                <div class="notification-title">
                    <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'exclamation-triangle'}"></i>
                    ${title}
                </div>
                <button class="notification-close" onclick="removeNotification('${notificationId}')">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <div class="notification-message">
                <div style="margin-bottom: 8px;">${message}</div>
                <div style="background: rgba(255,255,255,0.05); padding: 10px; border-radius: 4px; margin-top: 8px;">
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; font-size: 13px;">
                        <div><strong>ID:</strong> ${itemDetails.id || 'N/A'}</div>
                        <div><strong>Name:</strong> ${itemDetails.name || 'N/A'}</div>
                        <div><strong>Quantity:</strong> ${itemDetails.quantity || 0} ${itemDetails.unit || 'pcs'}</div>
                        <div><strong>Unit Price:</strong> RWF ${parseFloat(itemDetails.unit_price || 0).toLocaleString('en-US', {minimumFractionDigits: 2})}</div>
                        <div style="grid-column: span 2;"><strong>Total Value:</strong> RWF ${itemValue}</div>
                    </div>
                </div>
            </div>
        </div>
    `);
    
    container.append(notification);
    
    setTimeout(() => {
        removeNotification(notificationId);
    }, 8000);
    
    return notificationId;
}

function showBatchSuccessNotification(data) {
    const container = $('#notificationContainer');
    const notificationId = 'notification_' + Date.now();
    
    const stockValue = parseFloat(data.stock_value || 0).toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
    
    let failedItemsSection = '';
    if (data.failed_items && data.failed_items.length > 0) {
        failedItemsSection = `
            <div style="margin-top: 10px; padding-top: 10px; border-top: 1px solid rgba(255,255,255,0.1);">
                <div style="font-weight: 600; color: var(--accent-yellow); margin-bottom: 5px;">
                    <i class="fas fa-exclamation-triangle"></i> Failed Items (${data.failed_items.length}):
                </div>
                <div style="max-height: 100px; overflow-y: auto; font-size: 12px;">
                    ${data.failed_items.map(item => `<div style="padding: 3px 0;">• ${item}</div>`).join('')}
                </div>
            </div>
        `;
    }
    
    const notification = $(`
        <div class="notification success" id="${notificationId}">
            <div class="notification-header">
                <div class="notification-title">
                    <i class="fas fa-check-circle"></i>
                    Batch Operation Complete
                </div>
                <button class="notification-close" onclick="removeNotification('${notificationId}')">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <div class="notification-message">
                <div style="margin-bottom: 8px;">
                    Successfully added <strong>${data.count || 0}</strong> items to stock.
                </div>
                <div style="background: rgba(255,255,255,0.05); padding: 10px; border-radius: 4px; margin: 8px 0;">
                    <div style="display: flex; justify-content: space-between; align-items: center;">
                        <div><strong>New Stock Value:</strong></div>
                        <div style="color: var(--accent-green); font-weight: 600; font-size: 18px;">
                            RWF ${stockValue}
                        </div>
                    </div>
                </div>
                ${failedItemsSection}
            </div>
        </div>
    `);
    
    container.append(notification);
    
    setTimeout(() => {
        removeNotification(notificationId);
    }, 10000);
    
    return notificationId;
}

function showLoadingNotification(message = 'Processing...') {
    const container = $('#notificationContainer');
    const notificationId = 'loading_notification_' + Date.now();
    
    const notification = $(`
        <div class="notification info" id="${notificationId}">
            <div class="notification-header">
                <div class="notification-title">
                    <i class="fas fa-spinner fa-spin"></i>
                    ${message}
                </div>
            </div>
            <div class="notification-message">
                Please wait while we process your request...
            </div>
        </div>
    `);
    
    container.append(notification);
    return notificationId;
}

function removeNotification(notificationId) {
    $('#' + notificationId).remove();
}

function showStockChangeNotification(newValue) {
    const formattedValue = parseFloat(newValue).toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
    
    const notificationId = 'notification_' + Date.now();
    const container = $('#notificationContainer');
    
    const notification = $(`
        <div class="notification success" id="${notificationId}">
            <div class="notification-header">
                <div class="notification-title">
                    <i class="fas fa-chart-line"></i>
                    Stock Value Updated
                </div>
                <button class="notification-close" onclick="removeNotification('${notificationId}')">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <div class="notification-message">
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <div>Total stock value is now:</div>
                    <div style="color: var(--accent-green); font-weight: 600; font-size: 20px;">
                        RWF ${formattedValue}
                    </div>
                </div>
            </div>
        </div>
    `);
    
    container.append(notification);
    
    setTimeout(() => {
        removeNotification(notificationId);
    }, 6000);
    
    return notificationId;
}

function showTransactionNotification(transaction) {
    const typeMap = {
        'in': 'Stock In',
        'out': 'Stock Out',
        'transfer': 'Transfer',
        'adjustment': 'Adjustment',
        'manufacturing': 'Manufacturing'
    };
    
    const typeText = typeMap[transaction.type] || 'Transaction';
    showNotification('Transaction Completed', 
        `${typeText} of ${transaction.quantity} items processed successfully.`, 
        'success');
}

// Export functions to global scope
window.openTransactionModal = openTransactionModal;
window.openModal = openModal;
window.closeModal = closeModal;
window.loadItemsForTransaction = loadItemsForTransaction;
window.loadStocksForTransaction = loadStocksForTransaction;
window.openCreateStockModal = openCreateStockModal;
window.openAddItemsModal = openAddItemsModal;
window.openReviewModal = openReviewModal;
window.openEditStockModal = openEditStockModal;
window.openEditItemModal = openEditItemModal;
window.addBatchRow = addBatchRow;
window.removeBatchRow = removeBatchRow;
window.switchTab = switchTab;
window.toggleTransactionFields = toggleTransactionFields;
window.createStock = createStock;
window.addSingleItem = addSingleItem;
window.addBatchItems = addBatchItems;
window.processTransaction = processTransaction;
window.updateStock = updateStock;
window.updateStockItem = updateStockItem;
window.showNotification = showNotification;
window.removeNotification = removeNotification;