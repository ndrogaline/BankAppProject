import { ArrowLeftRight, BadgeDollarSign, Landmark, LayoutDashboard, LogIn, LogOut, Plus, ReceiptText, RefreshCw, Send, Trash2, UserPlus, Users, WalletCards } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

const API_BASE = "http://localhost:8080/api";
const SESSION_KEY = "bankDeskSession";

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD"
});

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

function titleCase(value) {
  return value[0].toUpperCase() + value.slice(1);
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

function LoginScreen({ onLogin, showToast }) {
  const [form, setForm] = useState({ username: "", password: "" });

  async function submit(event) {
    event.preventDefault();
    try {
      const session = await api("/auth/login", {
        method: "POST",
        body: JSON.stringify(form)
      });
      onLogin(session);
      setForm({ username: "", password: "" });
      showToast("Signed in");
    } catch (error) {
      showToast(error.message);
    }
  }

  return (
    <section className="login-screen">
      <form className="login-panel" onSubmit={submit}>
        <div className="brand">
          <div className="brand-mark">BD</div>
          <div>
            <strong>Bank Desk</strong>
            <span>Secure access</span>
          </div>
        </div>

        <div className="login-heading">
          <p className="eyebrow">Sign In</p>
          <h1>Bank Desk</h1>
        </div>

        <label>
          Username
          <input
            autoComplete="username"
            required
            value={form.username}
            onChange={(event) => setForm({ ...form, username: event.target.value })}
          />
        </label>
        <label>
          Password
          <input
            autoComplete="current-password"
            required
            type="password"
            value={form.password}
            onChange={(event) => setForm({ ...form, password: event.target.value })}
          />
        </label>
        <button type="submit"><LogIn />Sign in</button>
      </form>
    </section>
  );
}

function CustomerForm({ onCreate }) {
  const [form, setForm] = useState({ fullName: "", email: "", username: "", password: "", phone: "" });

  async function submit(event) {
    event.preventDefault();
    await onCreate(form);
    setForm({ fullName: "", email: "", username: "", password: "", phone: "" });
  }

  return (
    <form className="tool-panel" onSubmit={submit}>
      <div className="panel-heading">
        <h2>New Customer</h2>
        <UserPlus />
      </div>
      <label>
        Full name
        <input autoComplete="name" required value={form.fullName} onChange={(event) => setForm({ ...form, fullName: event.target.value })} />
      </label>
      <label>
        Email
        <input autoComplete="email" required type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
      </label>
      <label>
        Username
        <input autoComplete="username" required value={form.username} onChange={(event) => setForm({ ...form, username: event.target.value })} />
      </label>
      <label>
        Password
        <input autoComplete="new-password" required type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} />
      </label>
      <label>
        Phone
        <input autoComplete="tel" required value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} />
      </label>
      <button type="submit"><Plus />Create</button>
    </form>
  );
}

function AccountForm({ customers, onOpen }) {
  const [form, setForm] = useState({ customerId: "", type: "CHECKING", openingBalance: "0.00" });

  async function submit(event) {
    event.preventDefault();
    await onOpen({
      customerId: Number(form.customerId),
      type: form.type,
      openingBalance: Number(form.openingBalance)
    });
    setForm({ customerId: "", type: "CHECKING", openingBalance: "0.00" });
  }

  return (
    <form className="tool-panel" onSubmit={submit}>
      <div className="panel-heading">
        <h2>Open Account</h2>
        <Landmark />
      </div>
      <label>
        Customer
        <select required value={form.customerId} onChange={(event) => setForm({ ...form, customerId: event.target.value })}>
          <option value="">Select customer</option>
          {customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.fullName}</option>)}
        </select>
      </label>
      <label>
        Type
        <select required value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}>
          <option value="CHECKING">Checking</option>
          <option value="SAVINGS">Savings</option>
          <option value="BUSINESS">Business</option>
        </select>
      </label>
      <label>
        Opening balance
        <input min="0" required step="0.01" type="number" value={form.openingBalance} onChange={(event) => setForm({ ...form, openingBalance: event.target.value })} />
      </label>
      <button type="submit"><BadgeDollarSign />Open</button>
    </form>
  );
}

function ActivityPanel({ accounts, actionTab, setActionTab, onMoney, onTransfer }) {
  const [moneyForm, setMoneyForm] = useState({ accountId: "", amount: "", description: "" });
  const [transferForm, setTransferForm] = useState({ fromAccountId: "", toAccountId: "", amount: "", description: "" });
  const isTransfer = actionTab === "transfer";

  async function submitMoney(event) {
    event.preventDefault();
    await onMoney(moneyForm);
    setMoneyForm({ accountId: "", amount: "", description: "" });
  }

  async function submitTransfer(event) {
    event.preventDefault();
    await onTransfer(transferForm);
    setTransferForm({ fromAccountId: "", toAccountId: "", amount: "", description: "" });
  }

  return (
    <div className="panel activity-panel">
      <div className="tabs" role="tablist">
        {["deposit", "withdraw", "transfer"].map((tab) => (
          <button className={`tab ${actionTab === tab ? "active" : ""}`} key={tab} onClick={() => setActionTab(tab)} type="button">
            {titleCase(tab)}
          </button>
        ))}
      </div>

      {!isTransfer && (
        <form className="tool-panel" onSubmit={submitMoney}>
          <label>
            Account
            <select required value={moneyForm.accountId} onChange={(event) => setMoneyForm({ ...moneyForm, accountId: event.target.value })}>
              <option value="">Select account</option>
              {accounts.map((account) => <option key={account.id} value={account.id}>{account.accountNumber} - {account.customerName} ({formatMoney(account.balance)})</option>)}
            </select>
          </label>
          <label>
            Amount
            <input min="0.01" required step="0.01" type="number" value={moneyForm.amount} onChange={(event) => setMoneyForm({ ...moneyForm, amount: event.target.value })} />
          </label>
          <label>
            Note
            <input placeholder="Optional" value={moneyForm.description} onChange={(event) => setMoneyForm({ ...moneyForm, description: event.target.value })} />
          </label>
          <button type="submit"><Send />{actionTab === "withdraw" ? "Withdraw" : "Deposit"}</button>
        </form>
      )}

      {isTransfer && (
        <form className="tool-panel" onSubmit={submitTransfer}>
          <label>
            From
            <select required value={transferForm.fromAccountId} onChange={(event) => setTransferForm({ ...transferForm, fromAccountId: event.target.value })}>
              <option value="">Select account</option>
              {accounts.map((account) => <option key={account.id} value={account.id}>{account.accountNumber} - {account.customerName} ({formatMoney(account.balance)})</option>)}
            </select>
          </label>
          <label>
            To
            <select required value={transferForm.toAccountId} onChange={(event) => setTransferForm({ ...transferForm, toAccountId: event.target.value })}>
              <option value="">Select account</option>
              {accounts.map((account) => <option key={account.id} value={account.id}>{account.accountNumber} - {account.customerName} ({formatMoney(account.balance)})</option>)}
            </select>
          </label>
          <label>
            Amount
            <input min="0.01" required step="0.01" type="number" value={transferForm.amount} onChange={(event) => setTransferForm({ ...transferForm, amount: event.target.value })} />
          </label>
          <label>
            Note
            <input placeholder="Optional" value={transferForm.description} onChange={(event) => setTransferForm({ ...transferForm, description: event.target.value })} />
          </label>
          <button type="submit"><ArrowLeftRight />Transfer</button>
        </form>
      )}
    </div>
  );
}

function AccountsTable({ accounts, customers, accountFilter, setAccountFilter, isAdmin }) {
  const visibleAccounts = isAdmin && accountFilter
    ? accounts.filter((account) => String(account.customerId) === accountFilter)
    : accounts;

  return (
    <div className="panel table-panel wide">
      <div className="panel-heading">
        <h2>Accounts</h2>
        {isAdmin && (
          <select value={accountFilter} onChange={(event) => setAccountFilter(event.target.value)}>
            <option value="">All customers</option>
            {customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.fullName}</option>)}
          </select>
        )}
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Account</th>
              <th>Customer</th>
              <th>Type</th>
              <th>Balance</th>
            </tr>
          </thead>
          <tbody>
            {visibleAccounts.length === 0 && <tr><td colSpan="4">No accounts yet.</td></tr>}
            {visibleAccounts.map((account) => (
              <tr key={account.id}>
                <td><strong>{account.accountNumber}</strong><span className="badge">{account.id}</span></td>
                <td>{account.customerName}</td>
                <td>{account.type}</td>
                <td><strong>{formatMoney(account.balance)}</strong></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function CustomersTable({ accounts, customers, onDelete }) {
  return (
    <div className="panel table-panel wide">
      <div className="panel-heading">
        <h2>Customers</h2>
        <Users />
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Accounts</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {customers.length === 0 && <tr><td colSpan="5">No customers yet.</td></tr>}
            {customers.map((customer) => {
              const accountCount = accounts.filter((account) => account.customerId === customer.id).length;
              return (
                <tr key={customer.id}>
                  <td><strong>{customer.fullName}</strong><span className="badge">{customer.id}</span></td>
                  <td>{customer.email}</td>
                  <td>{customer.phone}</td>
                  <td>{accountCount}</td>
                  <td>
                    <button className="danger-button" onClick={() => onDelete(customer)} type="button">
                      <Trash2 />Delete
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function TransactionsTable({ accounts, ledgerAccount, setLedgerAccount, transactions }) {
  return (
    <div className="panel table-panel wide">
      <div className="panel-heading">
        <h2>Transactions</h2>
        <select value={ledgerAccount} onChange={(event) => setLedgerAccount(event.target.value)}>
          <option value="">Select account</option>
          {accounts.map((account) => <option key={account.id} value={account.id}>{account.accountNumber} - {account.customerName} ({formatMoney(account.balance)})</option>)}
        </select>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Type</th>
              <th>Amount</th>
              <th>Balance</th>
              <th>Description</th>
            </tr>
          </thead>
          <tbody>
            {transactions.length === 0 && <tr><td colSpan="5">No transactions for this account.</td></tr>}
            {transactions.map((transaction) => (
              <tr key={transaction.id}>
                <td>{formatDate(transaction.createdAt)}</td>
                <td><span className="badge">{transaction.type.replace("_", " ")}</span></td>
                <td>{formatMoney(transaction.amount)}</td>
                <td>{formatMoney(transaction.resultingBalance)}</td>
                <td>{transaction.description}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function App() {
  const [session, setSession] = useState(() => JSON.parse(localStorage.getItem(SESSION_KEY) || "null"));
  const [customers, setCustomers] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [view, setView] = useState("dashboard");
  const [actionTab, setActionTab] = useState("deposit");
  const [accountFilter, setAccountFilter] = useState("");
  const [ledgerAccount, setLedgerAccount] = useState("");
  const [apiOnline, setApiOnline] = useState(false);
  const [toast, setToast] = useState("");

  const isAdmin = session?.role === "ADMIN";
  const isUser = session?.role === "USER";
  const currentCustomer = isUser ? { id: session.customerId, fullName: session.displayName } : null;
  const totalBalance = accounts.reduce((sum, account) => sum + Number(account.balance), 0);
  const viewTitle = isUser && currentCustomer ? `${currentCustomer.fullName} ${titleCase(view)}` : titleCase(view);

  const visiblePanels = useMemo(() => ({
    forms: isAdmin && ["dashboard", "customers", "accounts"].includes(view),
    activity: ["dashboard", "accounts", "transactions"].includes(view),
    customers: isAdmin && ["dashboard", "customers"].includes(view),
    accounts: (isAdmin || isUser) && ["dashboard", "customers", "accounts"].includes(view),
    transactions: ["dashboard", "transactions"].includes(view)
  }), [isAdmin, isUser, view]);

  function showToast(message) {
    setToast(message);
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => setToast(""), 2600);
  }

  function saveSession(nextSession) {
    setSession(nextSession);
    localStorage.setItem(SESSION_KEY, JSON.stringify(nextSession));
    setView("dashboard");
    setTransactions([]);
  }

  function logout() {
    localStorage.removeItem(SESSION_KEY);
    setSession(null);
    setCustomers([]);
    setAccounts([]);
    setTransactions([]);
    setLedgerAccount("");
    showToast("Signed out");
  }

  async function loadData() {
    if (!session) {
      return;
    }

    try {
      if (isAdmin) {
        const [customerData, accountData] = await Promise.all([api("/customers"), api("/accounts")]);
        setCustomers(customerData);
        setAccounts(accountData);
        if (!ledgerAccount && accountData[0]) {
          setLedgerAccount(String(accountData[0].id));
        }
      } else {
        setCustomers([currentCustomer]);
        const accountData = await api(`/customers/${session.customerId}/accounts`);
        setAccounts(accountData);
        if (!ledgerAccount && accountData[0]) {
          setLedgerAccount(String(accountData[0].id));
        }
      }
      setApiOnline(true);
    } catch (error) {
      setApiOnline(false);
      showToast(error.message);
    }
  }

  async function loadTransactions() {
    if (!session || !ledgerAccount) {
      setTransactions([]);
      return;
    }

    try {
      const path = isUser
        ? `/customers/${session.customerId}/accounts/${ledgerAccount}/transactions`
        : `/accounts/${ledgerAccount}/transactions`;
      setTransactions(await api(path));
    } catch (error) {
      showToast(error.message);
    }
  }

  async function runAction(action, message) {
    try {
      await action();
      await loadData();
      await loadTransactions();
      showToast(message);
    } catch (error) {
      showToast(error.message);
    }
  }

  async function deleteCustomer(customer) {
    if (!window.confirm(`Delete ${customer.fullName} and all associated accounts and transactions?`)) {
      return;
    }
    await runAction(() => api(`/customers/${customer.id}`, { method: "DELETE" }), "Customer deleted");
    if (String(accountFilter) === String(customer.id)) {
      setAccountFilter("");
    }
    if (accounts.some((account) => account.customerId === customer.id && String(account.id) === String(ledgerAccount))) {
      setLedgerAccount("");
      setTransactions([]);
    }
  }

  useEffect(() => {
    loadData();
  }, [session]);

  useEffect(() => {
    loadTransactions();
  }, [ledgerAccount, session]);

  if (!session) {
    return (
      <>
        <LoginScreen onLogin={saveSession} showToast={showToast} />
        <div className={`toast ${toast ? "show" : ""}`} role="status" aria-live="polite">{toast}</div>
      </>
    );
  }

  return (
    <>
      <div className="app-shell">
        <aside className="sidebar">
          <div className="brand">
            <div className="brand-mark">BD</div>
            <div>
              <strong>Bank Desk</strong>
              <span>Retail operations</span>
            </div>
          </div>

          <nav className="nav-list" aria-label="Main">
            {[
              ["dashboard", LayoutDashboard],
              ["customers", Users],
              ["accounts", WalletCards],
              ["transactions", ReceiptText]
            ].filter(([item]) => isAdmin || item !== "customers").map(([item, Icon]) => (
              <button className={`nav-item ${view === item ? "active" : ""}`} key={item} onClick={() => setView(item)} type="button">
                <Icon />{titleCase(item)}
              </button>
            ))}
          </nav>

          <div className="role-card">
            <span>Signed in</span>
            <strong>{session.displayName}</strong>
            <button className="logout-button" onClick={logout} type="button"><LogOut />Logout</button>
          </div>

          <div className={`api-status ${apiOnline ? "online" : "offline"}`}>
            <span className="status-dot"></span>
            <span>{apiOnline ? "API online" : "API offline"}</span>
          </div>
        </aside>

        <main className="main">
          <header className="topbar">
            <div>
              <p className="eyebrow">{isAdmin ? "Admin Console" : "User Dashboard"}</p>
              <h1>{viewTitle}</h1>
            </div>
            <button className="icon-button" onClick={loadData} title="Refresh data" type="button">
              <RefreshCw />
            </button>
          </header>

          <section className="metrics">
            <div className="metric">
              <span>{isAdmin ? "Total Balance" : "My Balance"}</span>
              <strong>{formatMoney(totalBalance)}</strong>
            </div>
            <div className="metric">
              <span>{isAdmin ? "Customers" : "Profile"}</span>
              <strong>{isAdmin ? customers.length : currentCustomer?.fullName || "None"}</strong>
            </div>
            <div className="metric">
              <span>{isAdmin ? "Accounts" : "My Accounts"}</span>
              <strong>{accounts.length}</strong>
            </div>
          </section>

          <section className="workspace">
            {visiblePanels.forms && (
              <div className="panel forms-panel">
                <CustomerForm onCreate={(data) => runAction(() => api("/customers", { method: "POST", body: JSON.stringify(data) }), "Customer created")} />
                <AccountForm customers={customers} onOpen={(data) => runAction(() => api("/accounts", { method: "POST", body: JSON.stringify(data) }), "Account opened")} />
              </div>
            )}

            {visiblePanels.activity && (
              <ActivityPanel
                accounts={accounts}
                actionTab={actionTab}
                setActionTab={setActionTab}
                onMoney={(data) => {
                  const endpoint = actionTab === "withdraw" ? "withdraw" : "deposit";
                  return runAction(() => api(`/accounts/${data.accountId}/${endpoint}`, {
                    method: "POST",
                    body: JSON.stringify({ amount: Number(data.amount), description: data.description })
                  }), actionTab === "withdraw" ? "Withdrawal posted" : "Deposit posted");
                }}
                onTransfer={(data) => runAction(() => api("/transfers", {
                  method: "POST",
                  body: JSON.stringify({
                    fromAccountId: Number(data.fromAccountId),
                    toAccountId: Number(data.toAccountId),
                    amount: Number(data.amount),
                    description: data.description
                  })
                }), "Transfer complete")}
              />
            )}

            {visiblePanels.customers && (
              <CustomersTable accounts={accounts} customers={customers} onDelete={deleteCustomer} />
            )}

            {visiblePanels.accounts && (
              <AccountsTable
                accounts={accounts}
                accountFilter={accountFilter}
                customers={customers}
                isAdmin={isAdmin}
                setAccountFilter={setAccountFilter}
              />
            )}

            {visiblePanels.transactions && (
              <TransactionsTable
                accounts={accounts}
                ledgerAccount={ledgerAccount}
                setLedgerAccount={setLedgerAccount}
                transactions={transactions}
              />
            )}
          </section>
        </main>
      </div>

      <div className={`toast ${toast ? "show" : ""}`} role="status" aria-live="polite">{toast}</div>
    </>
  );
}
