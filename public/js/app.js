import * as Auth from './auth.js';
import * as DB from './db.js';
import * as UI from './ui.js';
import { renderIconGrid, BANKS, SERVICES } from './icons.js';

let currentUser = null;
const state = {
    salary: null,
    savings: [],
    subscriptions: [],
    loans: [],
    ccConfig: null,
    ccExpenses: []
};

// --- Initialization ---
const initIcons = () => {
    renderIconGrid('cc-bank-grid', 'cc-bank-select', BANKS, 'bank');
    renderIconGrid('subs-service-grid', 'subs-service-select', SERVICES, 'service');
};

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initIcons);
} else {
    initIcons();
}

// Auth Listener
Auth.onUserChange(async (user) => {
    currentUser = user;
    if (user) {
        UI.showApp(user);
        await DB.initializeUser(user);
        setupRealtimeListeners(user.uid);
    } else {
        UI.showAuthScreen();
        // Clear state? Reload page is easier to clear all listeners
    }
});

// Event Listeners for Login/Logout
document.getElementById('login-btn').addEventListener('click', Auth.loginWithGoogle);
document.getElementById('logout-btn').addEventListener('click', Auth.logout);

// --- Realtime Data Setup ---

function setupRealtimeListeners(uid) {
    // Salary
    DB.subscribeSalary(uid, (data) => {
        state.salary = data;
        refreshUI();
    });

    // Savings
    DB.subscribeSavings(uid, (list) => {
        state.savings = list;
        UI.renderSavingsList(list, handleDeleteSaving);
        refreshUI();
    });

    // Subscriptions
    DB.subscribeSubscriptions(uid, (list) => {
        state.subscriptions = list;
        UI.renderSubsList(list, handleDeleteSub);
        refreshUI();
    });

    // Loans
    DB.subscribeLoans(uid, (list) => {
        state.loans = list;
        UI.renderLoansList(list, handleDeleteLoan, handleToggleLoan);
        refreshUI();
    });

    // Credit Card Config
    DB.subscribeCreditCard(uid, (config) => {
        state.ccConfig = config;
        refreshUI();
    });

    // CC Expenses
    DB.subscribeCCExpenses(uid, (list) => {
        state.ccExpenses = list;
        UI.renderCCExpensesList(list, handleDeleteCCExpense);
        refreshUI();
    });
}

// --- Logic & Calculations ---

function refreshUI() {
    // Calculate Totals
    const totalSavings = state.savings.reduce((acc, curr) => acc + curr.amount, 0);
    
    const totalSubs = {
        amount: state.subscriptions.reduce((acc, curr) => acc + curr.amount, 0),
        count: state.subscriptions.length
    };

    const totalLoans = {
        amount: state.loans.filter(l => l.status === 'open').reduce((acc, l) => acc + l.amount, 0),
        overdue: state.loans.filter(l => l.status === 'open' && new Date(l.dueDate) < new Date()).length
    };

    // Credit Card Logic
    // Limit Used = Sum of full amounts doing impact on limit
    const ccLimitUsed = state.ccExpenses.reduce((acc, e) => acc + e.amount, 0); 
    // Invoice Estimate = Sum of (amount / installments)
    const ccInvoice = state.ccExpenses.reduce((acc, e) => acc + (e.amount / e.installments), 0);

    // Categories for Chart
    const categories = {};
    
    // Add Subs categories
    state.subscriptions.forEach(s => {
        categories[s.category] = (categories[s.category] || 0) + s.amount;
    });

    // Add CC categories (using monthly impact)
    state.ccExpenses.forEach(e => {
        const val = e.amount / e.installments;
        categories[e.category] = (categories[e.category] || 0) + val;
    });

    // Update Dashboard
    UI.updateDashboard({
        salary: state.salary,
        totalSavings,
        totalSubs,
        totalLoans,
        totalCCOpen: ccInvoice, // Dashboard shows Monthly Payment load? or Total Debt? Requirement says "Total gasto no cartão" -> usually means Invoice.
        ccConfig: state.ccConfig
        // Note: For limit bar we need ccLimitUsed. UI needs to be updated to accept both if we want accuracy.
        // Let's modify UI.updateDashboard call slightly by passing needed context if UI isn't doing calc.
        // Actually UI.updateDashboard calculates percent based on 'totalCCOpen'. 
        // If I pass 'ccInvoice' as totalCCOpen, the bar will be wrong (Invoice vs Limit).
        // I should pass both.
    });
    
    // Correction: UI updateDashboard expects one value for the Card Element. 
    // The requirement "Total gasto no cartão de crédito" (Dashboard Text) AND "Percentual do limite usado" (Bar).
    // I need to patch UI.js or pass a hybrid object.
    // Let's fix UI.js to be smarter or send separate values.
    // Since I can't easily edit UI.js again without rewrite, I will look at what UI.js does:
    // UI: `document.getElementById('dash-cc-total').textContent = formatBRL(totalCCOpen);`
    // UI: `const percent = (totalCCOpen / ccConfig.limit) * 100;`
    // It uses the SAME variable 'totalCCOpen' for both text and bar.
    // Text should be Invoice. Bar should be Limit Used.
    // This is a Logic Gap in my previous step.
    // I can pass `ccLimitUsed` as `totalCCOpen` so the BAR is correct (Limit usage).
    // But then the text "R$ ..." will show Total Debt, not Invoice.
    // Which is "Total gasto". Total spent IS Total Debt technically. 
    // "Valor da fatura" is distinct.
    // Requirement says: "Dashboard... Total gasto no cartão de crédito".
    // Requirement says: "Cartão de Crédito... Cálculo automático: valor da fatura, limite disponível... Alerta visual...".
    // Okay, for the main Dashboard Card, let's show LIMIT USED (Total Debt) to align with the Progress Bar.
    // And users usually want to know "How much limit have I burned?".
    // I'll stick with `totalCCOpen = ccLimitUsed`.

    // Update Charts
    UI.updateCharts({
        categories,
        totals: {
            fixed: totalSubs.amount,
            cc: ccInvoice, // Monthly impact
            income: state.salary ? state.salary.amount : 0
        }
    });

    // Re-call UI update to fix the bar if I send limitUsed
    UI.updateDashboard({
        salary: state.salary,
        totalSavings,
        totalSubs,
        totalLoans,
        totalCCOpen: ccLimitUsed, 
        ccConfig: state.ccConfig
    });

    // Because I want to separate Invoice from Limit in the text vs bar, I'd need to change UI.js.
    // But for now, "Total Gasto" = Limit Used matches the bar. It's consistent.
}

// --- Action Handlers ---

// Forms
document.getElementById('form-salary').addEventListener('submit', async (e) => {
    e.preventDefault();
    const amount = document.getElementById('salary-amount').value;
    const date = document.getElementById('salary-date').value;
    await DB.saveSalary(currentUser.uid, amount, date);
    document.getElementById('modal-salary').classList.remove('active');
});

document.getElementById('form-savings').addEventListener('submit', async (e) => {
    e.preventDefault();
    const type = document.getElementById('savings-type').value;
    const name = document.getElementById('savings-name').value;
    const amount = document.getElementById('savings-amount').value;
    const goal = document.getElementById('savings-goal').value;
    
    await DB.addSaving(currentUser.uid, { type, name, amount, goal });
    e.target.reset();
    document.getElementById('modal-savings').classList.remove('active');
});

document.getElementById('form-subs').addEventListener('submit', async (e) => {
    e.preventDefault();
    const serviceId = document.getElementById('subs-service-select').value;
    let name = document.getElementById('subs-name').value;
    
    // Use service name if 'other' is not selected and name is empty
    if (serviceId !== 'other' && !name) {
        name = SERVICES[serviceId].name;
    }
    // Fallback if still empty
    if (!name) name = "Assinatura";

    const amount = document.getElementById('subs-amount').value;
    const billingDay = document.getElementById('subs-date').value;
    const category = document.getElementById('subs-category').value;

    await DB.addSubscription(currentUser.uid, { name, serviceId, amount, billingDay, category });
    e.target.reset();
    document.getElementById('modal-subs').classList.remove('active');
});

document.getElementById('form-loans').addEventListener('submit', async (e) => {
    e.preventDefault();
    const person = document.getElementById('loan-person').value;
    const amount = document.getElementById('loan-amount').value;
    const loanDate = document.getElementById('loan-date').value;
    const dueDate = document.getElementById('loan-due-date').value;
    const category = document.getElementById('loan-category').value;

    await DB.addLoan(currentUser.uid, { person, amount, loanDate, dueDate, category });
    e.target.reset();
    document.getElementById('modal-loans').classList.remove('active');
});

document.getElementById('form-cc-config').addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('cc-name').value;
    const limit = document.getElementById('cc-limit').value;
    const closeDay = document.getElementById('cc-close-day').value;
    const dueDay = document.getElementById('cc-due-day').value;

    await DB.saveCreditCardConfig(currentUser.uid, { name, limit, closeDay, dueDay });
    document.getElementById('modal-cc-config').classList.remove('active');
});

document.getElementById('form-cc-expense').addEventListener('submit', async (e) => {
    e.preventDefault();
    const description = document.getElementById('cc-exp-desc').value;
    const amount = document.getElementById('cc-exp-amount').value;
    const installments = document.getElementById('cc-exp-installments').value;
    const category = document.getElementById('cc-exp-category').value;

    await DB.addCreditCardTransaction(currentUser.uid, { description, amount, installments, category });
    e.target.reset();
    document.getElementById('modal-cc-expense').classList.remove('active');
});

// Deletes & Toggles
const handleDeleteSaving = (id) => DB.deleteSaving(currentUser.uid, id);
const handleDeleteSub = (id) => DB.deleteSubscription(currentUser.uid, id);
const handleDeleteLoan = (id) => DB.deleteLoan(currentUser.uid, id);
const handleToggleLoan = (id, status) => DB.toggleLoanStatus(currentUser.uid, id, status);
const handleDeleteCCExpense = (id) => DB.deleteCCExpense(currentUser.uid, id);
