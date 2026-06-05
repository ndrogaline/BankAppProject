const API_BASE = "http://localhost:8080/api";
const SESSION_KEY = "bankDeskSession";

const state = {
  customers: [],
  accounts: [],
  transactions: [],
  view: "dashboard",
  actionTab: "deposit",
  session: JSON.parse(localStorage.getItem(SESSION_KEY) || "null")
};

const els = {
  loginScreen: document.querySelector("#loginScreen"),
  appShell: document.querySelector("#appShell"),
  loginForm: document.querySelector("#loginForm"),
  sessionName: document.querySelector("#sessionName"),
  logoutButton: document.querySelector("#logoutButton"),
  apiStatus: document.querySelector("#apiStatus"),
  viewTitle: document.querySelector("#viewTitle"),
  modeLabel: document.querySelector("#modeLabel"),
  refreshButton: document.querySelector("#refreshButton"),
  customerForm: document.querySelector("#customerForm"),
  accountForm: document.querySelector("#accountForm"),
  moneyForm: document.querySelector("#moneyForm"),
  transferForm: document.querySelector("#transferForm"),
  moneySubmit: document.querySelector("#moneySubmit"),
  balanceMetricLabel: document.querySelector("#balanceMetricLabel"),
  customerMetricLabel: document.querySelector("#customerMetricLabel"),
  accountMetricLabel: document.querySelector("#accountMetricLabel"),
  totalBalance: document.querySelector("#totalBalance"),
  customerCount: document.querySelector("#customerCount"),
  accountCount: document.querySelector("#accountCount"),
  accountsTable: document.querySelector("#accountsTable"),
  transactionsTable: document.querySelector("#transactionsTable"),
  accountFilter: document.querySelector("#accountFilter"),
  ledgerAccount: document.querySelector("#ledgerAccount"),
  toast: document.querySelector("#toast")
};

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD"
});

function isAdmin() {
  return state.session?.role === "ADMIN";
}

function isUser() {
  return state.session?.role === "USER";
}

function formatMoney(value) {
  return money.format(Number(value || 0));
}

function formatDate(value) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit"
  }).format(new Date(value));
}

async function api(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...options.headers
    },
    ...options
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || `Request failed with ${response.status}`);
  }

  return response.status === 204 ? null : response.json();
}

function formData(form) {
  return Object.fromEntries(new FormData(form).entries());
}

function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.add("show");
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => els.toast.classList.remove("show"), 2600);
}

function optionLabel(account) {
  return `${account.accountNumber} - ${account.customerName} (${formatMoney(account.balance)})`;
}

function currentCustomer() {
  if (isUser()) {
    return {
      id: state.session.customerId,
      fullName: state.session.displayName
    };
  }
  return null;
}

function visibleAccounts() {
  if (isAdmin()) {
    const customerId = els.accountFilter.value;
    return customerId
      ? state.accounts.filter((account) => String(account.customerId) === customerId)
      : state.accounts;
  }
  return state.accounts;
}

function fillSelect(select, options, getValue, getLabel, placeholder = "Select") {
  const current = select.value;
  select.innerHTML = "";

  const blank = document.createElement("option");
  blank.value = "";
  blank.textContent = placeholder;
  select.append(blank);

  options.forEach((item) => {
    const option = document.createElement("option");
    option.value = getValue(item);
    option.textContent = getLabel(item);
    select.append(option);
  });

  if ([...select.options].some((option) => option.value === current)) {
    select.value = current;
  }
}

function renderShell() {
  const loggedIn = Boolean(state.session);
  els.loginScreen.classList.toggle("hidden", loggedIn);
  els.appShell.classList.toggle("hidden", !loggedIn);

  if (loggedIn) {
    els.sessionName.textContent = state.session.displayName;
  }
}

function renderMetrics() {
  const total = state.accounts.reduce((sum, account) => sum + Number(account.balance), 0);
  const customer = currentCustomer();
  els.balanceMetricLabel.textContent = isAdmin() ? "Total Balance" : "My Balance";
  els.customerMetricLabel.textContent = isAdmin() ? "Customers" : "Profile";
  els.accountMetricLabel.textContent = isAdmin() ? "Accounts" : "My Accounts";
  els.totalBalance.textContent = formatMoney(total);
  els.customerCount.textContent = isAdmin() ? state.customers.length : (customer ? customer.fullName : "None");
  els.accountCount.textContent = state.accounts.length;
}

function renderSelects() {
  fillSelect(els.accountForm.customerId, state.customers, (c) => c.id, (c) => c.fullName, "Select customer");
  fillSelect(els.accountFilter, state.customers, (c) => c.id, (c) => c.fullName, "All customers");

  const accountSelects = [
    els.moneyForm.accountId,
    els.transferForm.fromAccountId,
    els.transferForm.toAccountId,
    els.ledgerAccount
  ];
  accountSelects.forEach((select) => fillSelect(select, state.accounts, (a) => a.id, optionLabel, "Select account"));

  if (!els.ledgerAccount.value && state.accounts[0]) {
    els.ledgerAccount.value = state.accounts[0].id;
  }
}

function renderAccounts() {
  const accounts = visibleAccounts();

  els.accountsTable.innerHTML = accounts.map((account) => `
    <tr>
      <td><strong>${account.accountNumber}</strong><span class="badge">${account.id}</span></td>
      <td>${account.customerName}</td>
      <td>${account.type}</td>
      <td><strong>${formatMoney(account.balance)}</strong></td>
    </tr>
  `).join("") || `<tr><td colspan="4">No accounts yet.</td></tr>`;
}

function renderTransactions() {
  els.transactionsTable.innerHTML = state.transactions.map((transaction) => `
    <tr>
      <td>${formatDate(transaction.createdAt)}</td>
      <td><span class="badge">${transaction.type.replace("_", " ")}</span></td>
      <td>${formatMoney(transaction.amount)}</td>
      <td>${formatMoney(transaction.resultingBalance)}</td>
      <td>${transaction.description}</td>
    </tr>
  `).join("") || `<tr><td colspan="5">No transactions for this account.</td></tr>`;
}

function renderPanels() {
  const customer = currentCustomer();
  els.modeLabel.textContent = isAdmin() ? "Admin Console" : "User Dashboard";
  els.viewTitle.textContent = isUser() && customer
    ? `${customer.fullName} ${state.view[0].toUpperCase() + state.view.slice(1)}`
    : state.view[0].toUpperCase() + state.view.slice(1);

  document.querySelector('[data-view="customers"]').classList.toggle("hidden", isUser());
  document.querySelectorAll("[data-panel]").forEach((panel) => {
    const views = panel.dataset.panel.split(" ");
    const adminOnly = panel.classList.contains("forms-panel") || panel.querySelector("#accountFilter");
    panel.classList.toggle("hidden", !views.includes(state.view) || (isUser() && adminOnly));
  });
  document.querySelectorAll(".nav-item").forEach((button) => {
    button.classList.toggle("active", button.dataset.view === state.view);
  });
}

function renderActionTab() {
  document.querySelectorAll("[data-action-tab]").forEach((button) => {
    button.classList.toggle("active", button.dataset.actionTab === state.actionTab);
  });

  const isTransfer = state.actionTab === "transfer";
  els.moneyForm.classList.toggle("hidden", isTransfer);
  els.transferForm.classList.toggle("hidden", !isTransfer);
  els.moneySubmit.innerHTML = `<i data-lucide="send"></i>${state.actionTab === "withdraw" ? "Withdraw" : "Deposit"}`;
  refreshIcons();
}

function refreshIcons() {
  if (window.lucide) {
    window.lucide.createIcons();
  }
}

async function loadTransactions() {
  const accountId = els.ledgerAccount.value;
  if (!accountId) {
    state.transactions = [];
  } else if (isUser()) {
    state.transactions = await api(`/customers/${state.session.customerId}/accounts/${accountId}/transactions`);
  } else {
    state.transactions = await api(`/accounts/${accountId}/transactions`);
  }
  renderTransactions();
}

async function loadData() {
  if (!state.session) {
    renderShell();
    return;
  }

  try {
    if (isAdmin()) {
      const [customers, accounts] = await Promise.all([
        api("/customers"),
        api("/accounts")
      ]);
      state.customers = customers;
      state.accounts = accounts;
    } else {
      state.customers = [currentCustomer()];
      state.accounts = await api(`/customers/${state.session.customerId}/accounts`);
    }

    els.apiStatus.className = "api-status online";
    els.apiStatus.querySelector("span:last-child").textContent = "API online";
    renderMetrics();
    renderSelects();
    renderAccounts();
    renderPanels();
    await loadTransactions();
  } catch (error) {
    els.apiStatus.className = "api-status offline";
    els.apiStatus.querySelector("span:last-child").textContent = "API offline";
    renderMetrics();
    renderSelects();
    renderAccounts();
    renderPanels();
    renderTransactions();
    showToast(error.message);
  } finally {
    refreshIcons();
  }
}

async function handleSubmit(form, action, successMessage) {
  try {
    await action(formData(form));
    form.reset();
    await loadData();
    showToast(successMessage);
  } catch (error) {
    showToast(error.message);
  }
}

els.loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    const data = formData(els.loginForm);
    const session = await api("/auth/login", {
      method: "POST",
      body: JSON.stringify({
        username: data.username,
        password: data.password
      })
    });
    state.session = session;
    state.view = "dashboard";
    state.transactions = [];
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    els.loginForm.reset();
    renderShell();
    await loadData();
    showToast("Signed in");
  } catch (error) {
    showToast(error.message);
  }
});

els.logoutButton.addEventListener("click", () => {
  localStorage.removeItem(SESSION_KEY);
  state.session = null;
  state.customers = [];
  state.accounts = [];
  state.transactions = [];
  renderShell();
  showToast("Signed out");
});

els.customerForm.addEventListener("submit", (event) => {
  event.preventDefault();
  handleSubmit(els.customerForm, (data) => api("/customers", {
    method: "POST",
    body: JSON.stringify(data)
  }), "Customer created");
});

els.accountForm.addEventListener("submit", (event) => {
  event.preventDefault();
  handleSubmit(els.accountForm, (data) => api("/accounts", {
    method: "POST",
    body: JSON.stringify({
      customerId: Number(data.customerId),
      type: data.type,
      openingBalance: Number(data.openingBalance)
    })
  }), "Account opened");
});

els.moneyForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const endpoint = state.actionTab === "withdraw" ? "withdraw" : "deposit";
  handleSubmit(els.moneyForm, (data) => api(`/accounts/${data.accountId}/${endpoint}`, {
    method: "POST",
    body: JSON.stringify({
      amount: Number(data.amount),
      description: data.description
    })
  }), state.actionTab === "withdraw" ? "Withdrawal posted" : "Deposit posted");
});

els.transferForm.addEventListener("submit", (event) => {
  event.preventDefault();
  handleSubmit(els.transferForm, (data) => api("/transfers", {
    method: "POST",
    body: JSON.stringify({
      fromAccountId: Number(data.fromAccountId),
      toAccountId: Number(data.toAccountId),
      amount: Number(data.amount),
      description: data.description
    })
  }), "Transfer complete");
});

document.querySelectorAll(".nav-item").forEach((button) => {
  button.addEventListener("click", () => {
    state.view = button.dataset.view;
    if (isUser() && state.view === "customers") {
      state.view = "dashboard";
    }
    renderPanels();
  });
});

document.querySelectorAll("[data-action-tab]").forEach((button) => {
  button.addEventListener("click", () => {
    state.actionTab = button.dataset.actionTab;
    renderActionTab();
  });
});

els.refreshButton.addEventListener("click", loadData);
els.accountFilter.addEventListener("change", renderAccounts);
els.ledgerAccount.addEventListener("change", loadTransactions);

renderShell();
renderPanels();
renderActionTab();
loadData();
