import { getIconHTML } from "./icons.js";

// Format Currency
const formatBRL = (value) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
};

// Render Functions
export const updateDashboard = ({ salary, totalSavings, totalSubs, totalLoans, totalCCOpen, ccConfig }) => {
    // Salary
    const salaryEl = document.getElementById('dash-salary');
    const salaryDateEl = document.getElementById('dash-salary-date');
    if (salary) {
        salaryEl.textContent = formatBRL(salary.amount);
        salaryDateEl.textContent = `Recebimento: Dia ${salary.payDay}`;
    } else {
        salaryEl.textContent = "R$ 0,00";
        salaryDateEl.textContent = "Recebimento: --";
    }

    // Savings
    document.getElementById('dash-savings').textContent = formatBRL(totalSavings);

    // Fixed Expenses (Subs)
    document.getElementById('dash-expenses').textContent = formatBRL(totalSubs.amount);
    document.getElementById('dash-subs-count').textContent = `${totalSubs.count} assinaturas`;

    // Loans Open
    const loansEl = document.getElementById('dash-loans');
    loansEl.textContent = formatBRL(totalLoans.amount);
    
    const loansOverdueEl = document.getElementById('dash-loans-overdue');
    if (totalLoans.overdue > 0) {
        loansOverdueEl.textContent = `${totalLoans.overdue} vencidos!`;
        loansOverdueEl.style.color = 'var(--danger)';
        loansOverdueEl.style.fontWeight = 'bold';
    } else {
        loansOverdueEl.textContent = '0 vencidos';
        loansOverdueEl.style.color = 'var(--text-light)';
    }

    // Credit Card
    // Se tivermos config, podemos mostrar o ícone do banco no header do Card
    const ccHeader = document.querySelector('.card h3:contains("Cartão de Crédito")'); // Seletor complexo não funciona nativo
    // Vamos pegar pelo DOM path ou melhorar a estrutura do HTML para ID.
    // O 4º Card (index 3) na grid é o CC.
    // Melhor usar IDs nos cards no futuro, mas por enquanto vamos manter simples.
    // Como o título é fixo "Cartão de Crédito" no HTML, não posso sobrescrever facilmente sem referência.
    // Vou injetar o ícone antes do texto se tiver config.
    // Mas o HTML é estático. "<h3>Cartão de Crédito</h3>".
    // Melhor: Atualizar o TITULO do cartão com `ccConfig.name` e o ícone.
    
    // Encontrar o elemento H3 do cartão de crédito.
    const ccCard = document.getElementById('dash-cc-total').parentElement;
    const ccTitle = ccCard.querySelector('h3');
    
    if (ccConfig) {
        const icon = getIconHTML('bank', ccConfig.bankId || 'other');
        ccTitle.innerHTML = `${icon} ${ccConfig.name || 'Cartão de Crédito'}`;
    } else {
        ccTitle.textContent = 'Cartão de Crédito';
    }

    document.getElementById('dash-cc-total').textContent = formatBRL(totalCCOpen);
    
    // Balance Estimation (Salary - (Subs + CC))
    const salaryVal = salary ? salary.amount : 0;
    const balance = salaryVal - totalSubs.amount - totalCCOpen;
    const balanceEl = document.getElementById('dash-balance');
    balanceEl.textContent = formatBRL(balance);
    if (balance < 0) {
        balanceEl.classList.add('negative');
        balanceEl.classList.remove('positive');
    } else {
        balanceEl.classList.add('positive');
        balanceEl.classList.remove('negative');
    }

    // CC Progress
    if (ccConfig && ccConfig.limit > 0) {
        const percent = (totalCCOpen / ccConfig.limit) * 100;
        const bar = document.getElementById('cc-progress-bar');
        const info = document.getElementById('cc-limit-info');
        
        bar.style.width = `${Math.min(percent, 100)}%`;
        info.textContent = `${percent.toFixed(1)}% do limite`;

        if (percent > 50) {
            bar.style.backgroundColor = 'var(--danger)';
        } else if (percent > 30) {
            bar.style.backgroundColor = 'var(--warning)';
        } else {
            bar.style.backgroundColor = '#10b981'; // success
        }
    }
};

export const renderSavingsList = (list, onDelete) => {
    const ul = document.getElementById('list-savings');
    ul.innerHTML = '';
    list.forEach(item => {
        const icon = getIconHTML('service', item.serviceId || 'other');
        li.innerHTML = `
            <div class="item-row">
                ${icon}
                <div class="item-details">
                    <span class="item-name">${item.name}</span>
                    <span class="item-meta">Dia ${item.billingDay} • ${item.category}</span>
                </divn>
                <span class="item-meta">Meta: ${item.goal ? formatBRL(item.goal) : '-'}</span>
            </div>
            <div class="text-right">
                <div style="font-weight:bold; color:var(--success)">${formatBRL(item.amount)}</div>
                <button class="btn-delete" style="color:red; background:none; border:none; cursor:pointer;">&times;</button>
            </div>
        `;
        li.querySelector('.btn-delete').onclick = () => onDelete(item.id);
        ul.appendChild(li);
    });
};

export const renderSubsList = (list, onDelete) => {
    const ul = document.getElementById('list-subs');
    ul.innerHTML = '';
    list.forEach(item => {
        const li = document.createElement('li');
        li.innerHTML = `
            <div class="item-details">
                <span class="item-name">${item.name}</span>
                <span class="item-meta">Dia ${item.billingDay} • ${item.category}</span>
            </div>
            <div class="text-right">
                <div style="font-weight:bold; color:var(--danger)">-${formatBRL(item.amount)}</div>
                <button class="btn-delete" style="color:red; background:none; border:none; cursor:pointer;">&times;</button>
            </div>
        `;
        li.querySelector('.btn-delete').onclick = () => onDelete(item.id);
        ul.appendChild(li);
    });
};

export const renderLoansList = (list, onDelete, onToggle) => {
    const ul = document.getElementById('list-loans');
    ul.innerHTML = '';
    
    const today = new Date().toISOString().split('T')[0];

    list.forEach(item => {
        const li = document.createElement('li');
        const isOverdue = item.status === 'open' && item.predictedDate < today; // assuming we mapped due_date correctly
        const statusColor = item.status === 'paid' ? 'green' : (isOverdue ? 'red' : 'orange');
        const statusText = item.status === 'paid' ? 'Pago' : (isOverdue ? 'VENCIDO' : 'Aberto');

        li.innerHTML = `
            <div class="item-details">
                <span class="item-name">${item.person}</span>
                <span class="item-meta">Previsão: ${new Date(item.dueDate).toLocaleDateString('pt-BR')}</span>
            </div>
             <div class="text-right">
                <div style="font-weight:bold;">${formatBRL(item.amount)}</div>
                <button class="btn-status" style="font-size:0.8rem; color:${statusColor}; background:none; border:1px solid ${statusColor}; border-radius:4px; margin-right:5px; cursor:pointer;">${statusText}</button>
                <button class="btn-delete" style="color:red; background:none; border:none; cursor:pointer;">&times;</button>
            </div>
        `;
        li.querySelector('.btn-delete').onclick = () => onDelete(item.id);
        li.querySelector('.btn-status').onclick = () => onToggle(item.id, item.status);
        ul.appendChild(li);
    });
};

export const renderCCExpensesList = (list, onDelete) => {
    const ul = document.getElementById('list-cc');
    ul.innerHTML = '';
    list.forEach(item => {
        const li = document.createElement('li');
        li.innerHTML = `
            <div class="item-details">
                <span class="item-name">${item.description}</span>
                <span class="item-meta">${item.installments}x • ${item.category}</span>
            </div>
             <div class="text-right">
                <div style="font-weight:bold; color:var(--danger)">-${formatBRL(item.amount)}</div>
                <button class="btn-delete" style="color:red; background:none; border:none; cursor:pointer;">&times;</button>
            </div>
        `;
        li.querySelector('.btn-delete').onclick = () => onDelete(item.id);
        ul.appendChild(li);
    });
};

// Charts
let distChart = null;
let evolChart = null;

export const updateCharts = (data) => {
    // Data expected: { categories: { 'Name': amount }, history: [...] }
    const ctxDist = document.getElementById('chart-distribution').getContext('2d');
    
    // Prepare data for distribution (Expenses by Category)
    const labels = Object.keys(data.categories);
    const values = Object.values(data.categories);

    if (distChart) distChart.destroy();
    
    distChart = new Chart(ctxDist, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: values,
                backgroundColor: [
                    '#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#64748b'
                ]
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: 'bottom' },
                title: { display: true, text: 'Distribuição de Gastos' }
            }
        }
    });

    // Evolution (Mocked or simple)
    // Let's just do Income vs Expense for now if we don't have historical data store
    // Or just a bar chart of "Fixed vs Variable (CC)"
    const ctxEvol = document.getElementById('chart-evolution').getContext('2d');
    if (evolChart) evolChart.destroy();

    evolChart = new Chart(ctxEvol, {
        type: 'bar',
        data: {
            labels: ['Fixos', 'Cartão', 'Salário'],
            datasets: [{
                label: 'Valores do Mês',
                data: [data.totals.fixed, data.totals.cc, data.totals.income],
                backgroundColor: ['#ef4444', '#f97316', '#22c55e']
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                title: { display: true, text: 'Resumo Mensal' }
            }
        }
    });
};

export const showAuthScreen = () => {
    document.getElementById('auth-screen').style.display = 'flex';
    document.getElementById('app').style.display = 'none';
};

export const showApp = (user) => {
    document.getElementById('auth-screen').style.display = 'none';
    document.getElementById('app').style.display = 'block';
    document.getElementById('user-name').textContent = user.displayName.split(' ')[0];
};
