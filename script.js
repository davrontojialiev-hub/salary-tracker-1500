// Категории расходов
const EXPENSE_CATEGORIES = [
    { value: 'rent', label: '🏠 Аренда / Жилье' },
    { value: 'food', label: '🛒 Продукты питания' },
    { value: 'utilities', label: '💡 Коммунальные услуги' },
    { value: 'subscriptions', label: '📺 Подписки' },
    { value: 'transport', label: '🚌 Транспорт' },
    { value: 'entertainment', label: '🎮 Развлечения' },
    { value: 'health', label: '💊 Здоровье / Аптека' },
    { value: 'other_expense', label: '📦 Другое' }
];

// Категории доходов
const INCOME_CATEGORIES = [
    { value: 'salary', label: '💼 Зарплата' },
    { value: 'freelance', label: '💻 Подработка / Фриланс' },
    { value: 'bonus', label: '🎁 Премия' },
    { value: 'investments', label: '📈 Инвестиции / Дивиденды' },
    { value: 'gifts', label: '🎁 Подарки' },
    { value: 'other_income', label: '📦 Другое' }
];

const STORAGE_KEY = 'finance_tracker_transactions';
const RECENT_TRANSACTIONS_LIMIT = 5;

// Глобальное состояние приложения
const state = {
    transactions: [],
    totalIncome: 0,
    totalExpense: 0,
    balance: 0,
    storageAvailable: true
};

// Кэш общих DOM-элементов
const dom = {};

function showStorageWarning() {
    if (dom.storageWarning) {
        dom.storageWarning.hidden = false;
    }
}

function isValidTransaction(item) {
    return (
        item &&
        typeof item === 'object' &&
        typeof item.id === 'string' &&
        (item.type === 'income' || item.type === 'expense') &&
        typeof item.amount === 'number' &&
        Number.isFinite(item.amount) &&
        item.amount > 0 &&
        typeof item.category === 'string' &&
        item.category.length > 0 &&
        typeof item.date === 'string' &&
        item.date.length > 0
    );
}

function saveToLocalStorage() {
    if (!state.storageAvailable) return;
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state.transactions));
    } catch (error) {
        state.storageAvailable = false;
        showStorageWarning();
        console.warn('Не удалось сохранить данные в localStorage:', error);
    }
}

function loadFromLocalStorage() {
    try {
        const testKey = '__finance_tracker_test__';
        localStorage.setItem(testKey, '1');
        localStorage.removeItem(testKey);
    } catch (error) {
        state.storageAvailable = false;
        showStorageWarning();
        console.warn('localStorage недоступен:', error);
        return;
    }

    try {
        const data = localStorage.getItem(STORAGE_KEY);
        if (!data) return;

        const parsed = JSON.parse(data);
        if (!Array.isArray(parsed)) {
            throw new Error('Некорректный формат данных в localStorage');
        }

        state.transactions = parsed.filter(isValidTransaction);
        calculateTotals();
    } catch (error) {
        console.warn('Данные в localStorage повреждены и будут очищены:', error);
        state.transactions = [];
        try {
            localStorage.removeItem(STORAGE_KEY);
        } catch (_) {
            // Игнорируем ошибку очистки
        }
    }
}

function calculateTotals() {
    state.totalIncome = state.transactions
        .filter(t => t.type === 'income')
        .reduce((sum, t) => sum + t.amount, 0);

    state.totalExpense = state.transactions
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0);

    state.balance = state.totalIncome - state.totalExpense;
}

function formatCurrency(amount) {
    return new Intl.NumberFormat('ru-RU', {
        style: 'currency',
        currency: 'RUB',
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
    }).format(amount);
}

function parseLocalDate(dateString) {
    const parts = dateString.split('-');
    if (parts.length === 3) {
        return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    }
    return new Date(dateString);
}

function formatDate(dateString) {
    return parseLocalDate(dateString).toLocaleDateString('ru-RU', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    });
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function getTodayDateString() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function getCategoryLabel(type, categoryValue) {
    const categories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    const category = categories.find(c => c.value === categoryValue);
    return category ? category.label : escapeHtml(categoryValue);
}

function sortByDateDesc(transactions) {
    return [...transactions].sort((a, b) => {
        const dateDiff = parseLocalDate(b.date) - parseLocalDate(a.date);
        if (dateDiff !== 0) return dateDiff;
        return Number(b.id) - Number(a.id);
    });
}

function renderTransactionItems(container, transactions, emptyMessage) {
    if (!container) return;

    if (transactions.length === 0) {
        container.innerHTML = `<div class="empty-state">${emptyMessage}</div>`;
        return;
    }

    container.innerHTML = transactions.map(transaction => {
        const amountClass = transaction.type === 'income' ? 'income' : 'expense';
        const amountSign = transaction.type === 'income' ? '+' : '-';
        const categoryLabel = getCategoryLabel(transaction.type, transaction.category);
        const safeComment = transaction.comment ? escapeHtml(transaction.comment) : '';
        const safeId = escapeHtml(transaction.id);

        return `
            <div class="transaction-item" data-id="${safeId}">
                <div class="transaction-info">
                    <div class="transaction-category">${categoryLabel}</div>
                    ${safeComment ? `<div class="transaction-comment">${safeComment}</div>` : ''}
                    <div class="transaction-date">${formatDate(transaction.date)}</div>
                </div>
                <div class="transaction-amount ${amountClass}">
                    ${amountSign}${formatCurrency(transaction.amount)}
                </div>
                <button type="button" class="btn-delete" data-id="${safeId}" title="Удалить" aria-label="Удалить транзакцию">×</button>
            </div>
        `;
    }).join('');
}

function deleteTransaction(id, onAfterDelete) {
    if (confirm('Вы уверены, что хотите удалить эту транзакцию?')) {
        state.transactions = state.transactions.filter(t => t.id !== id);
        calculateTotals();
        saveToLocalStorage();
        if (typeof onAfterDelete === 'function') {
            onAfterDelete();
        }
    }
}

// ==========================================
// Страница 1: Главная (index.html)
// ==========================================
function initHomePage() {
    dom.totalBalance = document.getElementById('total-balance');
    dom.totalIncome = document.getElementById('total-income');
    dom.totalExpense = document.getElementById('total-expense');
    dom.form = document.getElementById('transaction-form');
    dom.typeSelect = document.getElementById('transaction-type');
    dom.amountInput = document.getElementById('transaction-amount');
    dom.categorySelect = document.getElementById('transaction-category');
    dom.dateInput = document.getElementById('transaction-date');
    dom.commentInput = document.getElementById('transaction-comment');
    dom.transactionsList = document.getElementById('transactions-list');

    function updateSummary() {
        dom.totalBalance.textContent = formatCurrency(state.balance);
        dom.totalIncome.textContent = formatCurrency(state.totalIncome);
        dom.totalExpense.textContent = formatCurrency(state.totalExpense);
    }

    function updateCategoryOptions() {
        const type = dom.typeSelect.value;
        const categories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
        dom.categorySelect.innerHTML = categories.map(cat =>
            `<option value="${cat.value}">${cat.label}</option>`
        ).join('');
    }

    function renderHomeTransactions() {
        const recent = sortByDateDesc(state.transactions).slice(0, RECENT_TRANSACTIONS_LIMIT);
        renderTransactionItems(dom.transactionsList, recent, 'Нет транзакций. Добавьте первую!');
    }

    function addTransaction(transactionData) {
        const amount = parseFloat(transactionData.amount);
        if (!Number.isFinite(amount) || amount <= 0 || !transactionData.date || !transactionData.category) {
            return false;
        }

        const transaction = {
            id: Date.now().toString(),
            type: transactionData.type === 'income' ? 'income' : 'expense',
            amount,
            category: transactionData.category,
            date: transactionData.date,
            comment: (transactionData.comment || '').trim()
        };

        state.transactions.push(transaction);
        calculateTotals();
        saveToLocalStorage();
        updateSummary();
        renderHomeTransactions();
        return true;
    }

    dom.dateInput.value = getTodayDateString();
    updateCategoryOptions();
    updateSummary();
    renderHomeTransactions();
    dom.typeSelect.focus();

    dom.typeSelect.addEventListener('change', updateCategoryOptions);

    dom.form.addEventListener('submit', (e) => {
        e.preventDefault();
        const transactionData = {
            type: dom.typeSelect.value,
            amount: dom.amountInput.value,
            category: dom.categorySelect.value,
            date: dom.dateInput.value,
            comment: dom.commentInput.value
        };

        if (addTransaction(transactionData)) {
            dom.form.reset();
            dom.dateInput.value = getTodayDateString();
            updateCategoryOptions();
            dom.typeSelect.focus();
        }
    });

    dom.transactionsList.addEventListener('click', (e) => {
        const deleteBtn = e.target.closest('.btn-delete');
        if (deleteBtn) {
            deleteTransaction(deleteBtn.dataset.id, () => {
                updateSummary();
                renderHomeTransactions();
            });
        }
    });
}

// ==========================================
// Страница 2: Транзакции с фильтрами (transactions.html)
// ==========================================
function initTransactionsPage() {
    dom.filterType = document.getElementById('filter-type');
    dom.filterCategory = document.getElementById('filter-category');
    dom.filterDateFrom = document.getElementById('filter-date-from');
    dom.filterDateTo = document.getElementById('filter-date-to');
    dom.filterSearch = document.getElementById('filter-search');
    dom.filterSort = document.getElementById('filter-sort');
    dom.resetFiltersBtn = document.getElementById('reset-filters');
    dom.filterSummary = document.getElementById('filter-summary');
    dom.transactionsList = document.getElementById('transactions-list');

    function populateFilterCategories() {
        const selectedType = dom.filterType.value;
        const previousCategory = dom.filterCategory.value;

        let optionsHtml = '<option value="all">Все категории</option>';
        if (selectedType === 'expense') {
            optionsHtml += EXPENSE_CATEGORIES.map(c => `<option value="${c.value}">${c.label}</option>`).join('');
        } else if (selectedType === 'income') {
            optionsHtml += INCOME_CATEGORIES.map(c => `<option value="${c.value}">${c.label}</option>`).join('');
        } else {
            optionsHtml += '<optgroup label="Расходы">' +
                EXPENSE_CATEGORIES.map(c => `<option value="${c.value}">${c.label}</option>`).join('') +
                '</optgroup>';
            optionsHtml += '<optgroup label="Доходы">' +
                INCOME_CATEGORIES.map(c => `<option value="${c.value}">${c.label}</option>`).join('') +
                '</optgroup>';
        }

        dom.filterCategory.innerHTML = optionsHtml;
        const hasPrevious = Array.from(dom.filterCategory.options).some(opt => opt.value === previousCategory);
        dom.filterCategory.value = hasPrevious ? previousCategory : 'all';
    }

    function getFilteredTransactions() {
        const type = dom.filterType.value;
        const category = dom.filterCategory.value;
        const dateFrom = dom.filterDateFrom.value;
        const dateTo = dom.filterDateTo.value;
        const search = dom.filterSearch.value.trim().toLowerCase();
        const sort = dom.filterSort.value;

        const filtered = state.transactions.filter(t => {
            if (type !== 'all' && t.type !== type) return false;
            if (category !== 'all' && t.category !== category) return false;
            if (dateFrom && t.date < dateFrom) return false;
            if (dateTo && t.date > dateTo) return false;
            if (search) {
                const commentMatch = (t.comment || '').toLowerCase().includes(search);
                const categoryMatch = getCategoryLabel(t.type, t.category).toLowerCase().includes(search);
                if (!commentMatch && !categoryMatch) return false;
            }
            return true;
        });

        return filtered.sort((a, b) => {
            if (sort === 'date-asc') {
                const diff = parseLocalDate(a.date) - parseLocalDate(b.date);
                return diff !== 0 ? diff : Number(a.id) - Number(b.id);
            }
            if (sort === 'amount-desc') return b.amount - a.amount;
            if (sort === 'amount-asc') return a.amount - b.amount;
            // По умолчанию: date-desc
            const diff = parseLocalDate(b.date) - parseLocalDate(a.date);
            return diff !== 0 ? diff : Number(b.id) - Number(a.id);
        });
    }

    function renderFilteredView() {
        const filtered = getFilteredTransactions();
        const incomeSum = filtered.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
        const expenseSum = filtered.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
        const netSum = incomeSum - expenseSum;

        dom.filterSummary.innerHTML = `
            <span>Найдено: <strong>${filtered.length}</strong></span>
            <span>Доходы: <strong class="text-income">${formatCurrency(incomeSum)}</strong></span>
            <span>Расходы: <strong class="text-expense">${formatCurrency(expenseSum)}</strong></span>
            <span>Итог: <strong>${formatCurrency(netSum)}</strong></span>
        `;

        const emptyMsg = state.transactions.length === 0
            ? 'Нет транзакций. Добавьте первую на главной странице!'
            : 'По выбранным фильтрам ничего не найдено.';
        renderTransactionItems(dom.transactionsList, filtered, emptyMsg);
    }

    // Чтение ?search=... из URL (при переходе из верхней строки поиска)
    const urlParams = new URLSearchParams(window.location.search);
    const initialSearch = urlParams.get('search');
    if (initialSearch) {
        dom.filterSearch.value = initialSearch;
        if (dom.topbarSearch) dom.topbarSearch.value = initialSearch;
    }

    populateFilterCategories();
    renderFilteredView();

    dom.filterType.addEventListener('change', () => {
        populateFilterCategories();
        renderFilteredView();
    });

    [dom.filterCategory, dom.filterDateFrom, dom.filterDateTo, dom.filterSort].forEach(el => {
        el.addEventListener('change', renderFilteredView);
    });

    dom.filterSearch.addEventListener('input', () => {
        if (dom.topbarSearch) dom.topbarSearch.value = dom.filterSearch.value;
        renderFilteredView();
    });

    if (dom.topbarSearch) {
        dom.topbarSearch.addEventListener('input', () => {
            dom.filterSearch.value = dom.topbarSearch.value;
            renderFilteredView();
        });
    }

    dom.resetFiltersBtn.addEventListener('click', () => {
        dom.filterType.value = 'all';
        populateFilterCategories();
        dom.filterCategory.value = 'all';
        dom.filterDateFrom.value = '';
        dom.filterDateTo.value = '';
        dom.filterSearch.value = '';
        if (dom.topbarSearch) dom.topbarSearch.value = '';
        dom.filterSort.value = 'date-desc';
        renderFilteredView();
    });

    dom.transactionsList.addEventListener('click', (e) => {
        const deleteBtn = e.target.closest('.btn-delete');
        if (deleteBtn) {
            deleteTransaction(deleteBtn.dataset.id, renderFilteredView);
        }
    });
}

// ==========================================
// Страница 3: Аналитика (analytics.html)
// ==========================================
function initAnalyticsPage() {
    dom.periodSelect = document.getElementById('analytics-period');
    dom.kpiBalance = document.getElementById('kpi-balance');
    dom.kpiIncome = document.getElementById('kpi-income');
    dom.kpiAvgIncome = document.getElementById('kpi-avg-income');
    dom.kpiExpense = document.getElementById('kpi-expense');
    dom.kpiAvgExpense = document.getElementById('kpi-avg-expense');
    dom.kpiSavingsRate = document.getElementById('kpi-savings-rate');
    dom.kpiCount = document.getElementById('kpi-count');
    dom.expenseBreakdown = document.getElementById('expense-breakdown');
    dom.incomeBreakdown = document.getElementById('income-breakdown');
    dom.monthlyDynamics = document.getElementById('monthly-dynamics');

    function filterByPeriod(transactions, period) {
        if (period === 'all') return transactions;

        const now = new Date();
        const currentYear = now.getFullYear();
        const currentMonth = now.getMonth();

        return transactions.filter(t => {
            const d = parseLocalDate(t.date);
            if (period === 'current-month') {
                return d.getFullYear() === currentYear && d.getMonth() === currentMonth;
            }
            if (period === 'last-month') {
                const lastMonthDate = new Date(currentYear, currentMonth - 1, 1);
                return d.getFullYear() === lastMonthDate.getFullYear() && d.getMonth() === lastMonthDate.getMonth();
            }
            if (period === 'last-30-days') {
                const cutoff = new Date(now);
                cutoff.setDate(cutoff.getDate() - 30);
                cutoff.setHours(0, 0, 0, 0);
                return d >= cutoff;
            }
            return true;
        });
    }

    function renderCategoryBreakdown(container, transactions, type) {
        const items = transactions.filter(t => t.type === type);
        if (items.length === 0) {
            container.innerHTML = `<div class="empty-state">Нет данных за выбранный период</div>`;
            return;
        }

        const total = items.reduce((sum, t) => sum + t.amount, 0);
        const byCategory = new Map();

        items.forEach(t => {
            byCategory.set(t.category, (byCategory.get(t.category) || 0) + t.amount);
        });

        const sorted = Array.from(byCategory.entries()).sort((a, b) => b[1] - a[1]);
        const TOTAL_SEGMENTS = 20;

        container.innerHTML = sorted.map(([category, amount]) => {
            const percent = total > 0 ? Math.round((amount / total) * 100) : 0;
            const filledCount = Math.round((percent / 100) * TOTAL_SEGMENTS);
            const label = getCategoryLabel(type, category);
            const segmentsHtml = Array.from({ length: TOTAL_SEGMENTS }, (_, idx) => {
                const isFilled = idx < filledCount;
                return `<span class="segment-pill${isFilled ? ` filled ${type}` : ''}"></span>`;
            }).join('');

            return `
                <div class="breakdown-item">
                    <div class="breakdown-header">
                        <span class="breakdown-name">${label}</span>
                        <span class="breakdown-meta">${formatCurrency(amount)} · ${percent}%</span>
                    </div>
                    <div class="segmented-bar" aria-label="${label}: ${percent}%">
                        ${segmentsHtml}
                    </div>
                </div>
            `;
        }).join('');
    }

    function renderMonthlyDynamics(transactions) {
        if (transactions.length === 0) {
            dom.monthlyDynamics.innerHTML = `<div class="empty-state">Нет данных для построения динамики</div>`;
            return;
        }

        const byMonth = new Map();
        transactions.forEach(t => {
            const d = parseLocalDate(t.date);
            const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
            if (!byMonth.has(key)) {
                byMonth.set(key, { income: 0, expense: 0, dateObj: new Date(d.getFullYear(), d.getMonth(), 1) });
            }
            const entry = byMonth.get(key);
            if (t.type === 'income') entry.income += t.amount;
            else entry.expense += t.amount;
        });

        const sortedMonths = Array.from(byMonth.entries()).sort((a, b) => b[0].localeCompare(a[0]));
        const maxVal = Math.max(
            ...sortedMonths.map(([, v]) => Math.max(v.income, v.expense)),
            1
        );

        dom.monthlyDynamics.innerHTML = sortedMonths.map(([, data]) => {
            const monthLabel = data.dateObj.toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' });
            const capitalizedLabel = monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1);
            const incomeWidth = Math.round((data.income / maxVal) * 100);
            const expenseWidth = Math.round((data.expense / maxVal) * 100);

            return `
                <div class="monthly-row">
                    <div class="monthly-label">${capitalizedLabel}</div>
                    <div class="monthly-bars">
                        <div class="monthly-bar income" style="width: ${incomeWidth}%" title="Доходы: ${formatCurrency(data.income)}"></div>
                        <div class="monthly-bar expense" style="width: ${expenseWidth}%" title="Расходы: ${formatCurrency(data.expense)}"></div>
                    </div>
                    <div class="monthly-values">
                        <div class="income">+${formatCurrency(data.income)}</div>
                        <div class="expense">-${formatCurrency(data.expense)}</div>
                    </div>
                </div>
            `;
        }).join('');
    }

    function renderAnalytics() {
        const filtered = filterByPeriod(state.transactions, dom.periodSelect.value);
        const incomes = filtered.filter(t => t.type === 'income');
        const expenses = filtered.filter(t => t.type === 'expense');

        const totalIncome = incomes.reduce((s, t) => s + t.amount, 0);
        const totalExpense = expenses.reduce((s, t) => s + t.amount, 0);
        const balance = totalIncome - totalExpense;
        const avgIncome = incomes.length > 0 ? totalIncome / incomes.length : 0;
        const avgExpense = expenses.length > 0 ? totalExpense / expenses.length : 0;
        const savingsRate = totalIncome > 0 ? Math.round(((totalIncome - totalExpense) / totalIncome) * 100) : 0;

        dom.kpiBalance.textContent = formatCurrency(balance);
        dom.kpiIncome.textContent = formatCurrency(totalIncome);
        dom.kpiAvgIncome.textContent = `Средний: ${formatCurrency(avgIncome)}`;
        dom.kpiExpense.textContent = formatCurrency(totalExpense);
        dom.kpiAvgExpense.textContent = `Средний: ${formatCurrency(avgExpense)}`;
        dom.kpiSavingsRate.textContent = `${savingsRate}%`;
        dom.kpiCount.textContent = `Операций: ${filtered.length}`;

        renderCategoryBreakdown(dom.expenseBreakdown, filtered, 'expense');
        renderCategoryBreakdown(dom.incomeBreakdown, filtered, 'income');
        renderMonthlyDynamics(filtered);
    }

    renderAnalytics();
    dom.periodSelect.addEventListener('change', renderAnalytics);
}

// ==========================================
// Инициализация приложения
// ==========================================
function initApp() {
    dom.storageWarning = document.getElementById('storage-warning');
    dom.topbarSearch = document.getElementById('topbar-search');
    dom.currentDatePill = document.getElementById('current-date-pill');

    if (dom.currentDatePill) {
        const formattedToday = new Date().toLocaleDateString('ru-RU', {
            day: 'numeric',
            month: 'short',
            year: 'numeric'
        });
        dom.currentDatePill.textContent = `📅 ${formattedToday}`;
    }

    loadFromLocalStorage();

    const page = document.body.dataset.page || 'home';
    if (dom.topbarSearch && page !== 'transactions') {
        dom.topbarSearch.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                const query = dom.topbarSearch.value.trim();
                window.location.href = query
                    ? `transactions.html?search=${encodeURIComponent(query)}`
                    : 'transactions.html';
            }
        });
    }

    if (page === 'home') {
        initHomePage();
    } else if (page === 'transactions') {
        initTransactionsPage();
    } else if (page === 'analytics') {
        initAnalyticsPage();
    }
}

document.addEventListener('DOMContentLoaded', initApp);
