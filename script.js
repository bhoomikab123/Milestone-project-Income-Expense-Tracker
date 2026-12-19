
// ==========================================
// MONEY MATE - INCOME & EXPENSE TRACKER
// ==========================================

// DOM Elements
const transactionForm = document.getElementById("transactionForm");
const descriptionInput = document.getElementById("description");
const amountInput = document.getElementById("amount");
const typeInput = document.getElementById("type");
const categoryInput = document.getElementById("category");
const dateInput = document.getElementById("date");

const transactionList = document.getElementById("transactionList");
const emptyState = document.getElementById("emptyState");

const balanceElement = document.getElementById("balance");
const incomeElement = document.getElementById("income");
const expenseElement = document.getElementById("expense");

const submitBtn = document.getElementById("submitBtn");
const cancelBtn = document.getElementById("cancelBtn");
const formHeading = document.getElementById("formHeading");

const searchInput = document.getElementById("searchInput");
const filterType = document.getElementById("filterType");
const filterCategory = document.getElementById("filterCategory");

// ==========================================
// APPLICATION STATE
// ==========================================

// Load transactions from localStorage
const loadTransactions = () => {
    try {
        const saved = JSON.parse(
            localStorage.getItem("moneyMateTransactions")
        );

        return Array.isArray(saved) ? saved : [];
    } catch (error) {
        console.error("Unable to load transactions:", error);
        return [];
    }
};

let transactions = loadTransactions();
let editingId = null;

// Save transactions
const saveTransactions = () => {
    localStorage.setItem(
        "moneyMateTransactions",
        JSON.stringify(transactions)
    );
};

// ==========================================
// DATE AND CURRENCY HELPERS
// ==========================================

// Get today's date in local timezone
const getToday = () => {
    const today = new Date();
    const offset = today.getTimezoneOffset();

    return new Date(today.getTime() - offset * 60000)
        .toISOString()
        .split("T")[0];
};

// Set default date
dateInput.value = getToday();

// Display current date
document.getElementById("todayDate").textContent =
    new Date().toLocaleDateString("en-IN", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
    });

// Format currency
const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2
    }).format(amount);
};

// Format transaction date
const formatDate = (date) => {
    return new Date(date + "T00:00:00").toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
};

// ==========================================
// CALCULATE SUMMARY
// ==========================================

const calculateSummary = () => {

    const income = transactions
        .filter(({ type }) => type === "income")
        .reduce((total, transaction) => total + transaction.amount, 0);

    const expense = transactions
        .filter(({ type }) => type === "expense")
        .reduce((total, transaction) => total + transaction.amount, 0);

    const balance = income - expense;

    return { income, expense, balance };
};

// Update summary cards
const updateSummary = () => {

    const { income, expense, balance } = calculateSummary();

    incomeElement.textContent = formatCurrency(income);
    expenseElement.textContent = formatCurrency(expense);
    balanceElement.textContent = formatCurrency(balance);

    balanceElement.style.color =
        balance < 0 ? "var(--red)" : "var(--green)";
};

// ==========================================
// FORM VALIDATION
// ==========================================

const clearErrors = () => {
    document.querySelectorAll(".error").forEach(error => {
        error.textContent = "";
    });
};

const validateForm = () => {

    clearErrors();

    let isValid = true;

    const description = descriptionInput.value.trim();
    const amount = Number(amountInput.value);
    const date = dateInput.value;

    if (!description) {
        document.getElementById("descriptionError").textContent =
            "Please enter a description.";

        isValid = false;
    }

    if (
        amountInput.value.trim() === "" ||
        !Number.isFinite(amount) ||
        amount <= 0
    ) {
        document.getElementById("amountError").textContent =
            "Amount must be greater than zero.";

        isValid = false;
    }

    if (!date) {
        document.getElementById("dateError").textContent =
            "Please select a date.";

        isValid = false;
    } else {
        const selectedDate = new Date(date + "T00:00:00");

        if (Number.isNaN(selectedDate.getTime())) {
            document.getElementById("dateError").textContent =
                "Please enter a valid date.";

            isValid = false;
        }
    }

    return isValid;
};

// ==========================================
// ADD OR UPDATE TRANSACTION
// ==========================================

transactionForm.addEventListener("submit", (event) => {

    event.preventDefault();

    if (!validateForm()) {
        return;
    }

    const transaction = {
        id: editingId || crypto.randomUUID(),
        description: descriptionInput.value.trim(),
        amount: Number(amountInput.value),
        type: typeInput.value,
        category: categoryInput.value,
        date: dateInput.value
    };

    if (editingId) {

        transactions = transactions.map(item =>
            item.id === editingId ? transaction : item
        );

    } else {

        transactions.push(transaction);

    }

    saveTransactions();

    resetForm();
    renderApp();
});

// ==========================================
// RESET FORM
// ==========================================

const resetForm = () => {

    transactionForm.reset();

    dateInput.value = getToday();

    editingId = null;

    formHeading.textContent = "Add Transaction";
    submitBtn.textContent = "+ Add Transaction";

    cancelBtn.classList.add("hidden");

    clearErrors();
};

// Cancel editing
cancelBtn.addEventListener("click", resetForm);

// ==========================================
// DELETE TRANSACTION
// ==========================================

const deleteTransaction = (id) => {

    const confirmed = confirm(
        "Are you sure you want to delete this transaction?"
    );

    if (!confirmed) return;

    transactions = transactions.filter(
        transaction => transaction.id !== id
    );

    saveTransactions();
    renderApp();

    if (editingId === id) {
        resetForm();
    }
};

// ==========================================
// EDIT TRANSACTION
// ==========================================

const editTransaction = (id) => {

    const transaction = transactions.find(
        item => item.id === id
    );

    if (!transaction) return;

    editingId = id;

    descriptionInput.value = transaction.description;
    amountInput.value = transaction.amount;
    typeInput.value = transaction.type;
    categoryInput.value = transaction.category;
    dateInput.value = transaction.date;

    formHeading.textContent = "Edit Transaction";
    submitBtn.textContent = "Update Transaction";

    cancelBtn.classList.remove("hidden");

    clearErrors();

    document.querySelector(".form-panel").scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
};

// ==========================================
// FILTER AND SEARCH TRANSACTIONS
// ==========================================

const getFilteredTransactions = () => {

    const search = searchInput.value.trim().toLowerCase();
    const selectedType = filterType.value;
    const selectedCategory = filterCategory.value;

    return transactions.filter(transaction => {

        const matchesSearch =
            transaction.description.toLowerCase().includes(search) ||
            transaction.category.toLowerCase().includes(search);

        const matchesType =
            selectedType === "all" ||
            transaction.type === selectedType;

        const matchesCategory =
            selectedCategory === "all" ||
            transaction.category === selectedCategory;

        return matchesSearch && matchesType && matchesCategory;

    });
};

// ==========================================
// DISPLAY TRANSACTIONS
// ==========================================

const renderTransactions = () => {

    const filteredTransactions = getFilteredTransactions();

    transactionList.innerHTML = "";

    document.getElementById("transactionCount").textContent =
        `${filteredTransactions.length} Transactions`;

    if (filteredTransactions.length === 0) {

        emptyState.classList.remove("hidden");

        if (transactions.length > 0) {
            emptyState.querySelector("h3").textContent =
                "No matching transactions";

            emptyState.querySelector("p").textContent =
                "Try changing your search or filters.";
        } else {
            emptyState.querySelector("h3").textContent =
                "No transactions yet";

            emptyState.querySelector("p").textContent =
                "Start tracking your money by adding your first transaction.";
        }

        return;
    }

    emptyState.classList.add("hidden");

    // Display newest transactions first
    const sortedTransactions = [...filteredTransactions].sort(
        (a, b) => b.date.localeCompare(a.date)
    );

    sortedTransactions.forEach(transaction => {

        const row = document.createElement("tr");

        const isIncome = transaction.type === "income";

        const amountClass = isIncome
            ? "income-amount"
            : "expense-amount";

        const badgeClass = isIncome
            ? "income-badge"
            : "expense-badge";

        const sign = isIncome ? "+" : "-";

        // Create cells safely using textContent
        const descriptionCell = document.createElement("td");
        descriptionCell.textContent = transaction.description;

        const categoryCell = document.createElement("td");
        categoryCell.textContent = transaction.category;

        const dateCell = document.createElement("td");
        dateCell.textContent = formatDate(transaction.date);

        const amountCell = document.createElement("td");
        amountCell.className = amountClass;
        amountCell.textContent =
            `${sign}${formatCurrency(transaction.amount)}`;

        const typeCell = document.createElement("td");
        const badge = document.createElement("span");

        badge.className = `type-badge ${badgeClass}`;
        badge.textContent = isIncome ? "Income" : "Expense";

        typeCell.appendChild(badge);

        const actionCell = document.createElement("td");
        const actions = document.createElement("div");

        actions.className = "action-buttons";

        const editButton = document.createElement("button");
        editButton.className = "edit-btn";
        editButton.textContent = "Edit";
        editButton.setAttribute(
            "aria-label",
            `Edit ${transaction.description}`
        );

        editButton.addEventListener("click", () => {
            editTransaction(transaction.id);
        });

        const deleteButton = document.createElement("button");
        deleteButton.className = "delete-btn";
        deleteButton.textContent = "Delete";
        deleteButton.setAttribute(
            "aria-label",
            `Delete ${transaction.description}`
        );

        deleteButton.addEventListener("click", () => {
            deleteTransaction(transaction.id);
        });

        actions.append(editButton, deleteButton);
        actionCell.appendChild(actions);

        row.append(
            descriptionCell,
            categoryCell,
            dateCell,
            amountCell,
            typeCell,
            actionCell
        );

        transactionList.appendChild(row);
    });
};

// ==========================================
// EXPENSE CATEGORY CHART
// ==========================================

const drawExpenseChart = () => {

    const canvas = document.getElementById("expenseChart");
    const ctx = canvas.getContext("2d");

    const legend = document.getElementById("chartLegend");

    const categories = {};

    transactions
        .filter(transaction => transaction.type === "expense")
        .forEach(transaction => {

            categories[transaction.category] =
                (categories[transaction.category] || 0) +
                transaction.amount;

        });

    const entries = Object.entries(categories);
    const total = entries.reduce(
        (sum, [, amount]) => sum + amount, 0
    );

    const colors = [
        "#635bff",
        "#16a779",
        "#e65b66",
        "#f4ad45",
        "#3295d8",
        "#b66bdb",
        "#e47cba",
        "#45b6b0",
        "#8b91a3"
    ];

    const width = 300;
    const height = 190;
    const pixelRatio = window.devicePixelRatio || 1;

    canvas.width = width * pixelRatio;
    canvas.height = height * pixelRatio;
    canvas.style.width = "100%";
    canvas.style.maxWidth = `${width}px`;
    canvas.style.height = `${height}px`;

    ctx.scale(pixelRatio, pixelRatio);
    ctx.clearRect(0, 0, width, height);

    legend.innerHTML = "";

    if (total === 0) {

        ctx.fillStyle = getComputedStyle(document.body)
            .getPropertyValue("--muted");

        ctx.font = "13px DM Sans";
        ctx.textAlign = "center";

        ctx.fillText(
            "No expense data available",
            width / 2,
            height / 2
        );

        return;
    }

    const centerX = width / 2;
    const centerY = height / 2;
    const radius = 76;
    const innerRadius = 49;

    let startAngle = -Math.PI / 2;

    entries.forEach(([category, amount], index) => {

        const sliceAngle = (amount / total) * Math.PI * 2;
        const endAngle = startAngle + sliceAngle;

        ctx.beginPath();

        ctx.arc(
            centerX,
            centerY,
            radius,
            startAngle,
            endAngle
        );

        ctx.arc(
            centerX,
            centerY,
            innerRadius,
            endAngle,
            startAngle,
            true
        );

        ctx.closePath();
        ctx.fillStyle = colors[index % colors.length];
        ctx.fill();

        startAngle = endAngle;

        // Chart legend
        const item = document.createElement("div");
        item.className = "legend-item";

        const color = document.createElement("span");
        color.className = "legend-color";
        color.style.backgroundColor =
            colors[index % colors.length];

        const label = document.createElement("span");
        label.textContent =
            `${category}: ${formatCurrency(amount)}`;

        item.append(color, label);
        legend.appendChild(item);
    });

    // Center text
    ctx.fillStyle = getComputedStyle(document.body)
        .getPropertyValue("--text");

    ctx.font = "bold 15px DM Sans";
    ctx.textAlign = "center";

    ctx.fillText(
        formatCurrency(total),
        centerX,
        centerY + 4
    );

};

// ==========================================
// CSV EXPORT
// ==========================================

const exportCSV = () => {

    if (transactions.length === 0) {
        alert("No transactions available to export.");
        return;
    }

    const headers = [
        "Description",
        "Amount",
        "Type",
        "Category",
        "Date"
    ];

    const escapeCSV = (value) => {
        const text = String(value);

        return `"${text.replace(/"/g, '""')}"`;
    };

    const rows = transactions.map(transaction => [
        transaction.description,
        transaction.amount,
        transaction.type,
        transaction.category,
        transaction.date
    ]);

    const csvContent = [
        headers,
        ...rows
    ].map(row =>
        row.map(escapeCSV).join(",")
    ).join("\n");

    const blob = new Blob(
        ["\uFEFF" + csvContent],
        { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = "MoneyMate_Transactions.csv";

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
};

// Export button
document.getElementById("exportBtn").addEventListener(
    "click",
    exportCSV
);

// ==========================================
// DARK / LIGHT MODE
// ==========================================

const themeToggle = document.getElementById("themeToggle");

const applyTheme = (theme) => {

    document.body.classList.toggle("dark", theme === "dark");

    themeToggle.textContent =
        theme === "dark" ? "☀️" : "🌙";

    themeToggle.setAttribute(
        "aria-label",
        theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
    );

    drawExpenseChart();
};

const savedTheme = localStorage.getItem("moneyMateTheme") || "light";

applyTheme(savedTheme);

themeToggle.addEventListener("click", () => {

    const newTheme = document.body.classList.contains("dark")
        ? "light"
        : "dark";

    localStorage.setItem("moneyMateTheme", newTheme);

    applyTheme(newTheme);
});

// ==========================================
// SEARCH AND FILTER EVENTS
// ==========================================

searchInput.addEventListener("input", renderTransactions);

filterType.addEventListener("change", renderTransactions);

filterCategory.addEventListener("change", renderTransactions);

// ==========================================
// RENDER COMPLETE APPLICATION
// ==========================================

const renderApp = () => {

    updateSummary();

    renderTransactions();

    drawExpenseChart();
};

// Initial application load
renderApp();
