const STORAGE_KEY_TX = 'financeos_transactions_v2';
const STORAGE_KEY_BUDGET = 'financeos_budget_v2';
const STORAGE_KEY_SETTINGS = 'financeos_settings_v2';
const STORAGE_KEY_GOALS = 'financeos_goals_v2';
const STORAGE_KEY_RECURRING = 'financeos_recurring_v2';

let state = {
    transactions: [],
    recurring: [],
    goals: [],
    monthlyBudget: 15000,
    settings: {
        darkMode: false,
        currency: 'PHP'
    }
};

const currencySymbols = { PHP: '₱', USD: '$', EUR: '€' };

let expensePieChart = null;
let monthlyBarChart = null;
let reportsTrendChart = null;

document.addEventListener('DOMContentLoaded', () => {
    loadData();
    processRecurringTransactions();
    initTheme();
    initNavigation();
    initModals();
    initForms();
    initFilters();
    initSettings();
    renderAll();
});

function loadData() {
    const savedTx = localStorage.getItem(STORAGE_KEY_TX);
    if (savedTx) {
        state.transactions = JSON.parse(savedTx);
    } else {
        state.transactions = [
            { id: '1', type: 'Income', amount: 35000, description: 'Monthly Salary', category: 'Other', date: new Date().toISOString().split('T')[0], receipt: null },
            { id: '2', type: 'Expense', amount: 4500, description: 'Groceries', category: 'Food', date: new Date().toISOString().split('T')[0], receipt: null }
        ];
        saveTransactions();
    }

    const savedRec = localStorage.getItem(STORAGE_KEY_RECURRING);
    if (savedRec) {
        state.recurring = JSON.parse(savedRec);
    } else {
        state.recurring = [
            { id: 'r1', type: 'Expense', amount: 1200, description: 'Internet Bill', category: 'Bills', frequency: 'monthly', nextDue: new Date().toISOString().split('T')[0] }
        ];
        saveRecurring();
    }

    const savedGoals = localStorage.getItem(STORAGE_KEY_GOALS);
    if (savedGoals) {
        state.goals = JSON.parse(savedGoals);
    } else {
        state.goals = [
            { id: 'g1', name: 'Emergency Fund', target: 50000, current: 15000 }
        ];
        saveGoals();
    }

    const savedBudget = localStorage.getItem(STORAGE_KEY_BUDGET);
    if (savedBudget) state.monthlyBudget = parseFloat(savedBudget);

    const savedSettings = localStorage.getItem(STORAGE_KEY_SETTINGS);
    if (savedSettings) state.settings = JSON.parse(savedSettings);
}

function saveTransactions() { localStorage.setItem(STORAGE_KEY_TX, JSON.stringify(state.transactions)); }
function saveRecurring() { localStorage.setItem(STORAGE_KEY_RECURRING, JSON.stringify(state.recurring)); }
function saveGoals() { localStorage.setItem(STORAGE_KEY_GOALS, JSON.stringify(state.goals)); }
function saveBudget() { localStorage.setItem(STORAGE_KEY_BUDGET, state.monthlyBudget.toString()); }
function saveSettings() { localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(state.settings)); }

function processRecurringTransactions() {
    const todayStr = new Date().toISOString().split('T')[0];
    let updated = false;

    state.recurring.forEach(rec => {
        if (rec.nextDue <= todayStr) {
            state.transactions.push({
                id: Date.now().toString() + Math.random().toString(36).substr(2, 4),
                type: rec.type,
                amount: rec.amount,
                description: `${rec.description} (Auto)`,
                category: rec.category,
                date: todayStr,
                receipt: null
            });

            let nextDate = new Date(rec.nextDue);
            if (rec.frequency === 'daily') nextDate.setDate(nextDate.getDate() + 1);
            else if (rec.frequency === 'weekly') nextDate.setDate(nextDate.getDate() + 7);
            else if (rec.frequency === 'monthly') nextDate.setMonth(nextDate.getMonth() + 1);

            rec.nextDue = nextDate.toISOString().split('T')[0];
            updated = true;
        }
    });

    if (updated) {
        saveTransactions();
        saveRecurring();
    }
}

function initNavigation() {
    document.querySelectorAll('.sidebar-nav .nav-item').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            switchView(item.getAttribute('data-target'));
            document.getElementById('sidebar').classList.remove('mobile-open');
        });
    });

    document.getElementById('mobile-toggle').addEventListener('click', () => {
        document.getElementById('sidebar').classList.toggle('mobile-open');
    });
}

function switchView(viewId) {
    document.querySelectorAll('.view-section').forEach(sec => sec.classList.remove('active'));
    document.querySelectorAll('.sidebar-nav .nav-item').forEach(nav => nav.classList.remove('active'));

    document.getElementById(viewId).classList.add('active');
    const activeNav = document.querySelector(`.sidebar-nav .nav-item[data-target="${viewId}"]`);
    if (activeNav) activeNav.classList.add('active');

    const titles = {
        'dashboard-view': 'Dashboard',
        'transactions-view': 'Transactions Management',
        'budget-view': 'Budget & Savings Goals',
        'recurring-view': 'Recurring Transactions',
        'reports-view': 'Financial Reports',
        'settings-view': 'Application Settings'
    };
    document.getElementById('page-title').textContent = titles[viewId] || 'Dashboard';

    if (['dashboard-view', 'reports-view'].includes(viewId)) renderCharts();
}

function formatCurrency(amount) {
    const symbol = currencySymbols[state.settings.currency] || '₱';
    return symbol + Number(amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function renderAll() {
    renderDashboardMetrics();
    renderBudgetWidget();
    renderSavingsGoals();
    renderRecurringTable();
    renderTransactionsTables();
    renderCharts();
    renderReports();
}

function renderDashboardMetrics() {
    let totalIncome = 0, totalExpense = 0, monthlySpend = 0;
    const now = new Date(), curM = now.getMonth(), curY = now.getFullYear();

    state.transactions.forEach(tx => {
        const amt = parseFloat(tx.amount);
        const txDate = new Date(tx.date);
        if (tx.type === 'Income') totalIncome += amt;
        else {
            totalExpense += amt;
            if (txDate.getMonth() === curM && txDate.getFullYear() === curY) monthlySpend += amt;
        }
    });

    const bal = totalIncome - totalExpense;
    document.getElementById('metric-balance').textContent = formatCurrency(bal);
    document.getElementById('metric-balance').className = 'metric-value ' + (bal >= 0 ? 'text-success' : 'text-danger');
    document.getElementById('metric-income').textContent = formatCurrency(totalIncome);
    document.getElementById('metric-expense').textContent = formatCurrency(totalExpense);
    document.getElementById('metric-monthly-spend').textContent = formatCurrency(monthlySpend);
}

function renderBudgetWidget() {
    let monthlySpend = 0;
    const now = new Date(), curM = now.getMonth(), curY = now.getFullYear();

    state.transactions.forEach(tx => {
        if (tx.type === 'Expense') {
            const txDate = new Date(tx.date);
            if (txDate.getMonth() === curM && txDate.getFullYear() === curY) monthlySpend += parseFloat(tx.amount);
        }
    });

    const budget = state.monthlyBudget;
    const remaining = budget - monthlySpend;
    const percentage = budget > 0 ? Math.min(Math.round((monthlySpend / budget) * 100), 100) : 0;

    document.getElementById('dash-budget-status-text').textContent = `${formatCurrency(monthlySpend)} / ${formatCurrency(budget)}`;
    document.getElementById('dash-budget-progress').style.width = `${percentage}%`;
    updateBudgetAlertUI(monthlySpend, budget, document.getElementById('dash-budget-progress'), document.getElementById('dash-budget-alert'));

    document.getElementById('monthly-budget-input').value = budget;
    document.getElementById('bud-target').textContent = formatCurrency(budget);
    document.getElementById('bud-spent').textContent = formatCurrency(monthlySpend);
    const remEl = document.getElementById('bud-remaining');
    remEl.textContent = formatCurrency(remaining);
    remEl.className = remaining >= 0 ? 'text-success' : 'text-danger';
    document.getElementById('bud-progress-fill').style.width = `${percentage}%`;
    updateBudgetAlertUI(monthlySpend, budget, document.getElementById('bud-progress-fill'), document.getElementById('bud-alert-message'));
}

function updateBudgetAlertUI(spent, budget, fillEl, alertEl) {
    if (budget <= 0) return;
    const ratio = spent / budget;
    if (ratio >= 1) {
        fillEl.style.backgroundColor = 'var(--danger)';
        alertEl.textContent = '⚠️ Budget exceeded!';
    } else if (ratio >= 0.8) {
        fillEl.style.backgroundColor = 'var(--warning)';
        alertEl.textContent = '⚠️ Approaching budget limit (over 80%).';
    } else {
        fillEl.style.backgroundColor = 'var(--accent)';
        alertEl.textContent = `You have used ${Math.round(ratio * 100)}% of your monthly budget.`;
    }
}

function renderSavingsGoals() {
    const container = document.getElementById('goals-grid-container');
    container.innerHTML = '';
    if (state.goals.length === 0) {
        container.innerHTML = `<p class="text-muted">No savings goals created yet.</p>`;
        return;
    }

    state.goals.forEach(goal => {
        const pct = Math.min(Math.round((goal.current / goal.target) * 100), 100);
        const div = document.createElement('div');
        div.className = 'goal-card';
        div.innerHTML = `
            <div class="goal-card-header">
                <strong>${escapeHtml(goal.name)}</strong>
                <button class="icon-btn" onclick="deleteGoal('${goal.id}')" title="Delete Goal">&times;</button>
            </div>
            <div>${formatCurrency(goal.current)} / ${formatCurrency(goal.target)} (${pct}%)</div>
            <div class="progress-bar-container"><div class="progress-bar-fill" style="width: ${pct}%;"></div></div>
            <div style="display:flex; gap:8px; margin-top:4px;">
                <button class="btn btn-secondary w-full" onclick="updateGoalProgress('${goal.id}', 500)">+ Add ₱500</button>
                <button class="btn btn-secondary w-full" onclick="updateGoalProgress('${goal.id}', 5000)">+ Add ₱5,000</button>
            </div>
        `;
        container.appendChild(div);
    });
}

function renderRecurringTable() {
    const tbody = document.getElementById('recurring-table-body');
    tbody.innerHTML = '';
    if (state.recurring.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; color:var(--text-muted);">No recurring items</td></tr>`;
        return;
    }

    state.recurring.forEach(rec => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><span class="badge ${rec.type === 'Income' ? 'badge-income' : 'badge-expense'}">${rec.type}</span></td>
            <td>${escapeHtml(rec.description)}</td>
            <td>${escapeHtml(rec.category)}</td>
            <td class="${rec.type === 'Income' ? 'text-success' : 'text-danger'}">${formatCurrency(rec.amount)}</td>
            <td style="text-transform:capitalize;">${rec.frequency}</td>
            <td>${rec.nextDue}</td>
            <td><button class="btn btn-danger-outline" onclick="deleteRecurring('${rec.id}')">Delete</button></td>
        `;
        tbody.appendChild(tr);
    });
}

function renderTransactionsTables() {
    const recentBody = document.getElementById('recent-transactions-body');
    const fullBody = document.getElementById('full-transactions-body');
    const sorted = [...state.transactions].sort((a, b) => new Date(b.date) - new Date(a.date));

    recentBody.innerHTML = '';
    sorted.slice(0, 5).forEach(tx => recentBody.appendChild(createTxRow(tx, false)));

    const filtered = filterAndSearchTransactions();
    fullBody.innerHTML = '';
    if (filtered.length === 0) {
        fullBody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:30px; color:var(--text-muted);">No transactions found</td></tr>`;
    } else {
        filtered.forEach(tx => fullBody.appendChild(createTxRow(tx, true)));
    }
}

function createTxRow(tx, showActions) {
    const tr = document.createElement('tr');
    let receiptHtml = tx.receipt ? `<button class="btn btn-secondary" style="padding:4px 8px; font-size:0.75rem;" onclick="viewReceipt('${tx.receipt}')">View</button>` : '<span style="color:var(--text-muted);">-</span>';
    
    let actionsHtml = showActions ? `
        <td>
            <button class="icon-btn" onclick="editTransaction('${tx.id}')" title="Edit"><svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg></button>
            <button class="icon-btn" onclick="confirmDeleteTx('${tx.id}')" title="Delete"><svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg></button>
        </td>
    ` : '';

    tr.innerHTML = `
        <td><span class="badge ${tx.type === 'Income' ? 'badge-income' : 'badge-expense'}">${tx.type}</span></td>
        <td>${escapeHtml(tx.description)}</td>
        <td>${escapeHtml(tx.category)}</td>
        <td>${tx.date}</td>
        <td class="${tx.type === 'Income' ? 'text-success' : 'text-danger'}">${formatCurrency(tx.amount)}</td>
        <td>${receiptHtml}</td>
        ${actionsHtml}
    `;
    return tr;
}

function filterAndSearchTransactions() {
    const search = document.getElementById('search-input').value.toLowerCase();
    const dateFilter = document.getElementById('filter-date').value;
    const typeFilter = document.getElementById('filter-type').value;
    const catFilter = document.getElementById('filter-category').value;
    const now = new Date();

    return state.transactions.filter(tx => {
        if (!tx.description.toLowerCase().includes(search) && !tx.category.toLowerCase().includes(search)) return false;
        if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
        if (catFilter !== 'all' && tx.category !== catFilter) return false;
        const txDate = new Date(tx.date);
        if (dateFilter === 'today' && txDate.toDateString() !== now.toDateString()) return false;
        if (dateFilter === 'month' && (txDate.getMonth() !== now.getMonth() || txDate.getFullYear() !== now.getFullYear())) return false;
        return true;
    }).sort((a, b) => new Date(b.date) - new Date(a.date));
}

function initFilters() {
    ['search-input', 'filter-date', 'filter-type', 'filter-category'].forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.addEventListener('input', renderTransactionsTables);
            el.addEventListener('change', renderTransactionsTables);
        }
    });
}

function initModals() {
    const addBtnHeader = document.getElementById('header-add-btn');
    if (addBtnHeader) addBtnHeader.addEventListener('click', () => openTxModal());
    
    const addBtnSidebar = document.getElementById('sidebar-add-btn');
    if (addBtnSidebar) {
        addBtnSidebar.addEventListener('click', () => {
            document.getElementById('sidebar').classList.remove('mobile-open');
            openTxModal();
        });
    }

    document.querySelectorAll('.close-modal').forEach(btn => btn.addEventListener('click', () => document.getElementById('transaction-modal').classList.remove('active')));
    document.querySelectorAll('.close-goal-modal').forEach(btn => btn.addEventListener('click', () => document.getElementById('goal-modal').classList.remove('active')));
    document.querySelectorAll('.close-rec-modal').forEach(btn => btn.addEventListener('click', () => document.getElementById('recurring-modal').classList.remove('active')));

    const txForm = document.getElementById('transaction-form');
    if (txForm) {
        txForm.addEventListener('submit', (e) => {
            e.preventDefault();
            saveTxFromModal();
            document.getElementById('transaction-modal').classList.remove('active');
        });
    }

    const goalForm = document.getElementById('goal-form');
    if (goalForm) {
        goalForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const name = document.getElementById('goal-name').value;
            const target = parseFloat(document.getElementById('goal-target').value);
            const current = parseFloat(document.getElementById('goal-current').value);
            state.goals.push({ id: Date.now().toString(), name, target, current });
            saveGoals();
            renderAll();
            document.getElementById('goal-modal').classList.remove('active');
        });
    }

    const recForm = document.getElementById('recurring-form');
    if (recForm) {
        recForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const type = document.getElementById('rec-type').value;
            const amount = parseFloat(document.getElementById('rec-amount').value);
            const description = document.getElementById('rec-description').value;
            const category = document.getElementById('rec-category').value;
            const frequency = document.getElementById('rec-freq').value;
            const nextDue = document.getElementById('rec-date').value;

            state.recurring.push({ id: Date.now().toString(), type, amount, description, category, frequency, nextDue });
            saveRecurring();
            renderAll();
            document.getElementById('recurring-modal').classList.remove('active');
        });
    }
}

function openTxModal(txId = null) {
    const form = document.getElementById('transaction-form');
    form.reset();
    document.getElementById('tx-id').value = '';
    document.getElementById('tx-date').value = new Date().toISOString().split('T')[0];

    if (txId) {
        document.getElementById('modal-title').textContent = 'Edit Transaction';
        const tx = state.transactions.find(t => t.id === txId);
        if (tx) {
            document.getElementById('tx-id').value = tx.id;
            document.getElementById('tx-type').value = tx.type;
            document.getElementById('tx-amount').value = tx.amount;
            document.getElementById('tx-description').value = tx.description;
            document.getElementById('tx-category').value = tx.category;
            document.getElementById('tx-date').value = tx.date;
        }
    } else {
        document.getElementById('modal-title').textContent = 'Add New Transaction';
    }
    document.getElementById('transaction-modal').classList.add('active');
}

function openGoalModal() {
    document.getElementById('goal-form').reset();
    document.getElementById('goal-modal').classList.add('active');
}

function openRecurringModal() {
    document.getElementById('recurring-form').reset();
    document.getElementById('rec-date').value = new Date().toISOString().split('T')[0];
    document.getElementById('recurring-modal').classList.add('active');
}

function saveTxFromModal() {
    const id = document.getElementById('tx-id').value;
    const type = document.getElementById('tx-type').value;
    const amount = parseFloat(document.getElementById('tx-amount').value);
    const description = document.getElementById('tx-description').value;
    const category = document.getElementById('tx-category').value;
    const date = document.getElementById('tx-date').value;
    const fileInput = document.getElementById('tx-receipt');

    const processSave = (receiptBase64) => {
        if (id) {
            const index = state.transactions.findIndex(t => t.id === id);
            if (index !== -1) {
                state.transactions[index] = { id, type, amount, description, category, date, receipt: receiptBase64 || state.transactions[index].receipt };
            }
        } else {
            state.transactions.push({ id: Date.now().toString(), type, amount, description, category, date, receipt: receiptBase64 });
        }
        saveTransactions();
        renderAll();
    };

    if (fileInput.files && fileInput.files[0]) {
        const reader = new FileReader();
        reader.onload = function(e) { processSave(e.target.result); };
        reader.readAsDataURL(fileInput.files[0]);
    } else {
        processSave(null);
    }
}

function editTransaction(id) { openTxModal(id); }

function confirmDeleteTx(id) {
    showConfirmModal('Delete Transaction', 'Remove this transaction?', () => {
        state.transactions = state.transactions.filter(t => t.id !== id);
        saveTransactions();
        renderAll();
    });
}

function deleteGoal(id) {
    state.goals = state.goals.filter(g => g.id !== id);
    saveGoals();
    renderAll();
}

function updateGoalProgress(id, amount) {
    const goal = state.goals.find(g => g.id === id);
    if (goal) {
        goal.current = Math.min(goal.target, goal.current + amount);
        saveGoals();
        renderAll();
    }
}

function deleteRecurring(id) {
    state.recurring = state.recurring.filter(r => r.id !== id);
    saveRecurring();
    renderAll();
}

function viewReceipt(base64) {
    document.getElementById('receipt-img-preview').src = base64;
    document.getElementById('receipt-modal').classList.add('active');
}

function showConfirmModal(title, msg, onOk) {
    const modal = document.getElementById('confirm-modal');
    document.getElementById('confirm-title').textContent = title;
    document.getElementById('confirm-message').textContent = msg;
    modal.classList.add('active');
    const okBtn = document.getElementById('confirm-ok');
    const newOk = okBtn.cloneNode(true);
    okBtn.parentNode.replaceChild(newOk, okBtn);
    newOk.addEventListener('click', () => { onOk(); modal.classList.remove('active'); });
    document.getElementById('confirm-cancel').onclick = () => modal.classList.remove('active');
}

function renderCharts() {
    const pieCtx = document.getElementById('expensePieChart');
    const barCtx = document.getElementById('monthlyBarChart');
    const trendCtx = document.getElementById('reportsTrendChart');

    if (!pieCtx || !barCtx || !trendCtx) return;

    const catTotals = {};
    state.transactions.forEach(tx => {
        if (tx.type === 'Expense') catTotals[tx.category] = (catTotals[tx.category] || 0) + parseFloat(tx.amount);
    });

    if (expensePieChart) expensePieChart.destroy();
    expensePieChart = new Chart(pieCtx.getContext('2d'), {
        type: 'doughnut',
        data: {
            labels: Object.keys(catTotals).length ? Object.keys(catTotals) : ['No Expenses'],
            datasets: [{ data: Object.values(catTotals).length ? Object.values(catTotals) : [1], backgroundColor: ['#2563eb', '#16a34a', '#ca8a04', '#dc2626', '#9333ea', '#0891b2', '#f97316', '#4f46e5', '#db2777', '#64748b'] }]
        },
        options: { responsive: true, maintainAspectRatio: false }
    });

    const months = {};
    for (let i = 5; i >= 0; i--) {
        const d = new Date(); d.setMonth(d.getMonth() - i);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        months[key] = { label: d.toLocaleString('default', { month: 'short' }), income: 0, expense: 0 };
    }
    state.transactions.forEach(tx => {
        const k = tx.date.substring(0, 7);
        if (months[k]) {
            if (tx.type === 'Income') months[k].income += parseFloat(tx.amount);
            else months[k].expense += parseFloat(tx.amount);
        }
    });

    if (monthlyBarChart) monthlyBarChart.destroy();
    monthlyBarChart = new Chart(barCtx.getContext('2d'), {
        type: 'bar',
        data: {
            labels: Object.values(months).map(m => m.label),
            datasets: [{ label: 'Income', data: Object.values(months).map(m => m.income), backgroundColor: '#16a34a' }, { label: 'Expenses', data: Object.values(months).map(m => m.expense), backgroundColor: '#dc2626' }]
        },
        options: { responsive: true, maintainAspectRatio: false }
    });

    if (reportsTrendChart) reportsTrendChart.destroy();
    reportsTrendChart = new Chart(trendCtx.getContext('2d'), {
        type: 'line',
        data: {
            labels: Object.values(months).map(m => m.label),
            datasets: [{ label: 'Net', data: Object.values(months).map(m => m.income - m.expense), borderColor: '#2563eb', backgroundColor: 'rgba(37, 99, 235, 0.1)', fill: true }]
        },
        options: { responsive: true, maintainAspectRatio: false }
    });
}

function renderReports() {
    let inc = 0, exp = 0;
    const now = new Date();
    state.transactions.forEach(tx => {
        const d = new Date(tx.date);
        if (d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()) {
            if (tx.type === 'Income') inc += parseFloat(tx.amount);
            else exp += parseFloat(tx.amount);
        }
    });

    const incEl = document.getElementById('rep-monthly-income');
    if (incEl) incEl.textContent = formatCurrency(inc);
    
    const expEl = document.getElementById('rep-monthly-expense');
    if (expEl) expEl.textContent = formatCurrency(exp);
    
    const net = inc - exp;
    const netEl = document.getElementById('rep-net-savings');
    if (netEl) {
        netEl.textContent = formatCurrency(net);
        netEl.className = 'metric-value ' + (net >= 0 ? 'text-success' : 'text-danger');
    }
    
    const countEl = document.getElementById('rep-total-count');
    if (countEl) countEl.textContent = state.transactions.length;

    const csvBtn = document.getElementById('export-csv-btn');
    if (csvBtn) csvBtn.onclick = exportCSV;
}

function exportCSV() {
    let csv = 'ID,Type,Description,Category,Date,Amount\n';
    state.transactions.forEach(t => csv += `"${t.id}","${t.type}","${t.description}","${t.category}","${t.date}",${t.amount}\n`);
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'transactions.csv'; a.click();
}

function initTheme() {
    const toggle = document.getElementById('theme-toggle');
    const stToggle = document.getElementById('settings-dark-mode-toggle');
    if (state.settings.darkMode) {
        document.documentElement.setAttribute('data-theme', 'dark');
        if (toggle) {
            toggle.querySelector('.sun-icon').style.display = 'none';
            toggle.querySelector('.moon-icon').style.display = 'block';
        }
        if (stToggle) stToggle.checked = true;
    }
    if (toggle) {
        toggle.addEventListener('click', () => { state.settings.darkMode = !state.settings.darkMode; applyTheme(); saveSettings(); });
    }
    if (stToggle) {
        stToggle.addEventListener('change', () => { state.settings.darkMode = stToggle.checked; applyTheme(); saveSettings(); });
    }
}

function applyTheme() {
    const toggle = document.getElementById('theme-toggle');
    if (state.settings.darkMode) {
        document.documentElement.setAttribute('data-theme', 'dark');
        if (toggle) {
            toggle.querySelector('.sun-icon').style.display = 'none';
            toggle.querySelector('.moon-icon').style.display = 'block';
        }
    } else {
        document.documentElement.removeAttribute('data-theme');
        if (toggle) {
            toggle.querySelector('.sun-icon').style.display = 'block';
            toggle.querySelector('.moon-icon').style.display = 'none';
        }
    }
}

function initSettings() {
    const currencySelect = document.getElementById('currency-select');
    if (currencySelect) {
        currencySelect.value = state.settings.currency;
        currencySelect.onchange = (e) => { state.settings.currency = e.target.value; saveSettings(); renderAll(); };
    }

    const budgetForm = document.getElementById('budget-form');
    if (budgetForm) {
        budgetForm.onsubmit = (e) => {
            e.preventDefault();
            const inputVal = document.getElementById('monthly-budget-input');
            if (inputVal) {
                state.monthlyBudget = parseFloat(inputVal.value);
                saveBudget();
                renderAll();
                alert('Budget updated!');
            }
        };
    }

    const exportJsonBtn = document.getElementById('export-json-btn');
    if (exportJsonBtn) {
        exportJsonBtn.onclick = () => {
            const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state));
            const a = document.createElement('a'); a.href = dataStr; a.download = `financeos_backup_${new Date().toISOString().split('T')[0]}.json`; a.click();
        };
    }

    const importFile = document.getElementById('import-json-file');
    if (importFile) {
        importFile.onchange = (e) => {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = (evt) => {
                    try {
                        const parsed = JSON.parse(evt.target.result);
                        if (parsed.transactions) {
                            state = parsed;
                            saveTransactions(); saveRecurring(); saveGoals(); saveBudget(); saveSettings();
                            renderAll();
                            alert('Data restored successfully!');
                        }
                    } catch(err) { alert('Invalid JSON backup file.'); }
                };
                reader.readAsText(file);
            }
        };
    }

    const clearBtn = document.getElementById('clear-transactions-btn');
    if (clearBtn) {
        clearBtn.onclick = () => {
            showConfirmModal('Clear Data', 'Clear all transactions?', () => { 
                state.transactions = []; 
                saveTransactions(); 
                renderAll(); 
            });
        };
    }

    const resetBtn = document.getElementById('reset-app-btn');
    if (resetBtn) {
        resetBtn.onclick = () => {
            showConfirmModal('Reset App', 'Wipe everything?', () => { 
                localStorage.clear(); 
                location.reload(); 
            });
        };
    }
}

function escapeHtml(str) { return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }