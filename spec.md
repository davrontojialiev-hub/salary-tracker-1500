# Спецификация: Личный Финансовый Трекер (V1)

## Обзор проекта
Создать одностраничное веб-приложение для учета личных финансов из 3 файлов: `index.html`, `style.css`, `script.js`. Приложение должно работать локально в браузере, используя `localStorage` для хранения данных.

---

## 1. Файловая структура

```
project/
├── index.html      # Основная разметка
├── style.css       # Все стили
└── script.js       # Вся логика приложения
```

---

## 2. Детальная спецификация `index.html`

### 2.1 Базовая структура
```html
<!DOCTYPE html>
<html lang="ru">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Личный Финансовый Трекер</title>
    <link rel="stylesheet" href="style.css">
</head>
<body>
    <!-- Контент будет описан ниже -->
    <script src="script.js"></script>
</body>
</html>
```

### 2.2 Header (Шапка с сводкой)
Создать блок `<header>` с классом `app-header`, содержащий:
- Заголовок `<h1>` с текстом "Личный Финансовый Трекер"
- Блок `<div class="summary">` с тремя карточками:
  - `<div class="summary-card balance">` - Текущий баланс
    - `<div class="summary-label">Баланс</div>`
    - `<div class="summary-amount" id="total-balance">0 ₽</div>`
  - `<div class="summary-card income">` - Общие доходы
    - `<div class="summary-label">Доходы</div>`
    - `<div class="summary-amount" id="total-income">0 ₽</div>`
  - `<div class="summary-card expense">` - Общие расходы
    - `<div class="summary-label">Расходы</div>`
    - `<div class="summary-amount" id="total-expense">0 ₽</div>`

### 2.3 Main (Основная часть)
Создать блок `<main>` с классом `app-main`, содержащий два блока:

#### 2.3.1 Форма добавления транзакции
Блок `<div class="form-container">` с заголовком `<h2>Добавить транзакцию</h2>`

Форма `<form id="transaction-form">` содержит:
1. **Тип транзакции:**
   - `<div class="form-group">`
   - `<label>Тип операции</label>`
   - `<select id="transaction-type" required>`
     - `<option value="expense">Расход</option>`
     - `<option value="income">Доход</option>`

2. **Сумма:**
   - `<div class="form-group">`
   - `<label>Сумма (₽)</label>`
   - `<input type="number" id="transaction-amount" step="0.01" min="0.01" placeholder="0.00" required>`

3. **Категория:**
   - `<div class="form-group">`
   - `<label>Категория</label>`
   - `<select id="transaction-category" required>`
   - (Опции будут генерироваться динамически через JS в зависимости от типа)

4. **Дата:**
   - `<div class="form-group">`
   - `<label>Дата</label>`
   - `<input type="date" id="transaction-date" required>`
   - (По умолчанию - текущая дата)

5. **Комментарий (опционально):**
   - `<div class="form-group">`
   - `<label>Комментарий (необязательно)</label>`
   - `<input type="text" id="transaction-comment" placeholder="Описание транзакции">`

6. **Кнопка отправки:**
   - `<button type="submit" class="btn-submit">Добавить</button>`

#### 2.3.2 Список транзакций
Блок `<div class="transactions-container">` с заголовком `<h2>История операций</h2>`

Блок `<div id="transactions-list" class="transactions-list">`
- (Список будет генерироваться динамически через JS)
- Каждая транзакция будет иметь структуру:
```html
<div class="transaction-item" data-id="1234567890">
    <div class="transaction-info">
        <div class="transaction-category">Продукты</div>
        <div class="transaction-comment">Пятерочка</div>
        <div class="transaction-date">14.12.2026</div>
    </div>
    <div class="transaction-amount expense">-1 500 ₽</div>
    <button class="btn-delete" title="Удалить">×</button>
</div>
```

---

## 3. Детальная спецификация `style.css`

### 3.1 CSS Variables (Корневые переменные)
```css
:root {
    --color-bg: #f5f5f5;
    --color-white: #ffffff;
    --color-text: #333333;
    --color-text-light: #666666;
    
    --color-income: #4caf50;
    --color-income-light: #e8f5e9;
    
    --color-expense: #f44336;
    --color-expense-light: #ffebee;
    
    --color-balance: #2196f3;
    --color-balance-light: #e3f2fd;
    
    --color-border: #e0e0e0;
    --color-shadow: rgba(0, 0, 0, 0.1);
    
    --spacing-xs: 8px;
    --spacing-sm: 16px;
    --spacing-md: 24px;
    --spacing-lg: 32px;
    
    --border-radius: 8px;
    --transition: all 0.3s ease;
}
```

### 3.2 Базовые стили
```css
* {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
}

body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
    background-color: var(--color-bg);
    color: var(--color-text);
    line-height: 1.6;
    padding: var(--spacing-md);
}

h1 {
    font-size: 2rem;
    margin-bottom: var(--spacing-md);
    text-align: center;
}

h2 {
    font-size: 1.5rem;
    margin-bottom: var(--spacing-sm);
}
```

### 3.3 Header и Summary
```css
.app-header {
    max-width: 1200px;
    margin: 0 auto var(--spacing-lg);
}

.summary {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
    gap: var(--spacing-sm);
    margin-top: var(--spacing-md);
}

.summary-card {
    background: var(--color-white);
    padding: var(--spacing-md);
    border-radius: var(--border-radius);
    box-shadow: 0 2px 8px var(--color-shadow);
    text-align: center;
    transition: var(--transition);
}

.summary-card:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 12px var(--color-shadow);
}

.summary-label {
    font-size: 0.9rem;
    color: var(--color-text-light);
    margin-bottom: var(--spacing-xs);
    text-transform: uppercase;
    letter-spacing: 0.5px;
}

.summary-amount {
    font-size: 2rem;
    font-weight: bold;
}

.summary-card.balance .summary-amount {
    color: var(--color-balance);
}

.summary-card.income .summary-amount {
    color: var(--color-income);
}

.summary-card.expense .summary-amount {
    color: var(--color-expense);
}
```

### 3.4 Main Layout
```css
.app-main {
    max-width: 1200px;
    margin: 0 auto;
    display: grid;
    grid-template-columns: 1fr 2fr;
    gap: var(--spacing-lg);
}

@media (max-width: 768px) {
    .app-main {
        grid-template-columns: 1fr;
    }
}
```

### 3.5 Form Styles
```css
.form-container {
    background: var(--color-white);
    padding: var(--spacing-md);
    border-radius: var(--border-radius);
    box-shadow: 0 2px 8px var(--color-shadow);
    height: fit-content;
}

.form-group {
    margin-bottom: var(--spacing-sm);
}

.form-group label {
    display: block;
    margin-bottom: var(--spacing-xs);
    font-weight: 500;
    color: var(--color-text);
}

.form-group input,
.form-group select {
    width: 100%;
    padding: 12px;
    border: 2px solid var(--color-border);
    border-radius: var(--border-radius);
    font-size: 1rem;
    transition: var(--transition);
}

.form-group input:focus,
.form-group select:focus {
    outline: none;
    border-color: var(--color-balance);
}

.btn-submit {
    width: 100%;
    padding: 14px;
    background: var(--color-balance);
    color: white;
    border: none;
    border-radius: var(--border-radius);
    font-size: 1.1rem;
    font-weight: 600;
    cursor: pointer;
    transition: var(--transition);
    margin-top: var(--spacing-sm);
}

.btn-submit:hover {
    background: #1976d2;
    transform: translateY(-1px);
}

.btn-submit:active {
    transform: translateY(0);
}
```

### 3.6 Transactions List
```css
.transactions-container {
    background: var(--color-white);
    padding: var(--spacing-md);
    border-radius: var(--border-radius);
    box-shadow: 0 2px 8px var(--color-shadow);
}

.transactions-list {
    max-height: 600px;
    overflow-y: auto;
}

.transaction-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: var(--spacing-sm);
    border-bottom: 1px solid var(--color-border);
    transition: var(--transition);
}

.transaction-item:hover {
    background: var(--color-bg);
}

.transaction-item:last-child {
    border-bottom: none;
}

.transaction-info {
    flex: 1;
}

.transaction-category {
    font-weight: 600;
    font-size: 1.1rem;
    margin-bottom: 4px;
}

.transaction-comment {
    color: var(--color-text-light);
    font-size: 0.9rem;
    margin-bottom: 4px;
}

.transaction-date {
    color: var(--color-text-light);
    font-size: 0.85rem;
}

.transaction-amount {
    font-size: 1.3rem;
    font-weight: bold;
    margin-right: var(--spacing-sm);
}

.transaction-amount.income {
    color: var(--color-income);
}

.transaction-amount.expense {
    color: var(--color-expense);
}

.btn-delete {
    background: none;
    border: none;
    color: var(--color-text-light);
    font-size: 1.5rem;
    cursor: pointer;
    padding: 4px 8px;
    border-radius: 4px;
    transition: var(--transition);
    line-height: 1;
}

.btn-delete:hover {
    background: var(--color-expense-light);
    color: var(--color-expense);
}
```

### 3.7 Empty State
```css
.empty-state {
    text-align: center;
    padding: var(--spacing-lg);
    color: var(--color-text-light);
}

.empty-state::before {
    content: "📊";
    display: block;
    font-size: 3rem;
    margin-bottom: var(--spacing-sm);
}
```

---

## 4. Детальная спецификация `script.js`

### 4.1 Константы и конфигурация
```javascript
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
```

### 4.2 State Management
```javascript
// Глобальное состояние приложения
let state = {
    transactions: [],
    totalIncome: 0,
    totalExpense: 0,
    balance: 0
};
```

### 4.3 Функции работы с LocalStorage
```javascript
// Сохранение транзакций в localStorage
function saveToLocalStorage() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.transactions));
}

// Загрузка транзакций из localStorage
function loadFromLocalStorage() {
    const data = localStorage.getItem(STORAGE_KEY);
    if (data) {
        state.transactions = JSON.parse(data);
        calculateTotals();
    }
}
```

### 4.4 Функции расчета
```javascript
// Пересчет всех сумм
function calculateTotals() {
    state.totalIncome = state.transactions
        .filter(t => t.type === 'income')
        .reduce((sum, t) => sum + t.amount, 0);
    
    state.totalExpense = state.transactions
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0);
    
    state.balance = state.totalIncome - state.totalExpense;
}

// Форматирование числа в валюту
function formatCurrency(amount) {
    return new Intl.NumberFormat('ru-RU', {
        style: 'currency',
        currency: 'RUB',
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
    }).format(amount);
}

// Форматирование даты
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('ru-RU', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    });
}
```

### 4.5 Функции отрисовки UI
```javascript
// Обновление сводки в шапке
function updateSummary() {
    document.getElementById('total-balance').textContent = formatCurrency(state.balance);
    document.getElementById('total-income').textContent = formatCurrency(state.totalIncome);
    document.getElementById('total-expense').textContent = formatCurrency(state.totalExpense);
}

// Отрисовка списка транзакций
function renderTransactions() {
    const listContainer = document.getElementById('transactions-list');
    
    if (state.transactions.length === 0) {
        listContainer.innerHTML = '<div class="empty-state">Нет транзакций. Добавьте первую!</div>';
        return;
    }
    
    // Сортировка по дате (от новых к старым)
    const sortedTransactions = [...state.transactions].sort((a, b) => {
        return new Date(b.date) - new Date(a.date);
    });
    
    listContainer.innerHTML = sortedTransactions.map(transaction => {
        const amountClass = transaction.type === 'income' ? 'income' : 'expense';
        const amountSign = transaction.type === 'income' ? '+' : '-';
        const categoryLabel = getCategoryLabel(transaction.type, transaction.category);
        
        return `
            <div class="transaction-item" data-id="${transaction.id}">
                <div class="transaction-info">
                    <div class="transaction-category">${categoryLabel}</div>
                    ${transaction.comment ? `<div class="transaction-comment">${transaction.comment}</div>` : ''}
                    <div class="transaction-date">${formatDate(transaction.date)}</div>
                </div>
                <div class="transaction-amount ${amountClass}">
                    ${amountSign}${formatCurrency(transaction.amount)}
                </div>
                <button class="btn-delete" data-id="${transaction.id}" title="Удалить">×</button>
            </div>
        `;
    }).join('');
}

// Получение названия категории по value
function getCategoryLabel(type, categoryValue) {
    const categories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    const category = categories.find(c => c.value === categoryValue);
    return category ? category.label : categoryValue;
}
```

### 4.6 Функции управления категориями
```javascript
// Обновление списка категорий в зависимости от типа транзакции
function updateCategoryOptions() {
    const type = document.getElementById('transaction-type').value;
    const categorySelect = document.getElementById('transaction-category');
    const categories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    
    categorySelect.innerHTML = categories.map(cat => 
        `<option value="${cat.value}">${cat.label}</option>`
    ).join('');
}
```

### 4.7 Функции CRUD операций
```javascript
// Добавление новой транзакции
function addTransaction(transactionData) {
    const transaction = {
        id: Date.now().toString(),
        type: transactionData.type,
        amount: parseFloat(transactionData.amount),
        category: transactionData.category,
        date: transactionData.date,
        comment: transactionData.comment || ''
    };
    
    state.transactions.push(transaction);
    calculateTotals();
    saveToLocalStorage();
    updateSummary();
    renderTransactions();
}

// Удаление транзакции
function deleteTransaction(id) {
    if (confirm('Вы уверены, что хотите удалить эту транзакцию?')) {
        state.transactions = state.transactions.filter(t => t.id !== id);
        calculateTotals();
        saveToLocalStorage();
        updateSummary();
        renderTransactions();
    }
}
```

### 4.8 Event Listeners
```javascript
// Инициализация приложения
function initApp() {
    // Загрузка данных из localStorage
    loadFromLocalStorage();
    
    // Установка текущей даты по умолчанию
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('transaction-date').value = today;
    
    // Инициализация категорий
    updateCategoryOptions();
    
    // Отрисовка начального состояния
    updateSummary();
    renderTransactions();
    
    // Event Listener: Изменение типа транзакции
    document.getElementById('transaction-type').addEventListener('change', updateCategoryOptions);
    
    // Event Listener: Отправка формы
    document.getElementById('transaction-form').addEventListener('submit', (e) => {
        e.preventDefault();
        
        const transactionData = {
            type: document.getElementById('transaction-type').value,
            amount: document.getElementById('transaction-amount').value,
            category: document.getElementById('transaction-category').value,
            date: document.getElementById('transaction-date').value,
            comment: document.getElementById('transaction-comment').value
        };
        
        addTransaction(transactionData);
        
        // Сброс формы
        e.target.reset();
        document.getElementById('transaction-date').value = today;
        updateCategoryOptions();
    });
    
    // Event Listener: Удаление транзакции (делегирование событий)
    document.getElementById('transactions-list').addEventListener('click', (e) => {
        if (e.target.classList.contains('btn-delete')) {
            const id = e.target.dataset.id;
            deleteTransaction(id);
        }
    });
}

// Запуск приложения после загрузки DOM
document.addEventListener('DOMContentLoaded', initApp);
```

---

## 5. Требования к реализации

### 5.1 Обязательные функции
1. ✅ Добавление транзакций (доход/расход)
2. ✅ Автоматический пересчет баланса
3. ✅ Сохранение в localStorage
4. ✅ Загрузка данных при старте
5. ✅ Удаление транзакций
6. ✅ Динамическое изменение категорий
7. ✅ Форматирование валюты и дат
8. ✅ Адаптивный дизайн

### 5.2 Валидация данных
- Сумма должна быть > 0
- Все обязательные поля должны быть заполнены
- Дата не может быть пустой

### 5.3 Обработка ошибок
- Если localStorage недоступен - показать предупреждение
- Если данные повреждены - очистить и начать заново
- Обработать пустой список транзакций (показать сообщение)

### 5.4 UX требования
- Плавные переходы и анимации
- Визуальная обратная связь при действиях
- Подтверждение перед удалением
- Автофокус на первом поле формы
- Сброс формы после добавления

---

## 6. Тестовые сценарии

### Сценарий 1: Добавление расхода
1. Выбрать тип "Расход"
2. Ввести сумму "1500"
3. Выбрать категорию "Продукты"
4. Оставить дату по умолчанию
5. Ввести комментарий "Пятерочка"
6. Нажать "Добавить"
7. **Ожидаемый результат:** Транзакция добавлена, баланс уменьшился на 1500₽

### Сценарий 2: Добавление дохода
1. Выбрать тип "Доход"
2. Ввести сумму "50000"
3. Выбрать категорию "Зарплата"
4. Нажать "Добавить"
5. **Ожидаемый результат:** Транзакция добавлена, баланс увеличился на 50000₽

### Сценарий 3: Удаление транзакции
1. Нажать кнопку "×" на любой транзакции
2. Подтвердить удаление
3. **Ожидаемый результат:** Транзакция удалена, баланс пересчитан

### Сценарий 4: Сохранение данных
1. Добавить несколько транзакций
2. Перезагрузить страницу (F5)
3. **Ожидаемый результат:** Все данные сохранены и отображаются

### Сценарий 5: Адаптивность
1. Открыть приложение на мобильном устройстве
2. **Ожидаемый результат:** Форма и список расположены вертикально, интерфейс удобен

---

## 7. Дополнительные рекомендации

### 7.1 Производительность
- Использовать делегирование событий для списка транзакций
- Минимизировать DOM-операции
- Кэшировать ссылки на DOM-элементы

### 7.2 Безопасность
- Экранировать пользовательский ввод (comment) для предотвращения XSS
- Валидировать данные перед сохранением

### 7.3 Доступность (Accessibility)
- Все интерактивные элементы должны быть доступны с клавиатуры
- Использовать семантические HTML-теги
- Добавить aria-labels где необходимо

---

## 8. Критерии приемки (Definition of Done)

- [ ] Все три файла созданы и работают вместе
- [ ] Приложение открывается без ошибок в консоли
- [ ] Можно добавить доход и расход
- [ ] Баланс пересчитывается корректно
- [ ] Данные сохраняются после перезагрузки
- [ ] Можно удалить транзакцию
- [ ] Интерфейс адаптивен (мобильные + десктоп)
- [ ] Код чистый, читаемый, с комментариями
- [ ] Нет внешних зависимостей (только vanilla JS)

---

**Конец спецификации**