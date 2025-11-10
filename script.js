// Global variables
let expenses = [];
let chart = null;
let viewMode = 'table'; // 'table' or 'card'

// DOM elements
const expenseForm = document.getElementById('expenseForm');
const editForm = document.getElementById('editForm');
const editModal = document.getElementById('editModal');
const expensesContainer = document.getElementById('expensesContainer');
const noExpensesMessage = document.getElementById('noExpensesMessage');
const darkModeToggle = document.getElementById('darkModeToggle');
const viewToggle = document.getElementById('viewToggle');
const filterCategory = document.getElementById('filterCategory');
const filterMonth = document.getElementById('filterMonth');
const clearFilters = document.getElementById('clearFilters');

// Initialize the app
document.addEventListener('DOMContentLoaded', function() {
    loadExpenses();
    setDefaultDate();
    updateDashboard();
    renderExpenses();
    initChart();
    
    // Event listeners
    expenseForm.addEventListener('submit', addExpense);
    editForm.addEventListener('submit', updateExpense);
    darkModeToggle.addEventListener('click', toggleDarkMode);
    viewToggle.addEventListener('click', toggleViewMode);
    filterCategory.addEventListener('change', applyFilters);
    filterMonth.addEventListener('change', applyFilters);
    clearFilters.addEventListener('click', clearAllFilters);
    
    // Modal event listeners
    document.getElementById('closeModal').addEventListener('click', closeEditModal);
    document.getElementById('cancelEdit').addEventListener('click', closeEditModal);
    
    // Close modal when clicking outside
    editModal.addEventListener('click', function(e) {
        if (e.target === editModal) {
            closeEditModal();
        }
    });
});

// Set default date to today
function setDefaultDate() {
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('date').value = today;
}

// Load expenses from Local Storage
function loadExpenses() {
    const storedExpenses = localStorage.getItem('expenses');
    if (storedExpenses) {
        expenses = JSON.parse(storedExpenses);
    }
}

// Save expenses to Local Storage
function saveExpenses() {
    localStorage.setItem('expenses', JSON.stringify(expenses));
}

// Add a new expense
function addExpense(e) {
    e.preventDefault();
    
    const title = document.getElementById('title').value;
    const amount = parseFloat(document.getElementById('amount').value);
    const category = document.getElementById('category').value;
    const date = document.getElementById('date').value;
    const notes = document.getElementById('notes').value;
    
    // Validation
    if (!title || !amount || !category || !date) {
        showNotification('Please fill in all required fields', 'error');
        return;
    }
    
    if (amount <= 0) {
        showNotification('Amount must be greater than 0', 'error');
        return;
    }
    
    const expense = {
        id: Date.now(),
        title,
        amount,
        category,
        date,
        notes
    };
    
    expenses.push(expense);
    saveExpenses();
    updateDashboard();
    renderExpenses();
    updateChart();
    
    // Reset form
    expenseForm.reset();
    setDefaultDate();
    
    showNotification('Expense added successfully!', 'success');
}

// Update an existing expense
function updateExpense(e) {
    e.preventDefault();
    
    const id = parseInt(document.getElementById('editId').value);
    const title = document.getElementById('editTitle').value;
    const amount = parseFloat(document.getElementById('editAmount').value);
    const category = document.getElementById('editCategory').value;
    const date = document.getElementById('editDate').value;
    const notes = document.getElementById('editNotes').value;
    
    // Validation
    if (!title || !amount || !category || !date) {
        showNotification('Please fill in all required fields', 'error');
        return;
    }
    
    if (amount <= 0) {
        showNotification('Amount must be greater than 0', 'error');
        return;
    }
    
    const expenseIndex = expenses.findIndex(exp => exp.id === id);
    
    if (expenseIndex !== -1) {
        expenses[expenseIndex] = {
            id,
            title,
            amount,
            category,
            date,
            notes
        };
        
        saveExpenses();
        updateDashboard();
        renderExpenses();
        updateChart();
        closeEditModal();
        
        showNotification('Expense updated successfully!', 'success');
    }
}

// Delete an expense
function deleteExpense(id) {
    if (confirm('Are you sure you want to delete this expense?')) {
        expenses = expenses.filter(expense => expense.id !== id);
        saveExpenses();
        updateDashboard();
        renderExpenses();
        updateChart();
        
        showNotification('Expense deleted successfully!', 'success');
    }
}

// Open edit modal with expense data
function openEditModal(id) {
    const expense = expenses.find(exp => exp.id === id);
    
    if (expense) {
        document.getElementById('editId').value = expense.id;
        document.getElementById('editTitle').value = expense.title;
        document.getElementById('editAmount').value = expense.amount;
        document.getElementById('editCategory').value = expense.category;
        document.getElementById('editDate').value = expense.date;
        document.getElementById('editNotes').value = expense.notes;
        
        editModal.classList.add('active');
    }
}

// Close edit modal
function closeEditModal() {
    editModal.classList.remove('active');
}

// Render expenses list
function renderExpenses() {
    let filteredExpenses = [...expenses];
    
    // Apply filters
    const categoryFilter = filterCategory.value;
    const monthFilter = filterMonth.value;
    
    if (categoryFilter) {
        filteredExpenses = filteredExpenses.filter(expense => expense.category === categoryFilter);
    }
    
    if (monthFilter) {
        filteredExpenses = filteredExpenses.filter(expense => {
            const expenseMonth = expense.date.substring(0, 7);
            return expenseMonth === monthFilter;
        });
    }
    
    // Sort by date (newest first)
    filteredExpenses.sort((a, b) => new Date(b.date) - new Date(a.date));
    
    if (filteredExpenses.length === 0) {
        expensesContainer.innerHTML = '';
        noExpensesMessage.style.display = 'block';
        return;
    }
    
    noExpensesMessage.style.display = 'none';
    
    if (viewMode === 'table') {
        renderTableView(filteredExpenses);
    } else {
        renderCardView(filteredExpenses);
    }
}

// Render table view
function renderTableView(expensesToRender) {
    let html = `
        <div class="overflow-x-auto">
            <table class="w-full">
                <thead>
                    <tr class="border-b border-gray-200">
                        <th class="text-left py-3 px-4 font-semibold text-gray-700">Date</th>
                        <th class="text-left py-3 px-4 font-semibold text-gray-700">Title</th>
                        <th class="text-left py-3 px-4 font-semibold text-gray-700">Category</th>
                        <th class="text-right py-3 px-4 font-semibold text-gray-700">Amount</th>
                        <th class="text-center py-3 px-4 font-semibold text-gray-700">Actions</th>
                    </tr>
                </thead>
                <tbody>
    `;
    
    expensesToRender.forEach(expense => {
        const categoryColor = getCategoryColor(expense.category);
        html += `
            <tr class="border-b border-gray-100 hover:bg-gray-50 fade-in">
                <td class="py-3 px-4">${formatDate(expense.date)}</td>
                <td class="py-3 px-4 font-medium">${expense.title}</td>
                <td class="py-3 px-4">
                    <span class="px-2 py-1 text-xs rounded-full ${categoryColor}">${expense.category}</span>
                </td>
                <td class="py-3 px-4 text-right font-semibold">$${expense.amount.toFixed(2)}</td>
                <td class="py-3 px-4 text-center">
                    <button onclick="openEditModal(${expense.id})" class="text-blue-600 hover:text-blue-800 mr-2">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button onclick="deleteExpense(${expense.id})" class="text-red-600 hover:text-red-800">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `;
    });
    
    html += `
                </tbody>
            </table>
        </div>
    `;
    
    expensesContainer.innerHTML = html;
}

// Render card view
function renderCardView(expensesToRender) {
    let html = '<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">';
    
    expensesToRender.forEach(expense => {
        const categoryColor = getCategoryColor(expense.category);
        html += `
            <div class="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow fade-in">
                <div class="flex justify-between items-start mb-2">
                    <h3 class="font-semibold text-lg">${expense.title}</h3>
                    <span class="px-2 py-1 text-xs rounded-full ${categoryColor}">${expense.category}</span>
                </div>
                <p class="text-2xl font-bold text-blue-600 mb-2">$${expense.amount.toFixed(2)}</p>
                <p class="text-sm text-gray-600 mb-2">${formatDate(expense.date)}</p>
                ${expense.notes ? `<p class="text-sm text-gray-500 mb-3">${expense.notes}</p>` : ''}
                <div class="flex justify-end space-x-2">
                    <button onclick="openEditModal(${expense.id})" class="px-3 py-1 bg-blue-100 text-blue-600 rounded hover:bg-blue-200 transition-colors">
                        <i class="fas fa-edit mr-1"></i>Edit
                    </button>
                    <button onclick="deleteExpense(${expense.id})" class="px-3 py-1 bg-red-100 text-red-600 rounded hover:bg-red-200 transition-colors">
                        <i class="fas fa-trash mr-1"></i>Delete
                    </button>
                </div>
            </div>
        `;
    });
    
    html += '</div>';
    expensesContainer.innerHTML = html;
}

// Toggle between table and card view
function toggleViewMode() {
    viewMode = viewMode === 'table' ? 'card' : 'table';
    const icon = viewToggle.querySelector('i');
    
    if (viewMode === 'table') {
        icon.className = 'fas fa-th-large text-gray-600';
    } else {
        icon.className = 'fas fa-list text-gray-600';
    }
    
    renderExpenses();
}

// Apply filters
function applyFilters() {
    renderExpenses();
}

// Clear all filters
function clearAllFilters() {
    filterCategory.value = '';
    filterMonth.value = '';
    renderExpenses();
}

// Update dashboard metrics
function updateDashboard() {
    // Calculate total expenses
    const total = expenses.reduce((sum, expense) => sum + expense.amount, 0);
    document.getElementById('totalExpenses').textContent = `$${total.toFixed(2)}`;
    
    // Calculate current month expenses
    const currentMonth = new Date().toISOString().substring(0, 7);
    const monthlyTotal = expenses
        .filter(expense => expense.date.substring(0, 7) === currentMonth)
        .reduce((sum, expense) => sum + expense.amount, 0);
    document.getElementById('monthlyExpenses').textContent = `$${monthlyTotal.toFixed(2)}`;
    
    // Find most expensive category
    const categoryTotals = {};
    expenses.forEach(expense => {
        if (!categoryTotals[expense.category]) {
            categoryTotals[expense.category] = 0;
        }
        categoryTotals[expense.category] += expense.amount;
    });
    
    let topCategory = '-';
    let maxAmount = 0;
    
    for (const category in categoryTotals) {
        if (categoryTotals[category] > maxAmount) {
            maxAmount = categoryTotals[category];
            topCategory = category;
        }
    }
    
    document.getElementById('topCategory').textContent = topCategory !== '-' ? 
        `${topCategory} ($${maxAmount.toFixed(2)})` : '-';
}

// Initialize chart
function initChart() {
    const ctx = document.getElementById('expenseChart').getContext('2d');
    
    chart = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: [],
            datasets: [{
                data: [],
                backgroundColor: [
                    '#3B82F6', // blue
                    '#10B981', // green
                    '#F59E0B', // yellow
                    '#EF4444', // red
                    '#8B5CF6', // purple
                    '#EC4899', // pink
                    '#14B8A6', // teal
                    '#F97316'  // orange
                ],
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'right',
                    labels: {
                        font: {
                            size: 12
                        },
                        padding: 15
                    }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const label = context.label || '';
                            const value = context.raw || 0;
                            const total = context.dataset.data.reduce((a, b) => a + b, 0);
                            const percentage = ((value / total) * 100).toFixed(1);
                            return `${label}: $${value.toFixed(2)} (${percentage}%)`;
                        }
                    }
                }
            }
        }
    });
    
    updateChart();
}

// Update chart with current data
function updateChart() {
    if (!chart) return;
    
    const categoryTotals = {};
    expenses.forEach(expense => {
        if (!categoryTotals[expense.category]) {
            categoryTotals[expense.category] = 0;
        }
        categoryTotals[expense.category] += expense.amount;
    });
    
    chart.data.labels = Object.keys(categoryTotals);
    chart.data.datasets[0].data = Object.values(categoryTotals);
    chart.update();
}

// Toggle dark mode
function toggleDarkMode() {
    document.body.classList.toggle('dark');
    const icon = darkModeToggle.querySelector('i');
    
    if (document.body.classList.contains('dark')) {
        icon.className = 'fas fa-sun text-yellow-500';
        localStorage.setItem('darkMode', 'true');
    } else {
        icon.className = 'fas fa-moon text-gray-600';
        localStorage.setItem('darkMode', 'false');
    }
}

// Check for saved dark mode preference
if (localStorage.getItem('darkMode') === 'true') {
    document.body.classList.add('dark');
    darkModeToggle.querySelector('i').className = 'fas fa-sun text-yellow-500';
}

// Format date for display
function formatDate(dateString) {
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return new Date(dateString).toLocaleDateString(undefined, options);
}

// Get category color for badges
function getCategoryColor(category) {
    const colors = {
        'Food': 'bg-green-100 text-green-800',
        'Transportation': 'bg-blue-100 text-blue-800',
        'Entertainment': 'bg-purple-100 text-purple-800',
        'Utilities': 'bg-yellow-100 text-yellow-800',
        'Healthcare': 'bg-red-100 text-red-800',
        'Shopping': 'bg-pink-100 text-pink-800',
        'Education': 'bg-indigo-100 text-indigo-800',
        'Other': 'bg-gray-100 text-gray-800'
    };
    
    return colors[category] || colors['Other'];
}

// Show notification
function showNotification(message, type) {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.opacity = '0';
        setTimeout(() => {
            document.body.removeChild(notification);
        }, 300);
    }, 3000);
}