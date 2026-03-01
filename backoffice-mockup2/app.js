/**
 * VAN Sales Backoffice - SPA with routing, validation, charts, and full data flow.
 */
(function () {
  'use strict';

  const content = document.getElementById('page-content');
  const pageTitle = document.getElementById('page-title');
  const screenLogin = document.getElementById('screen-login');
  const screenMain = document.getElementById('screen-main');
  const currentUserName = document.getElementById('current-user-name');

  let dashboardChart = null;
  let dashboardChart2 = null;

  // --- Auth ---
  function getCurrentUser() {
    try {
      const raw = sessionStorage.getItem('van_sales_user');
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  function setCurrentUser(user) {
    sessionStorage.setItem('van_sales_user', JSON.stringify({ id: user.id, username: user.username, name: user.name, role: user.role }));
  }

  function logout() {
    sessionStorage.removeItem('van_sales_user');
    location.hash = '';
    showScreen('login');
  }

  function showScreen(name) {
    screenLogin.classList.toggle('hidden', name !== 'login');
    screenMain.classList.toggle('hidden', name !== 'main');
    if (name === 'main' && currentUserName) currentUserName.textContent = (getCurrentUser() || {}).name || 'User';
  }

  // --- Toast ---
  function toast(message, type) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const el = document.createElement('div');
    el.className = 'toast' + (type === 'success' ? ' success' : type === 'error' ? ' error' : '');
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => el.remove(), 3500);
  }

  // --- Form validation ---
  const validators = {
    required: (v) => (v !== undefined && v !== null && String(v).trim() !== ''),
    email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v || '')),
    number: (v) => !isNaN(parseFloat(v)) && isFinite(v),
    min: (min) => (v) => validators.number(v) && parseFloat(v) >= min,
    max: (max) => (v) => validators.number(v) && parseFloat(v) <= max,
    minLength: (min) => (v) => String(v || '').length >= min
  };

  function validateForm(form, rules) {
    let valid = true;
    const messages = {};
    for (const name in rules) {
      const field = form.elements[name];
      const value = field ? (field.type === 'number' ? field.valueAsNumber : field.value) : '';
      const ruleList = rules[name];
      for (const r of ruleList) {
        const fn = typeof r === 'function' ? r : (r.validator ? r.validator : validators.required);
        const msg = typeof r === 'object' && r.message ? r.message : 'Invalid value';
        if (!fn(value)) {
          valid = false;
          messages[name] = msg;
          break;
        }
      }
      const errEl = document.getElementById(form.id + '-' + name + '-error') || (field && field.closest('.form-group') && field.closest('.form-group').querySelector('.field-error'));
      if (errEl) errEl.textContent = messages[name] || '';
      if (field) field.classList.toggle('invalid', !!messages[name]);
    }
    return { valid, messages };
  }

  function clearFieldErrors(form) {
    if (!form) return;
    const groups = form.querySelectorAll('.form-group');
    groups.forEach(g => {
      const input = g.querySelector('input, select, textarea');
      const err = g.querySelector('.field-error');
      if (input) input.classList.remove('invalid');
      if (err) err.textContent = '';
    });
  }

  // --- Routing ---
  const routes = {
    dashboard: { title: 'Dashboard', render: renderDashboard },
    execution: { title: 'Live execution', render: renderExecution },
    territories: { title: 'Territories', render: renderTerritories },
    routes: { title: 'Routes', render: renderRoutes },
    targets: { title: 'Targets & KPIs', render: renderTargets },
    customers: { title: 'Customers', render: renderCustomers },
    'customers-add': { title: 'Add Customer', render: renderCustomersAdd },
    'customers-edit': { title: 'Edit Customer', render: renderCustomersEdit },
    'customers-approvals': { title: 'New account approval', render: renderCustomersApprovals },
    'visit-plans': { title: 'Visit plans', render: renderVisitPlans },
    invoices: { title: 'Invoices', render: renderInvoices },
    'invoices-add': { title: 'Add Invoice', render: renderInvoicesAdd },
    'sales-orders': { title: 'Sales Orders', render: renderSalesOrders },
    payments: { title: 'Payments', render: renderPayments },
    'payments-add': { title: 'Record Payment', render: renderPaymentsAdd },
    collections: { title: 'Collections & receivables', render: renderCollections },
    reconciliation: { title: 'Reconciliation', render: renderReconciliation },
    'cash-float': { title: 'Cash & float', render: renderCashFloat },
    products: { title: 'Product catalog', render: renderProducts },
    pricing: { title: 'Pricing', render: renderPricing },
    promotions: { title: 'Promotions', render: renderPromotions },
    inventory: { title: 'Inventory', render: renderInventory },
    'orders-to-load': { title: 'Orders to load (van)', render: renderOrdersToLoadIntoVan },
    transfers: { title: 'Transfers', render: renderTransfers },
    exceptions: { title: 'Exceptions', render: renderExceptions },
    audit: { title: 'Audit & compliance', render: renderAudit },
    reports: { title: 'Reports', render: renderReports },
    'eod-reports': { title: 'EOD Reports', render: renderEodReports },
    // Fleet & commissions
    vans: { title: 'Vans', render: renderVans },
    'van-assignments': { title: 'Van assignments', render: renderVanAssignments },
    commissions: { title: 'Commissions', render: renderCommissions },
    admin: { title: 'Settings & users', render: renderAdmin }
  };

  function getHashRoute() {
    const hash = (location.hash || '#dashboard').slice(1);
    const [path, query] = hash.split('?');
    const params = new URLSearchParams(query || '');
    return { path: path || 'dashboard', params };
  }

  function navigateTo(path, params) {
    const q = params && Object.keys(params).length ? '?' + new URLSearchParams(params).toString() : '';
    location.hash = path + q;
  }

  const NAV_STORAGE_PREFIX = 'van_sales_nav_';
  const WORKFLOW_STORAGE_PREFIX = 'van_sales_workflow_';

  const WORKFLOW_TEXTS = {
    dashboard: 'View KPIs (sales MTD, invoices, payments, customers). Sales trend and orders-by-status charts. Recent activity from invoices and payments. Use "View all" to go to Invoices. Data flow: new customers appear in Invoices/Payments/Visit plans; new invoices in Payments and Collections; payments update invoice remaining and customer balance.',
    execution: 'Monitor reps in real time (status, current/next stop, visits done/planned). Alerts: late start, exceptions, low stock. Visit status: today\'s planned visits and completion. Session log: app login/sync/payment events.',
    territories: 'Define territories and assign a rep. List shows code, name, rep, customer count. Add/Edit from tabs. Customer–rep assignment drives Routes and Workload.',
    routes: 'View daily routes (rep, date, stops). Route vs actual: compare planned vs actual times and adherence. Workload: customers per rep. Add/Edit route from tab.',
    targets: 'Set monthly targets per rep (revenue, visits, new accounts, collection %). Performance tab shows achievement vs target.',
    customers: 'List customers; search; Add/Edit. New customers appear in Invoices and Payments dropdowns and in Visit plans.',
    'customers-add': 'Add a new customer. Data flows to Customers list, Invoices, Payments, and Visit plans.',
    'customers-edit': 'Edit customer details. Changes reflect everywhere the customer is used.',
    'customers-approvals': 'Review accounts submitted from the field. Approve or Reject; approved can be created as customers.',
    'visit-plans': 'Set visit frequency per customer (e.g. 2 per week). List shows last visit and next due. Add/Edit from tab.',
    invoices: 'List invoices; filter. Add invoice (customer, amount, date). New invoices appear in Payments and Collections aging.',
    'invoices-add': 'Create invoice for a customer. Appears in Invoices list, Dashboard activity, and Payments.',
    'sales-orders': 'View sales orders and shipment status (open/partial/shipped).',
    payments: 'List payments; Record payment (invoice, amount). Payment updates invoice remaining and customer balance; appears in Reconciliation and Collections.',
    'payments-add': 'Record a payment against an invoice. Updates invoice remaining amount and customer balance.',
    collections: 'View aging buckets (current, 1–30, 31–60, 61–90, 90+ days) and by customer. Data comes from invoices and payments.',
    reconciliation: 'List payments with reconciled status and bank ref. Mark as reconciled with bank reference.',
    'cash-float': 'View opening/closing float and expected vs actual cash per rep/date. Record closing from tab to close the day.',
    products: 'List products. Add/Edit product (item no, description, UoM, category). Used in Pricing and Inventory.',
    pricing: 'List customer-specific prices. Add/Edit (customer, item, price, dates).',
    promotions: 'List promotions (code, type, value, period, status). Add/Edit.',
    inventory: 'Multi-location stock; returns & damage; stock counts; lost sales. Tabs for each.',
    'orders-to-load': 'Orders not yet fully shipped that are to be loaded into vans. Use "Load to van" to create a transfer in for the selected order.',
    transfers: 'Transfer In and Transfer Out lists with status.',
    exceptions: 'Cash and inventory exceptions from the field. Resolve to close; status updates.',
    audit: 'Audit trail (order/payment actions) and compliance reports (visit/payment/route %).',
    reports: 'Standard reports (EOD, sales, collections, exceptions). Export (mock).',
    'eod-reports': 'View end-of-day reports by date and rep (sales, invoices, cash, credit).',
    vans: 'Define vans in the fleet and see their current driver (sales rep) and status. Used together with Orders to load and Inventory to understand stock per van.',
    'van-assignments': 'Assign vans to drivers/sales reps. Active assignment shows who is currently driving each van; completed assignments provide history.',
    commissions: 'View and manage sales commissions per rep and period. Commissions are calculated from invoices and can be approved and marked as paid.',
    admin: 'Portal users (list); Configuration (key/value); Mobile app users; Admin audit log. Edit config in tab or inline.'
  };

  function getWorkflowPanelHTML(path) {
    const text = WORKFLOW_TEXTS[path] || 'This page is part of the VAN Sales backoffice. Use the list to view data and forms to add or edit.';
    const collapsed = sessionStorage.getItem(WORKFLOW_STORAGE_PREFIX + path) !== 'false';
    return '<div class="workflow-panel ' + (collapsed ? 'collapsed' : '') + '" data-workflow-route="' + (path || '') + '">' +
      '<button type="button" class="workflow-toggle" aria-expanded="' + (!collapsed) + '" aria-label="' + (collapsed ? 'Expand page workflow' : 'Collapse page workflow') + '">' +
      '<i data-lucide="chevron-right" class="workflow-chevron"></i>' +
      '</button>' +
      '<div class="workflow-body">' +
      '<p class="workflow-text">' + escapeHtml(text) + '</p>' +
      '</div></div>';
  }

  function prependWorkflowPanel(container, path) {
    if (!container || !path) return;
    const panelHtml = getWorkflowPanelHTML(path);
    const wrap = document.createElement('div');
    wrap.innerHTML = panelHtml;
    const panel = wrap.firstElementChild;
    if (panel && container.firstChild) {
      container.insertBefore(panel, container.firstChild);
    } else if (panel) {
      container.appendChild(panel);
    }
    const toggle = panel && panel.querySelector('.workflow-toggle');
    if (toggle && panel) {
      toggle.addEventListener('click', function () {
        panel.classList.toggle('collapsed');
        sessionStorage.setItem(WORKFLOW_STORAGE_PREFIX + path, panel.classList.contains('collapsed') ? 'true' : 'false');
        toggle.setAttribute('aria-expanded', panel.classList.contains('collapsed') ? 'false' : 'true');
        if (typeof lucide !== 'undefined') lucide.createIcons();
      });
    }
  }

  function initSidebar() {
    const nav = document.getElementById('sidebar-nav');
    if (!nav) return;
    nav.querySelectorAll('.nav-parent').forEach(parent => {
      const id = parent.getAttribute('data-parent-id');
      const stored = sessionStorage.getItem(NAV_STORAGE_PREFIX + id);
      // Default: all collapsed; only expand if user previously expanded (stored === 'true')
      if (stored === 'true') {
        parent.classList.remove('collapsed');
        const t = parent.querySelector('.nav-parent-toggle');
        if (t) t.setAttribute('aria-expanded', 'true');
      } else {
        parent.classList.add('collapsed');
        const t = parent.querySelector('.nav-parent-toggle');
        if (t) t.setAttribute('aria-expanded', 'false');
      }
      const btn = parent.querySelector('.nav-parent-toggle');
      if (btn) {
        btn.addEventListener('click', function (e) {
          e.preventDefault();
          const isCurrentlyExpanded = !parent.classList.contains('collapsed');
          
          // Collapse all other nav-parents
          nav.querySelectorAll('.nav-parent').forEach(otherParent => {
            if (otherParent !== parent) {
              otherParent.classList.add('collapsed');
              const otherToggle = otherParent.querySelector('.nav-parent-toggle');
              if (otherToggle) {
                otherToggle.setAttribute('aria-expanded', 'false');
                sessionStorage.setItem(NAV_STORAGE_PREFIX + otherParent.getAttribute('data-parent-id'), 'false');
              }
            }
          });
          
          // Toggle the clicked parent
          parent.classList.toggle('collapsed');
          const isExpanded = !parent.classList.contains('collapsed');
          btn.setAttribute('aria-expanded', isExpanded ? 'true' : 'false');
          sessionStorage.setItem(NAV_STORAGE_PREFIX + id, isExpanded ? 'true' : 'false');
          if (typeof lucide !== 'undefined') lucide.createIcons();
        });
      }
    });
  }

  function updateSidebarActive(path) {
    // First, collapse all nav-parents and clear active states
    document.querySelectorAll('.nav-parent').forEach(p => {
      p.classList.add('collapsed');
      p.classList.remove('active-parent');
      const toggle = p.querySelector('.nav-parent-toggle');
      if (toggle) toggle.setAttribute('aria-expanded', 'false');
    });
    
    // Clear all active states
    document.querySelectorAll('.nav-item, .nav-sub-item').forEach(n => {
      n.classList.remove('active');
    });
    
    // Then, update active states
    document.querySelectorAll('.nav-item, .nav-sub-item').forEach(n => {
      const href = (n.getAttribute('href') || '').replace('#', '').split('?')[0];
      const active = href === path || (path.startsWith('customers') && href === 'customers') || (path.startsWith('invoices') && href === 'invoices') || (path.startsWith('payments') && href === 'payments');
      
      if (active) {
        n.classList.add('active');
        
        // If this is an active sub-item, expand its parent
        if (n.classList.contains('nav-sub-item')) {
          const parent = n.closest('.nav-parent');
          if (parent) {
            parent.classList.remove('collapsed');
            parent.classList.add('active-parent');
            const toggle = parent.querySelector('.nav-parent-toggle');
            if (toggle) {
              toggle.setAttribute('aria-expanded', 'true');
              const parentId = parent.getAttribute('data-parent-id');
              sessionStorage.setItem(NAV_STORAGE_PREFIX + parentId, 'true');
            }
          }
        }
      }
    });
  }

  function handleRoute() {
    const user = getCurrentUser();
    if (!user && getHashRoute().path !== 'logout') {
      showScreen('login');
      return;
    }
    if (getHashRoute().path === 'logout') {
      logout();
      return;
    }
    showScreen('main');
    const { path, params } = getHashRoute();
    const route = routes[path] || routes.dashboard;
    pageTitle.textContent = route.title || 'Dashboard';
    updateSidebarActive(path);
    if (route.render) {
      content.innerHTML = '';
      route.render(params, content);
      prependWorkflowPanel(content, path);
    }
    if (typeof lucide !== 'undefined') lucide.createIcons();
  }

  // --- Render: Dashboard ---
  function renderDashboard(_, container) {
    const stats = Database.getDashboardStats();
    const activities = Database.getActivities();
    container.innerHTML = `
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-icon purple"><i data-lucide="trending-up"></i></div>
          <div class="stat-value">${formatMoney(stats.totalSales)}</div>
          <div class="stat-label">Sales (MTD)</div>
        </div>
        <div class="stat-card">
          <div class="stat-icon blue"><i data-lucide="file-text"></i></div>
          <div class="stat-value">${stats.totalInvoices}</div>
          <div class="stat-label">Invoices</div>
        </div>
        <div class="stat-card">
          <div class="stat-icon green"><i data-lucide="credit-card"></i></div>
          <div class="stat-value">${formatMoney(stats.totalPaymentsAmount)}</div>
          <div class="stat-label">Payments (MTD)</div>
        </div>
        <div class="stat-card">
          <div class="stat-icon amber"><i data-lucide="users"></i></div>
          <div class="stat-value">${stats.customersCount}</div>
          <div class="stat-label">Customers</div>
        </div>
      </div>
      <div class="charts-row">
        <div class="card">
          <div class="card-header">
            <span class="card-title"><i data-lucide="bar-chart-2"></i> Sales trend (last 7 days)</span>
          </div>
          <div class="chart-container"><canvas id="chart-sales"></canvas></div>
        </div>
        <div class="card">
          <div class="card-header">
            <span class="card-title"><i data-lucide="pie-chart"></i> Orders by status</span>
          </div>
          <div class="chart-container"><canvas id="chart-orders"></canvas></div>
        </div>
      </div>
      <div class="charts-row">
        <div class="card">
          <div class="card-header">
            <span class="card-title"><i data-lucide="activity"></i> Recent activity</span>
            <a href="#invoices" class="btn btn-secondary btn-sm">View all</a>
          </div>
          <ul class="activity-list" style="padding:0 20px 20px;">
            ${(activities.slice(0, 6).map(a => `
              <li>
                <div class="activity-icon ${a.type}"><i data-lucide="${a.type === 'invoice' ? 'file-text' : 'credit-card'}"></i></div>
                <div class="activity-body">
                  <div class="activity-title">${escapeHtml(a.title)}</div>
                  <div class="activity-sub">${escapeHtml(a.subtitle)}</div>
                </div>
                <span class="activity-date">${escapeHtml(a.date)}</span>
              </li>
            `).join('')) || '<li class="empty-state">No recent activity</li>'}
          </ul>
        </div>
      </div>
    `;
    const canvas = document.getElementById('chart-sales');
    if (canvas && typeof Chart !== 'undefined') {
      if (dashboardChart) dashboardChart.destroy();
      const ctx = canvas.getContext('2d');
      dashboardChart = new Chart(ctx, {
        type: 'bar',
        data: {
          labels: stats.last7Days.map(d => d.label),
          datasets: [{ label: 'Sales (SAR)', data: stats.last7Days.map(d => d.sales), backgroundColor: 'rgba(79, 70, 229, 0.7)', borderRadius: 6 }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            y: { beginAtZero: true, grid: { color: '#e2e8f0' } },
            x: { grid: { display: false } }
          }
        }
      });
    }
    const orders = Database.getSalesOrders();
    const statusCounts = { Shipped: 0, Partial: 0, Open: 0 };
    orders.forEach(o => { statusCounts[o.status] = (statusCounts[o.status] || 0) + 1; });
    const canvas2 = document.getElementById('chart-orders');
    if (canvas2 && typeof Chart !== 'undefined') {
      if (dashboardChart2) dashboardChart2.destroy();
      dashboardChart2 = new Chart(canvas2.getContext('2d'), {
        type: 'doughnut',
        data: {
          labels: ['Shipped', 'Partial', 'Open'],
          datasets: [{ data: [statusCounts.Shipped, statusCounts.Partial, statusCounts.Open], backgroundColor: ['#059669', '#d97706', '#64748b'] }]
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } }
        }
      });
    }
    lucide.createIcons();
  }

  // --- Render: Customers ---
  function renderCustomers(_, container) {
    const search = (document.getElementById('customer-search') || {}).value || '';
    const list = Database.getCustomers({ search });
    const allCustomers = Database.getCustomers();
    const totalBalance = allCustomers.reduce((s, c) => s + (c.balanceLcy || 0), 0);
    container.innerHTML = `
      <div class="stats-grid mb-4">
        <div class="stat-card"><div class="stat-icon blue"><i data-lucide="users"></i></div><div class="stat-value">${allCustomers.length}</div><div class="stat-label">Customers</div></div>
        <div class="stat-card"><div class="stat-icon amber"><i data-lucide="wallet"></i></div><div class="stat-value">${formatMoney(totalBalance)}</div><div class="stat-label">Total balance (SAR)</div></div>
      </div>
      <div class="card mb-4">
        <div class="card-header">
          <span class="card-title"><i data-lucide="users"></i> Customers</span>
          <div style="display:flex;gap:12px;align-items:center;">
            <input type="search" id="customer-search" placeholder="Search by name or number..." value="${escapeHtml(search)}" style="padding:8px 12px;border:1px solid var(--border);border-radius:8px;min-width:220px;" />
            <a href="#customers-add" class="btn btn-primary"><i data-lucide="plus" class="btn-icon"></i> Add customer</a>
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>No</th><th>Name</th><th>Phone</th><th>Salesperson</th><th>Balance (SAR)</th><th>Credit limit</th><th></th></tr></thead>
            <tbody>
              ${list.length ? list.map(c => `
                <tr>
                  <td>${escapeHtml(c.no)}</td>
                  <td>${escapeHtml(c.name)}</td>
                  <td>${escapeHtml(c.phoneNo)}</td>
                  <td>${escapeHtml(c.salespersonCode)}</td>
                  <td class="num">${formatMoney(c.balanceLcy)}</td>
                  <td class="num">${formatMoney(c.creditLimitLcy)}</td>
                  <td><a href="#customers-edit?id=${encodeURIComponent(c.id)}" class="btn btn-secondary btn-sm">Edit</a></td>
                </tr>
              `).join('') : '<tr><td colspan="7" class="empty-state">No customers found. <a href="#customers-add" class="link">Add one</a>.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    `;
    const searchEl = document.getElementById('customer-search');
    if (searchEl) searchEl.addEventListener('input', () => { navigateTo('customers'); handleRoute(); });
    lucide.createIcons();
  }

  function renderCustomersAdd(_, container) {
    const salespersons = Database.getSalespersons();
    const locations = Database.getLocations();
    container.innerHTML = `
      <div class="card">
        <div class="card-header"><span class="card-title"><i data-lucide="user-plus"></i> New customer</span></div>
        <div style="padding:20px;">
          <form id="form-customer-add" class="form-section">
            <div class="form-row">
              <div class="form-group">
                <label for="customer-name">Name *</label>
                <input type="text" id="customer-name" name="name" required placeholder="Business name" />
                <span class="field-error" id="form-customer-add-name-error"></span>
              </div>
              <div class="form-group">
                <label for="customer-phone">Phone *</label>
                <input type="tel" id="customer-phone" name="phoneNo" required placeholder="+966..." />
                <span class="field-error" id="form-customer-add-phoneNo-error"></span>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label for="customer-postCode">Post code</label>
                <input type="text" id="customer-postCode" name="postCode" placeholder="Post code" />
              </div>
              <div class="form-group">
                <label for="customer-location">Location</label>
                <select id="customer-location" name="locationCode">${locations.map(l => `<option value="${escapeHtml(l.code)}">${escapeHtml(l.name)}</option>`).join('')}</select>
              </div>
              <div class="form-group">
                <label for="customer-salesperson">Salesperson</label>
                <select id="customer-salesperson" name="salespersonCode">${salespersons.map(s => `<option value="${escapeHtml(s.code)}">${escapeHtml(s.name)}</option>`).join('')}</select>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label for="customer-creditLimit">Credit limit (SAR)</label>
                <input type="number" id="customer-creditLimit" name="creditLimitLcy" min="0" step="0.01" value="0" placeholder="0" />
                <span class="field-error" id="form-customer-add-creditLimitLcy-error"></span>
              </div>
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary"><i data-lucide="check" class="btn-icon"></i> Save</button>
              <a href="#customers" class="btn btn-secondary">Cancel</a>
            </div>
          </form>
        </div>
      </div>
    `;
    document.getElementById('form-customer-add').addEventListener('submit', function (e) {
      e.preventDefault();
      clearFieldErrors(this);
      const res = validateForm(this, { name: [validators.required], phoneNo: [validators.required], creditLimitLcy: [validators.number, validators.min(0)] });
      if (!res.valid) { toast('Please fix the errors below.', 'error'); return; }
      const form = e.target;
      Database.addCustomer({
        name: form.elements.name.value.trim(),
        phoneNo: form.elements.phoneNo.value.trim(),
        postCode: form.elements.postCode.value.trim(),
        locationCode: form.elements.locationCode.value,
        salespersonCode: form.elements.salespersonCode.value,
        creditLimitLcy: parseFloat(form.elements.creditLimitLcy.value) || 0
      });
      toast('Customer added. You will see them in the list and in invoice/payment forms.', 'success');
      navigateTo('customers');
      handleRoute();
    });
    lucide.createIcons();
  }

  function renderCustomersEdit(params, container) {
    const id = params.get('id');
    const c = Database.getCustomerById(id) || Database.getCustomerByNo(id);
    if (!c) { container.innerHTML = '<p>Customer not found.</p><a href="#customers" class="link">Back to list</a>'; return; }
    const salespersons = Database.getSalespersons();
    const locations = Database.getLocations();
    container.innerHTML = `
      <div class="card">
        <div class="card-header"><span class="card-title"><i data-lucide="user-cog"></i> Edit ${escapeHtml(c.name)}</span></div>
        <div style="padding:20px;">
          <form id="form-customer-edit" class="form-section">
            <input type="hidden" name="id" value="${escapeHtml(c.id)}" />
            <div class="form-row">
              <div class="form-group">
                <label>Customer no</label>
                <input type="text" value="${escapeHtml(c.no)}" disabled />
              </div>
              <div class="form-group">
                <label for="edit-name">Name *</label>
                <input type="text" id="edit-name" name="name" required value="${escapeHtml(c.name)}" />
                <span class="field-error" id="form-customer-edit-name-error"></span>
              </div>
              <div class="form-group">
                <label for="edit-phone">Phone *</label>
                <input type="tel" id="edit-phone" name="phoneNo" required value="${escapeHtml(c.phoneNo)}" />
                <span class="field-error" id="form-customer-edit-phoneNo-error"></span>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label for="edit-postCode">Post code</label>
                <input type="text" id="edit-postCode" name="postCode" value="${escapeHtml(c.postCode)}" />
              </div>
              <div class="form-group">
                <label for="edit-location">Location</label>
                <select id="edit-location" name="locationCode">${locations.map(l => `<option value="${escapeHtml(l.code)}" ${l.code === c.locationCode ? 'selected' : ''}>${escapeHtml(l.name)}</option>`).join('')}</select>
              </div>
              <div class="form-group">
                <label for="edit-salesperson">Salesperson</label>
                <select id="edit-salesperson" name="salespersonCode">${salespersons.map(s => `<option value="${escapeHtml(s.code)}" ${s.code === c.salespersonCode ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}</select>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label for="edit-creditLimit">Credit limit (SAR)</label>
                <input type="number" id="edit-creditLimit" name="creditLimitLcy" min="0" value="${c.creditLimitLcy}" />
                <span class="field-error" id="form-customer-edit-creditLimitLcy-error"></span>
              </div>
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary"><i data-lucide="check" class="btn-icon"></i> Update</button>
              <a href="#customers" class="btn btn-secondary">Cancel</a>
            </div>
          </form>
        </div>
      </div>
    `;
    document.getElementById('form-customer-edit').addEventListener('submit', function (e) {
      e.preventDefault();
      clearFieldErrors(this);
      const res = validateForm(this, { name: [validators.required], phoneNo: [validators.required], creditLimitLcy: [validators.number, validators.min(0)] });
      if (!res.valid) { toast('Please fix the errors below.', 'error'); return; }
      const form = e.target;
      Database.updateCustomer(c.id, {
        name: form.elements.name.value.trim(),
        phoneNo: form.elements.phoneNo.value.trim(),
        postCode: form.elements.postCode.value.trim(),
        locationCode: form.elements.locationCode.value,
        salespersonCode: form.elements.salespersonCode.value,
        creditLimitLcy: parseFloat(form.elements.creditLimitLcy.value) || 0
      });
      toast('Customer updated.', 'success');
      navigateTo('customers');
      handleRoute();
    });
    lucide.createIcons();
  }

  // --- Render: Invoices ---
  function renderInvoices(params, container) {
    const list = Database.getInvoices();
    const editId = params.get('edit') || '';
    const invoice = editId ? Database.getInvoiceById(editId) || Database.getInvoiceByNo(editId) : null;
    const totalAmount = list.reduce((s, i) => s + (i.amountIncludingVat || i.amount || 0), 0);
    const totalRemaining = list.reduce((s, i) => s + (i.remainingAmount || 0), 0);
    const customers = Database.getCustomers();
    const salespersons = Database.getSalespersons();
    container.innerHTML = `
      <div class="tabs">
        <button type="button" class="tab active" data-tab="list">List</button>
        <button type="button" class="tab" data-tab="add">Add invoice</button>
        ${invoice ? '<button type="button" class="tab" data-tab="edit">Edit</button>' : ''}
      </div>
      <div class="stats-grid mb-4">
        <div class="stat-card"><div class="stat-icon blue"><i data-lucide="file-text"></i></div><div class="stat-value">${list.length}</div><div class="stat-label">Invoices</div></div>
        <div class="stat-card"><div class="stat-icon green"><i data-lucide="circle-dollar-sign"></i></div><div class="stat-value">${formatMoney(totalAmount)}</div><div class="stat-label">Total amount (SAR)</div></div>
        <div class="stat-card"><div class="stat-icon amber"><i data-lucide="clock"></i></div><div class="stat-value">${formatMoney(totalRemaining)}</div><div class="stat-label">Outstanding (SAR)</div></div>
      </div>
      <div id="inv-list" class="card">
        <div class="card-header">
          <span class="card-title"><i data-lucide="file-text"></i> Invoices</span>
          <a href="#invoices-add" class="btn btn-primary"><i data-lucide="plus" class="btn-icon"></i> Add invoice</a>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>No</th><th>Customer</th><th>Posting date</th><th>Amount (SAR)</th><th>Remaining</th><th>Salesperson</th><th></th></tr></thead>
            <tbody>
              ${list.length ? list.map(i => `
                <tr>
                  <td>${escapeHtml(i.no)}</td>
                  <td>${escapeHtml(i.sellToCustomerName)}</td>
                  <td>${escapeHtml(i.postingDate)}</td>
                  <td class="num">${formatMoney(i.amountIncludingVat || i.amount)}</td>
                  <td class="num">${formatMoney(i.remainingAmount)}</td>
                  <td>${escapeHtml(i.salespersonCode)}</td>
                  <td><a href="#invoices?edit=${encodeURIComponent(i.id)}" class="btn btn-secondary btn-sm">Edit</a></td>
                </tr>
              `).join('') : '<tr><td colspan="7" class="empty-state">No invoices. <a href="#invoices-add" class="link">Add one</a>.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
      <div id="inv-add" class="card hidden">
        <div class="card-header"><span class="card-title"><i data-lucide="file-plus"></i> New invoice</span></div>
        <div style="padding:20px;">
          <form id="form-invoice-add" class="form-section">
            <div class="form-row">
              <div class="form-group">
                <label for="inv-customer">Customer *</label>
                <select id="inv-customer" name="sellToCustomerNo" required>
                  <option value="">Select customer...</option>
                  ${(Database.getCustomers()).map(c => `<option value="${escapeHtml(c.no)}">${escapeHtml(c.name)} (${escapeHtml(c.no)})</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label for="inv-amount">Amount (SAR) *</label>
                <input type="number" id="inv-amount" name="amount" required min="0.01" step="0.01" placeholder="0.00" />
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label for="inv-date">Posting date</label>
                <input type="date" id="inv-date" name="postingDate" value="${new Date().toISOString().slice(0, 10)}" />
              </div>
              <div class="form-group">
                <label for="inv-salesperson">Salesperson</label>
                <select id="inv-salesperson" name="salespersonCode">${salespersons.map(s => `<option value="${escapeHtml(s.code)}">${escapeHtml(s.name)}</option>`).join('')}</select>
              </div>
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary"><i data-lucide="check" class="btn-icon"></i> Create invoice</button>
              <a href="#invoices" class="btn btn-secondary">Cancel</a>
            </div>
          </form>
        </div>
      </div>
      ${invoice ? `
      <div id="inv-edit" class="card hidden">
        <div class="card-header"><span class="card-title"><i data-lucide="edit"></i> Edit invoice ${escapeHtml(invoice.no)}</span></div>
        <div style="padding:20px;">
          <form id="form-invoice-edit" class="form-section">
            <input type="hidden" name="id" value="${escapeHtml(invoice.id)}" />
            <div class="form-row">
              <div class="form-group">
                <label>Invoice no</label>
                <input type="text" value="${escapeHtml(invoice.no)}" disabled />
              </div>
              <div class="form-group">
                <label for="inv-edit-amount">Amount (SAR) *</label>
                <input type="number" id="inv-edit-amount" name="amount" required min="0.01" step="0.01" value="${invoice.amountIncludingVat != null ? invoice.amountIncludingVat : invoice.amount}" />
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label for="inv-edit-date">Posting date</label>
                <input type="date" id="inv-edit-date" name="postingDate" value="${escapeHtml(invoice.postingDate || '')}" />
              </div>
              <div class="form-group">
                <label for="inv-edit-salesperson">Salesperson</label>
                <select id="inv-edit-salesperson" name="salespersonCode">${salespersons.map(s => `<option value="${escapeHtml(s.code)}" ${s.code === (invoice.salespersonCode || '') ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}</select>
              </div>
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary"><i data-lucide="check" class="btn-icon"></i> Update</button>
              <a href="#invoices" class="btn btn-secondary">Cancel</a>
            </div>
          </form>
        </div>
      </div>
      ` : ''}
    `;
    const tabBtns = container.querySelectorAll('.tab');
    const panelIds = invoice ? ['inv-list', 'inv-add', 'inv-edit'] : ['inv-list', 'inv-add'];
    const tabKeys = invoice ? ['list', 'add', 'edit'] : ['list', 'add'];
    tabBtns.forEach(btn => {
      btn.addEventListener('click', function () {
        tabBtns.forEach(b => b.classList.remove('active'));
        this.classList.add('active');
        const tab = this.getAttribute('data-tab');
        panelIds.forEach((id, i) => {
          const el = document.getElementById(id);
          if (el) el.classList.toggle('hidden', tab !== tabKeys[i]);
        });
      });
    });
    if (invoice) {
      const editPanel = document.getElementById('inv-edit');
      if (editPanel) editPanel.classList.remove('hidden');
      document.getElementById('inv-list').classList.add('hidden');
      tabBtns[0].classList.remove('active');
      const editTab = container.querySelector('.tab[data-tab="edit"]');
      if (editTab) editTab.classList.add('active');
    }
    const formAdd = document.getElementById('form-invoice-add');
    if (formAdd) {
      formAdd.addEventListener('submit', function (e) {
        e.preventDefault();
        clearFieldErrors(this);
        const res = validateForm(this, { sellToCustomerNo: [validators.required], amount: [validators.required, validators.min(0.01)] });
        if (!res.valid) { toast('Please fix the errors below.', 'error'); return; }
        const form = e.target;
        const amount = parseFloat(form.elements.amount.value);
        Database.addInvoice({
          sellToCustomerNo: form.elements.sellToCustomerNo.value,
          amount,
          amountIncludingVat: amount * 1.15,
          postingDate: form.elements.postingDate.value,
          salespersonCode: form.elements.salespersonCode.value
        });
        toast('Invoice created.', 'success');
        navigateTo('invoices');
        handleRoute();
      });
    }
    const formEdit = document.getElementById('form-invoice-edit');
    if (formEdit) {
      formEdit.addEventListener('submit', function (e) {
        e.preventDefault();
        const id = formEdit.querySelector('input[name="id"]').value;
        const amount = parseFloat(formEdit.querySelector('#inv-edit-amount').value);
        if (!id || isNaN(amount) || amount < 0.01) { toast('Invalid amount.', 'error'); return; }
        Database.updateInvoice(id, { amountIncludingVat: amount, postingDate: formEdit.querySelector('#inv-edit-date').value, salespersonCode: formEdit.querySelector('#inv-edit-salesperson').value });
        toast('Invoice updated.', 'success');
        navigateTo('invoices');
        handleRoute();
      });
    }
    lucide.createIcons();
  }

  function renderInvoicesAdd(_, container) {
    const customers = Database.getCustomers();
    const salespersons = Database.getSalespersons();
    container.innerHTML = `
      <div class="card">
        <div class="card-header"><span class="card-title"><i data-lucide="file-plus"></i> New invoice</span></div>
        <div style="padding:20px;">
          <form id="form-invoice-add" class="form-section">
            <div class="form-row">
              <div class="form-group">
                <label for="inv-customer">Customer *</label>
                <select id="inv-customer" name="sellToCustomerNo" required>
                  <option value="">Select customer...</option>
                  ${customers.map(c => `<option value="${escapeHtml(c.no)}">${escapeHtml(c.name)} (${escapeHtml(c.no)})</option>`).join('')}
                </select>
                <span class="field-error" id="form-invoice-add-sellToCustomerNo-error"></span>
              </div>
              <div class="form-group">
                <label for="inv-amount">Amount (SAR) *</label>
                <input type="number" id="inv-amount" name="amount" required min="0.01" step="0.01" placeholder="0.00" />
                <span class="field-error" id="form-invoice-add-amount-error"></span>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label for="inv-date">Posting date</label>
                <input type="date" id="inv-date" name="postingDate" value="${new Date().toISOString().slice(0, 10)}" />
              </div>
              <div class="form-group">
                <label for="inv-salesperson">Salesperson</label>
                <select id="inv-salesperson" name="salespersonCode">${salespersons.map(s => `<option value="${escapeHtml(s.code)}">${escapeHtml(s.name)}</option>`).join('')}</select>
              </div>
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary"><i data-lucide="check" class="btn-icon"></i> Create invoice</button>
              <a href="#invoices" class="btn btn-secondary">Cancel</a>
            </div>
          </form>
        </div>
      </div>
    `;
    document.getElementById('form-invoice-add').addEventListener('submit', function (e) {
      e.preventDefault();
      clearFieldErrors(this);
      const res = validateForm(this, { sellToCustomerNo: [validators.required], amount: [validators.required, validators.min(0.01)] });
      if (!res.valid) { toast('Please fix the errors below.', 'error'); return; }
      const form = e.target;
      const amount = parseFloat(form.elements.amount.value);
      Database.addInvoice({
        sellToCustomerNo: form.elements.sellToCustomerNo.value,
        amount,
        amountIncludingVat: amount * 1.15,
        postingDate: form.elements.postingDate.value,
        salespersonCode: form.elements.salespersonCode.value
      });
      toast('Invoice created. It will appear in the list and in Payments.', 'success');
      navigateTo('invoices');
      handleRoute();
    });
    lucide.createIcons();
  }

  // --- Render: Sales orders ---
  function renderSalesOrders(params, container) {
    const list = Database.getSalesOrders();
    const editId = params.get('edit') || '';
    const order = editId && Database.getSalesOrderById ? Database.getSalesOrderById(editId) : null;
    const customers = Database.getCustomers();
    const salespersons = Database.getSalespersons();
    const byStatus = { Open: 0, Partial: 0, Shipped: 0 };
    list.forEach(o => { byStatus[o.status] = (byStatus[o.status] || 0) + 1; });
    container.innerHTML = `
      <div class="tabs">
        <button type="button" class="tab active" data-tab="list">List</button>
        <button type="button" class="tab" data-tab="add">Add order</button>
        ${order ? '<button type="button" class="tab" data-tab="edit">Edit</button>' : ''}
      </div>
      <div class="stats-grid mb-4">
        <div class="stat-card"><div class="stat-icon blue"><i data-lucide="package"></i></div><div class="stat-value">${list.length}</div><div class="stat-label">Total orders</div></div>
        <div class="stat-card"><div class="stat-icon amber"><i data-lucide="clock"></i></div><div class="stat-value">${byStatus.Open || 0}</div><div class="stat-label">Open</div></div>
        <div class="stat-card"><div class="stat-icon purple"><i data-lucide="package-minus"></i></div><div class="stat-value">${byStatus.Partial || 0}</div><div class="stat-label">Partial</div></div>
        <div class="stat-card"><div class="stat-icon green"><i data-lucide="check-circle"></i></div><div class="stat-value">${byStatus.Shipped || 0}</div><div class="stat-label">Shipped</div></div>
      </div>
      <div id="so-list" class="card">
        <div class="card-header">
          <span class="card-title"><i data-lucide="package"></i> Sales orders</span>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Document no</th><th>Customer</th><th>Shipment date</th><th>Quantity</th><th>Shipped</th><th>Status</th><th></th></tr></thead>
            <tbody>
              ${list.length ? list.map(o => `
                <tr>
                  <td>${escapeHtml(o.documentNo)}</td>
                  <td>${escapeHtml(o.customerName)}</td>
                  <td>${escapeHtml(o.shipmentDate)}</td>
                  <td class="num">${o.quantity}</td>
                  <td class="num">${o.shippedQuantity}</td>
                  <td><span class="badge badge-${o.status === 'Shipped' ? 'success' : o.status === 'Partial' ? 'warning' : 'neutral'}">${escapeHtml(o.status)}</span></td>
                  <td><a href="#sales-orders?edit=${encodeURIComponent(o.id)}" class="btn btn-secondary btn-sm">Edit</a></td>
                </tr>
              `).join('') : '<tr><td colspan="7" class="empty-state">No sales orders.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
      <div id="so-add" class="card hidden">
        <div class="card-header"><span class="card-title"><i data-lucide="plus"></i> Add sales order</span></div>
        <div style="padding:20px;">
          <form id="form-so-add" class="form-section">
            <div class="form-row">
              <div class="form-group">
                <label for="so-customer">Customer *</label>
                <select id="so-customer" name="sellToCustomerNo" required>${customers.map(c => `<option value="${escapeHtml(c.no)}">${escapeHtml(c.name)} (${escapeHtml(c.no)})</option>`).join('')}</select>
              </div>
              <div class="form-group">
                <label for="so-quantity">Quantity *</label>
                <input type="number" id="so-quantity" name="quantity" required min="0" value="0" />
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label for="so-shipdate">Shipment date</label>
                <input type="date" id="so-shipdate" name="shipmentDate" value="${new Date().toISOString().slice(0, 10)}" />
              </div>
              <div class="form-group">
                <label for="so-rep">Salesperson</label>
                <select id="so-rep" name="salespersonCode">${salespersons.map(s => `<option value="${escapeHtml(s.code)}">${escapeHtml(s.name)}</option>`).join('')}</select>
              </div>
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary"><i data-lucide="check" class="btn-icon"></i> Add order</button>
              <a href="#sales-orders" class="btn btn-secondary">Cancel</a>
            </div>
          </form>
        </div>
      </div>
      ${order ? `
      <div id="so-edit" class="card hidden">
        <div class="card-header"><span class="card-title"><i data-lucide="edit"></i> Edit order ${escapeHtml(order.documentNo)}</span></div>
        <div style="padding:20px;">
          <form id="form-so-edit" class="form-section">
            <input type="hidden" name="id" value="${escapeHtml(order.id)}" />
            <div class="form-row">
              <div class="form-group">
                <label>Document no</label>
                <input type="text" value="${escapeHtml(order.documentNo)}" disabled />
              </div>
              <div class="form-group">
                <label for="so-edit-quantity">Quantity *</label>
                <input type="number" id="so-edit-quantity" name="quantity" required min="0" value="${order.quantity}" />
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label for="so-edit-shipped">Shipped quantity</label>
                <input type="number" id="so-edit-shipped" name="shippedQuantity" min="0" value="${order.shippedQuantity || 0}" />
              </div>
              <div class="form-group">
                <label for="so-edit-shipdate">Shipment date</label>
                <input type="date" id="so-edit-shipdate" name="shipmentDate" value="${escapeHtml(order.shipmentDate || '')}" />
              </div>
              <div class="form-group">
                <label for="so-edit-status">Status</label>
                <select id="so-edit-status" name="status">
                  <option value="Open" ${order.status === 'Open' ? 'selected' : ''}>Open</option>
                  <option value="Partial" ${order.status === 'Partial' ? 'selected' : ''}>Partial</option>
                  <option value="Shipped" ${order.status === 'Shipped' ? 'selected' : ''}>Shipped</option>
                </select>
              </div>
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary"><i data-lucide="check" class="btn-icon"></i> Update</button>
              <a href="#sales-orders" class="btn btn-secondary">Cancel</a>
            </div>
          </form>
        </div>
      </div>
      ` : ''}
    `;
    container.querySelectorAll('.tab').forEach(btn => {
      btn.addEventListener('click', function () {
        container.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
        this.classList.add('active');
        const tab = this.getAttribute('data-tab');
        const panels = order ? ['so-list', 'so-add', 'so-edit'] : ['so-list', 'so-add'];
        const keys = order ? ['list', 'add', 'edit'] : ['list', 'add'];
        panels.forEach((id, i) => {
          const el = document.getElementById(id);
          if (el) el.classList.toggle('hidden', tab !== keys[i]);
        });
      });
    });
    if (order) {
      const el = document.getElementById('so-edit');
      if (el) el.classList.remove('hidden');
      document.getElementById('so-list').classList.add('hidden');
      container.querySelector('.tab[data-tab="list"]').classList.remove('active');
      const editTab = container.querySelector('.tab[data-tab="edit"]');
      if (editTab) editTab.classList.add('active');
    }
    const formAdd = document.getElementById('form-so-add');
    if (formAdd) {
      formAdd.addEventListener('submit', function (e) {
        e.preventDefault();
        const cust = formAdd.querySelector('#so-customer');
        const custNo = cust && cust.value;
        const customer = custNo && Database.getCustomerByNo(custNo);
        Database.addSalesOrder({
          sellToCustomerNo: custNo,
          customerName: customer ? customer.name : '',
          quantity: parseInt(formAdd.querySelector('#so-quantity').value, 10) || 0,
          shipmentDate: formAdd.querySelector('#so-shipdate').value,
          salespersonCode: formAdd.querySelector('#so-rep').value
        });
        toast('Sales order added.', 'success');
        navigateTo('sales-orders');
        handleRoute();
      });
    }
    const formEdit = document.getElementById('form-so-edit');
    if (formEdit) {
      formEdit.addEventListener('submit', function (e) {
        e.preventDefault();
        const id = formEdit.querySelector('input[name="id"]').value;
        const quantity = parseInt(formEdit.querySelector('#so-edit-quantity').value, 10);
        const shippedQuantity = parseInt(formEdit.querySelector('#so-edit-shipped').value, 10);
        const shipmentDate = formEdit.querySelector('#so-edit-shipdate').value;
        const status = formEdit.querySelector('#so-edit-status').value;
        Database.updateSalesOrder(id, { quantity, shippedQuantity, shipmentDate, status });
        toast('Order updated.', 'success');
        navigateTo('sales-orders');
        handleRoute();
      });
    }
    lucide.createIcons();
  }

  // --- Render: Payments ---
  function renderPayments(_, container) {
    const list = Database.getPayments();
    const totalAmount = list.reduce((s, p) => s + (p.paymentAmount || 0), 0);
    container.innerHTML = `
      <div class="stats-grid mb-4">
        <div class="stat-card"><div class="stat-icon blue"><i data-lucide="credit-card"></i></div><div class="stat-value">${list.length}</div><div class="stat-label">Payments</div></div>
        <div class="stat-card"><div class="stat-icon green"><i data-lucide="circle-dollar-sign"></i></div><div class="stat-value">${formatMoney(totalAmount)}</div><div class="stat-label">Total collected (SAR)</div></div>
      </div>
      <div class="card mb-4">
        <div class="card-header">
          <span class="card-title"><i data-lucide="credit-card"></i> Payments</span>
          <a href="#payments-add" class="btn btn-primary"><i data-lucide="plus" class="btn-icon"></i> Record payment</a>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Reference</th><th>Invoice</th><th>Customer</th><th>Amount (SAR)</th><th>Date</th><th>Type</th></tr></thead>
            <tbody>
              ${list.length ? list.map(p => `
                <tr>
                  <td>${escapeHtml(p.paymentReference)}</td>
                  <td>${escapeHtml(p.externalDocumentNo)}</td>
                  <td>${escapeHtml(p.customerName)}</td>
                  <td class="num">${formatMoney(p.paymentAmount)}</td>
                  <td>${escapeHtml(p.paymentDate)}</td>
                  <td>${escapeHtml(p.paymentType)}</td>
                </tr>
              `).join('') : '<tr><td colspan="6" class="empty-state">No payments. <a href="#payments-add" class="link">Record one</a>.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    `;
    lucide.createIcons();
  }

  function renderPaymentsAdd(_, container) {
    const invoices = Database.getInvoices().filter(i => (i.remainingAmount || 0) > 0);
    const customers = Database.getCustomers();
    container.innerHTML = `
      <div class="card">
        <div class="card-header"><span class="card-title"><i data-lucide="banknote"></i> Record payment</span></div>
        <div style="padding:20px;">
          <form id="form-payment-add" class="form-section">
            <div class="form-row">
              <div class="form-group">
                <label for="pay-invoice">Invoice *</label>
                <select id="pay-invoice" name="externalDocumentNo">
                  <option value="">Select invoice...</option>
                  ${invoices.map(i => `<option value="${escapeHtml(i.no)}" data-remaining="${i.remainingAmount}">${escapeHtml(i.no)} - ${escapeHtml(i.sellToCustomerName)} (Remaining: ${formatMoney(i.remainingAmount)})</option>`).join('')}
                </select>
                <span class="field-error" id="form-payment-add-externalDocumentNo-error"></span>
              </div>
              <div class="form-group">
                <label for="pay-amount">Amount (SAR) *</label>
                <input type="number" id="pay-amount" name="paymentAmount" required min="0.01" step="0.01" placeholder="0.00" />
                <span class="field-error" id="form-payment-add-paymentAmount-error"></span>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label for="pay-date">Payment date</label>
                <input type="date" id="pay-date" name="paymentDate" value="${new Date().toISOString().slice(0, 10)}" />
              </div>
              <div class="form-group">
                <label for="pay-type">Type</label>
                <select id="pay-type" name="paymentType">
                  <option value="Cash">Cash</option>
                  <option value="Credit Card">Credit Card</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                </select>
              </div>
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary"><i data-lucide="check" class="btn-icon"></i> Save payment</button>
              <a href="#payments" class="btn btn-secondary">Cancel</a>
            </div>
          </form>
        </div>
      </div>
    `;
    const payInvoice = document.getElementById('pay-invoice');
    const payAmount = document.getElementById('pay-amount');
    payInvoice && payInvoice.addEventListener('change', function () {
      const opt = this.options[this.selectedIndex];
      const rem = opt && opt.getAttribute('data-remaining');
      if (payAmount && rem) payAmount.setAttribute('max', rem);
    });
    document.getElementById('form-payment-add').addEventListener('submit', function (e) {
      e.preventDefault();
      clearFieldErrors(this);
      const invNo = this.elements.externalDocumentNo.value;
      const amount = parseFloat(this.elements.paymentAmount.value);
      const inv = Database.getInvoiceByNo(invNo);
      const maxAllowed = inv ? (inv.remainingAmount || 0) : Infinity;
      const res = validateForm(this, {
        externalDocumentNo: [validators.required],
        paymentAmount: [
          validators.required,
          validators.min(0.01),
          { validator: function (v) { return amount <= maxAllowed; }, message: 'Amount cannot exceed invoice remaining amount.' }
        ]
      });
      if (!res.valid) { toast(res.messages.paymentAmount || 'Please fix the errors below.', 'error'); return; }
      Database.addPayment({
        externalDocumentNo: invNo,
        paymentAmount: amount,
        paymentDate: this.elements.paymentDate.value,
        paymentType: this.elements.paymentType.value
      });
      toast('Payment recorded. Invoice remaining amount and customer balance updated.', 'success');
      navigateTo('payments');
      handleRoute();
    });
    lucide.createIcons();
  }

  // --- Render: Orders to load into van ---
  function renderOrdersToLoadIntoVan(_, container) {
    const list = Database.getOrdersToLoadIntoVan ? Database.getOrdersToLoadIntoVan() : [];
    const salespersons = Database.getSalespersons();
    const repName = (code) => (salespersons.find(s => s.code === code) || {}).name || code;
    const pending = list.filter(o => (o.vanLoadStatus || '') !== 'Partially loaded');
    const partial = list.filter(o => (o.vanLoadStatus || '') === 'Partially loaded');
    container.innerHTML = `
      <div class="stats-grid mb-4">
        <div class="stat-card"><div class="stat-icon blue"><i data-lucide="truck"></i></div><div class="stat-value">${list.length}</div><div class="stat-label">Orders to load</div></div>
        <div class="stat-card"><div class="stat-icon amber"><i data-lucide="clock"></i></div><div class="stat-value">${pending.length}</div><div class="stat-label">Pending load</div></div>
        <div class="stat-card"><div class="stat-icon purple"><i data-lucide="package-minus"></i></div><div class="stat-value">${partial.length}</div><div class="stat-label">Partially loaded</div></div>
      </div>
      <div class="card">
        <div class="card-header">
          <span class="card-title"><i data-lucide="truck"></i> Orders to be loaded into van</span>
        </div>
        <p class="mb-4 text-muted">Orders that are open or partially shipped and not yet fully loaded to van. Use <strong>Load to van</strong> to create a transfer from warehouse to van for the selected order.</p>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Order</th><th>Customer</th><th>Rep</th><th>Ship date</th><th>Qty</th><th>Outstanding</th><th>Van</th><th>Load status</th><th>Action</th></tr></thead>
            <tbody>
              ${list.length ? list.map(o => `
                <tr>
                  <td>${escapeHtml(o.documentNo)}</td>
                  <td>${escapeHtml(o.customerName)}</td>
                  <td>${escapeHtml(repName(o.salespersonCode))}</td>
                  <td>${escapeHtml(o.shipmentDate)}</td>
                  <td class="num">${o.quantity}</td>
                  <td class="num">${o.outstandingQuantity ?? (o.quantity - (o.shippedQuantity || 0))}</td>
                  <td>${escapeHtml(o.assignedVanCode || '—')}</td>
                  <td><span class="badge badge-${(o.vanLoadStatus || '') === 'Loaded' ? 'success' : (o.vanLoadStatus || '') === 'Partially loaded' ? 'warning' : 'neutral'}">${escapeHtml(o.vanLoadStatus || 'Pending load')}</span></td>
                  <td><a href="#transfers?addIn=1&orderNo=${encodeURIComponent(o.documentNo)}" class="btn btn-primary btn-sm"><i data-lucide="package-down" class="btn-icon"></i> Load to van</a></td>
                </tr>
              `).join('') : '<tr><td colspan="9" class="empty-state">No orders to load. All open/partial orders are either loaded or none are scheduled.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    `;
    lucide.createIcons();
  }

  // --- Render: Vans ---
  function renderVans(_, container) {
    const vans = Database.getVans ? Database.getVans() : [];
    const assignments = Database.getVanAssignments ? Database.getVanAssignments() : [];
    const salespersons = Database.getSalespersons ? Database.getSalespersons() : [];
    const activeAssignments = assignments.filter(a => a.status === 'Active');
    const activeCount = vans.filter(v => (v.status || '') === 'Active').length;
    const maintenanceCount = vans.filter(v => (v.status || '') === 'Maintenance').length;
    const repName = (code) => (salespersons.find(s => s.code === code) || {}).name || code || '—';

    container.innerHTML = `
      <div class="stats-grid mb-4">
        <div class="stat-card"><div class="stat-icon blue"><i data-lucide="truck"></i></div><div class="stat-value">${vans.length}</div><div class="stat-label">Total vans</div></div>
        <div class="stat-card"><div class="stat-icon green"><i data-lucide="check-circle-2"></i></div><div class="stat-value">${activeCount}</div><div class="stat-label">Active</div></div>
        <div class="stat-card"><div class="stat-icon amber"><i data-lucide="wrench"></i></div><div class="stat-value">${maintenanceCount}</div><div class="stat-label">In maintenance</div></div>
        <div class="stat-card"><div class="stat-icon purple"><i data-lucide="user-check"></i></div><div class="stat-value">${activeAssignments.length}</div><div class="stat-label">Assigned to reps</div></div>
      </div>
      <div class="tabs">
        <button type="button" class="tab active" data-tab="list">Vans list</button>
        <button type="button" class="tab" data-tab="add">Add van</button>
      </div>
      <div id="vans-list" class="card">
        <div class="card-header">
          <span class="card-title"><i data-lucide="truck"></i> Vans</span>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Name</th>
                <th>Driver (rep)</th>
                <th>Plate</th>
                <th>Model</th>
                <th>Year</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${vans.length ? vans.map(v => {
                const active = activeAssignments.find(a => a.vanCode === v.code);
                const status = v.status || 'Active';
                const badgeClass = status === 'Active' ? 'badge-success' : status === 'Maintenance' ? 'badge-warning' : 'badge-neutral';
                return `
                  <tr>
                    <td>${escapeHtml(v.code || '')}</td>
                    <td>${escapeHtml(v.name || '')}</td>
                    <td>${active ? escapeHtml(repName(active.salespersonCode)) + ' (' + escapeHtml(active.salespersonCode) + ')' : '—'}</td>
                    <td>${escapeHtml(v.licensePlate || '—')}</td>
                    <td>${escapeHtml(v.model || '—')}</td>
                    <td>${escapeHtml(v.year || '—')}</td>
                    <td><span class="badge ${badgeClass}">${escapeHtml(status)}</span></td>
                  </tr>
                `;
              }).join('') : '<tr><td colspan="7" class="empty-state">No vans defined.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
      <div id="vans-add" class="card hidden">
        <div class="card-header"><span class="card-title"><i data-lucide="plus"></i> Add van</span></div>
        <form id="form-van" style="padding:20px;" novalidate>
          <div class="form-grid-2">
            <div class="form-group">
              <label for="van-code">Van code *</label>
              <input type="text" id="van-code" name="code" required placeholder="e.g. VAN4" />
              <span class="field-error"></span>
            </div>
            <div class="form-group">
              <label for="van-name">Van name *</label>
              <input type="text" id="van-name" name="name" required placeholder="e.g. Van Stock 4" />
              <span class="field-error"></span>
            </div>
            <div class="form-group">
              <label for="van-plate">License plate</label>
              <input type="text" id="van-plate" name="licensePlate" placeholder="e.g. ABC-1234" />
              <span class="field-error"></span>
            </div>
            <div class="form-group">
              <label for="van-model">Model</label>
              <input type="text" id="van-model" name="model" placeholder="e.g. Ford Transit" />
              <span class="field-error"></span>
            </div>
            <div class="form-group">
              <label for="van-year">Year</label>
              <input type="text" id="van-year" name="year" placeholder="e.g. 2024" />
              <span class="field-error"></span>
            </div>
            <div class="form-group">
              <label for="van-status">Status</label>
              <select id="van-status" name="status">
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
                <option value="Maintenance">Maintenance</option>
              </select>
              <span class="field-error"></span>
            </div>
            <div class="form-group" style="grid-column: 1 / -1;">
              <label for="van-notes">Notes</label>
              <textarea id="van-notes" name="notes" rows="3" placeholder="Optional notes"></textarea>
              <span class="field-error"></span>
            </div>
          </div>
          <div class="form-actions mt-4">
            <button type="submit" class="btn btn-primary"><i data-lucide="save" class="btn-icon"></i> Save van</button>
          </div>
        </form>
      </div>
    `;

    const tabs = container.querySelectorAll('.tabs .tab');
    tabs.forEach(tab => {
      tab.addEventListener('click', function () {
        tabs.forEach(t => t.classList.remove('active'));
        this.classList.add('active');
        const which = this.getAttribute('data-tab');
        container.querySelector('#vans-list').classList.toggle('hidden', which !== 'list');
        container.querySelector('#vans-add').classList.toggle('hidden', which !== 'add');
      });
    });

    const form = container.querySelector('#form-van');
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        clearFieldErrors(form);
        const rules = {
          code: [validators.required],
          name: [validators.required]
        };
        const result = validateForm(form, rules);
        if (!result.valid) return;
        const existingVan = Database.getVanByCode ? Database.getVanByCode(form.elements.code.value) : null;
        if (existingVan) {
          toast('Van code already exists. Please use a different code.', 'error');
          return;
        }
        const data = {
          code: form.elements.code.value.trim(),
          name: form.elements.name.value.trim(),
          licensePlate: form.elements.licensePlate.value.trim(),
          model: form.elements.model.value.trim(),
          year: form.elements.year.value.trim(),
          status: form.elements.status.value,
          notes: form.elements.notes.value.trim()
        };
        if (Database.addVan) Database.addVan(data);
        toast('Van created successfully.', 'success');
        navigateTo('vans');
      });
    }

    lucide.createIcons();
  }

  // --- Render: Van assignments ---
  function renderVanAssignments(_, container) {
    const vans = Database.getVans ? Database.getVans() : [];
    const assignments = Database.getVanAssignments ? Database.getVanAssignments() : [];
    const salespersons = Database.getSalespersons ? Database.getSalespersons() : [];
    const active = assignments.filter(a => a.status === 'Active');
    const completed = assignments.filter(a => a.status !== 'Active');
    const repName = (code) => (salespersons.find(s => s.code === code) || {}).name || code || '—';

    container.innerHTML = `
      <div class="stats-grid mb-4">
        <div class="stat-card"><div class="stat-icon blue"><i data-lucide="user-check"></i></div><div class="stat-value">${active.length}</div><div class="stat-label">Active assignments</div></div>
        <div class="stat-card"><div class="stat-icon amber"><i data-lucide="history"></i></div><div class="stat-value">${completed.length}</div><div class="stat-label">Completed assignments</div></div>
        <div class="stat-card"><div class="stat-icon green"><i data-lucide="truck"></i></div><div class="stat-value">${vans.length}</div><div class="stat-label">Vans</div></div>
      </div>
      <div class="tabs">
        <button type="button" class="tab active" data-tab="list">Assignments</button>
        <button type="button" class="tab" data-tab="add">Assign van</button>
      </div>
      <div id="va-list" class="card">
        <div class="card-header"><span class="card-title"><i data-lucide="user-check"></i> Van assignments</span></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Van</th>
                <th>Driver (rep)</th>
                <th>Assigned</th>
                <th>Unassigned</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${assignments.length ? assignments.map(a => {
                const van = vans.find(v => v.code === a.vanCode);
                const status = a.status || 'Active';
                const badgeClass = status === 'Active' ? 'badge-success' : 'badge-neutral';
                return `
                  <tr>
                    <td>${escapeHtml(a.vanCode || '')} ${van ? '– ' + escapeHtml(van.name || '') : ''}</td>
                    <td>${escapeHtml(repName(a.salespersonCode))} (${escapeHtml(a.salespersonCode || '')})</td>
                    <td>${escapeHtml(a.assignedDate || '')}</td>
                    <td>${escapeHtml(a.unassignedDate || '—')}</td>
                    <td><span class="badge ${badgeClass}">${escapeHtml(status)}</span></td>
                  </tr>
                `;
              }).join('') : '<tr><td colspan="5" class="empty-state">No assignments yet.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
      <div id="va-add" class="card hidden">
        <div class="card-header"><span class="card-title"><i data-lucide="plus"></i> Assign van to driver</span></div>
        <form id="form-van-assignment" style="padding:20px;" novalidate>
          <div class="form-grid-2">
            <div class="form-group">
              <label for="va-van">Van *</label>
              <select id="va-van" name="vanCode" required>
                <option value="">Select van</option>
                ${vans.map(v => `<option value="${escapeHtml(v.code)}">${escapeHtml(v.code)} – ${escapeHtml(v.name)}</option>`).join('')}
              </select>
              <span class="field-error"></span>
            </div>
            <div class="form-group">
              <label for="va-rep">Driver / Sales rep *</label>
              <select id="va-rep" name="salespersonCode" required>
                <option value="">Select rep</option>
                ${salespersons.map(sp => `<option value="${escapeHtml(sp.code)}">${escapeHtml(sp.name)} (${escapeHtml(sp.code)})</option>`).join('')}
              </select>
              <span class="field-error"></span>
            </div>
            <div class="form-group">
              <label for="va-date">Assigned date</label>
              <input type="date" id="va-date" name="assignedDate" />
              <span class="field-error"></span>
            </div>
            <div class="form-group">
              <label for="va-notes">Notes</label>
              <input type="text" id="va-notes" name="notes" placeholder="Optional note" />
              <span class="field-error"></span>
            </div>
          </div>
          <div class="form-actions mt-4">
            <button type="submit" class="btn btn-primary"><i data-lucide="save" class="btn-icon"></i> Save assignment (mock)</button>
          </div>
        </form>
        <p class="mb-4 text-muted" style="padding:0 20px 20px;">This is a mock workflow. Submitting the form will create an in-memory assignment record.</p>
      </div>
    `;

    const tabs = container.querySelectorAll('.tabs .tab');
    tabs.forEach(tab => {
      tab.addEventListener('click', function () {
        tabs.forEach(t => t.classList.remove('active'));
        this.classList.add('active');
        const which = this.getAttribute('data-tab');
        container.querySelector('#va-list').classList.toggle('hidden', which !== 'list');
        container.querySelector('#va-add').classList.toggle('hidden', which !== 'add');
      });
    });

    const form = container.querySelector('#form-van-assignment');
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        clearFieldErrors(form);
        const rules = {
          vanCode: [validators.required],
          salespersonCode: [validators.required]
        };
        const result = validateForm(form, rules);
        if (!result.valid) return;
        const data = {
          vanCode: form.elements.vanCode.value,
          salespersonCode: form.elements.salespersonCode.value,
          assignedDate: form.elements.assignedDate.value || new Date().toISOString().slice(0, 10),
          notes: form.elements.notes.value
        };
        if (Database.unassignVan) Database.unassignVan(data.vanCode);
        if (Database.addVanAssignment) Database.addVanAssignment(data);
        toast('Assignment saved (mock in-memory).', 'success');
        navigateTo('van-assignments');
      });
    }

    lucide.createIcons();
  }

  // --- Render: Commissions ---
  function renderCommissions(params, container) {
    const salespersons = Database.getSalespersons ? Database.getSalespersons() : [];
    const invoices = Database.getInvoices ? Database.getInvoices() : [];
    const periodParam = params.get('period') || new Date().toISOString().slice(0, 7);
    const salespersonCodeParam = params.get('rep') || '';
    const approveId = params.get('approve') || '';
    const payId = params.get('pay') || '';
    const calculateAction = params.get('calculate') === '1';

    if (approveId && Database.approveCommission) {
      const user = getCurrentUser();
      Database.approveCommission(approveId, (user && user.username) || 'admin');
      toast('Commission approved.', 'success');
      navigateTo('commissions', { period: periodParam, rep: salespersonCodeParam });
      return;
    }
    if (payId && Database.markCommissionPaid) {
      Database.markCommissionPaid(payId, 'PAY-COMM-' + String(payId).padStart(3, '0'));
      toast('Commission marked as paid.', 'success');
      navigateTo('commissions', { period: periodParam, rep: salespersonCodeParam });
      return;
    }
    if (calculateAction && Database.calculateCommission && Database.addCommission) {
      const commissionRate = 5.0;
      let created = 0;
      salespersons.forEach(sp => {
        const calc = Database.calculateCommission(sp.code, periodParam);
        if (calc && calc.salesAmount > 0) {
          const existing = Database.getCommissions ? Database.getCommissions({ salespersonCode: sp.code, period: periodParam }) : [];
          if (existing.length === 0) {
            Database.addCommission({
              salespersonCode: sp.code,
              period: periodParam,
              salesAmount: calc.salesAmount,
              commissionRate: commissionRate,
              commissionAmount: calc.commissionAmount,
              status: 'Pending'
            });
            created++;
          }
        }
      });
      toast(`${created} commission record(s) created for period ${periodParam}.`, 'success');
      navigateTo('commissions', { period: periodParam, rep: salespersonCodeParam });
      return;
    }

    const filters = {};
    if (periodParam) filters.period = periodParam;
    if (salespersonCodeParam) filters.salespersonCode = salespersonCodeParam;
    const commissions = Database.getCommissions ? Database.getCommissions(filters) : [];

    const totals = commissions.reduce((acc, c) => {
      acc.sales += c.salesAmount || 0;
      acc.comm += c.commissionAmount || 0;
      return acc;
    }, { sales: 0, comm: 0 });

    container.innerHTML = `
      <div class="stats-grid mb-4">
        <div class="stat-card"><div class="stat-icon blue"><i data-lucide="users"></i></div><div class="stat-value">${salespersons.length}</div><div class="stat-label">Reps</div></div>
        <div class="stat-card"><div class="stat-icon green"><i data-lucide="dollar-sign"></i></div><div class="stat-value">${formatMoney(totals.sales)}</div><div class="stat-label">Sales in period (SAR)</div></div>
        <div class="stat-card"><div class="stat-icon purple"><i data-lucide="wallet"></i></div><div class="stat-value">${formatMoney(totals.comm)}</div><div class="stat-label">Commissions in period (SAR)</div></div>
      </div>
      <div class="card mb-4">
        <div class="card-header"><span class="card-title"><i data-lucide="filter"></i> Filters &amp; Calculate</span></div>
        <form id="form-commission-filter" style="padding:20px 20px 4px;" novalidate>
          <div class="form-grid-3">
            <div class="form-group">
              <label for="comm-period">Period (YYYY-MM)</label>
              <input type="month" id="comm-period" name="period" value="${escapeHtml(periodParam)}" />
            </div>
            <div class="form-group">
              <label for="comm-rep">Rep</label>
              <select id="comm-rep" name="rep">
                <option value="">All reps</option>
                ${salespersons.map(sp => `<option value="${escapeHtml(sp.code)}" ${sp.code === salespersonCodeParam ? 'selected' : ''}>${escapeHtml(sp.name)} (${escapeHtml(sp.code)})</option>`).join('')}
              </select>
            </div>
            <div class="form-group" style="display:flex;align-items:flex-end;">
              <button type="button" id="btn-calculate-commissions" class="btn btn-success"><i data-lucide="calculator" class="btn-icon"></i> Calculate commissions</button>
            </div>
          </div>
          <div class="form-actions mt-3">
            <button type="submit" class="btn btn-primary"><i data-lucide="filter" class="btn-icon"></i> Apply filters</button>
          </div>
        </form>
        <div style="padding:0 20px 20px;">
          <p class="mb-0 text-muted"><strong>Calculate commissions:</strong> Calculates commissions from invoices for each rep for the selected period (default rate: 5%). Only creates new records if none exist for that rep/period.</p>
        </div>
      </div>
      <div class="card">
        <div class="card-header"><span class="card-title"><i data-lucide="dollar-sign"></i> Commissions</span></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Rep</th>
                <th>Period</th>
                <th>Sales (SAR)</th>
                <th>Rate %</th>
                <th>Commission (SAR)</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${commissions.length ? commissions.map(c => {
                const rep = salespersons.find(s => s.code === c.salespersonCode);
                const status = c.status || 'Pending';
                const badgeClass = status === 'Paid' ? 'badge-success' : status === 'Approved' ? 'badge-neutral' : 'badge-warning';
                const actions = [
                  status === 'Pending' ? `<a href="#commissions?approve=${encodeURIComponent(c.id)}&period=${encodeURIComponent(periodParam)}&rep=${encodeURIComponent(salespersonCodeParam)}" class="btn btn-secondary btn-sm">Approve</a>` : '',
                  status === 'Approved' ? `<a href="#commissions?pay=${encodeURIComponent(c.id)}&period=${encodeURIComponent(periodParam)}&rep=${encodeURIComponent(salespersonCodeParam)}" class="btn btn-primary btn-sm">Mark paid</a>` : ''
                ].filter(Boolean).join(' ');
                return `
                  <tr>
                    <td>${escapeHtml(rep ? rep.name : c.salespersonCode)} (${escapeHtml(c.salespersonCode || '')})</td>
                    <td>${escapeHtml(c.period || '')}</td>
                    <td class="num">${formatMoney(c.salesAmount || 0)}</td>
                    <td class="num">${(c.commissionRate || 0).toFixed(2)}</td>
                    <td class="num">${formatMoney(c.commissionAmount || 0)}</td>
                    <td><span class="badge ${badgeClass}">${escapeHtml(status)}</span></td>
                    <td>${actions || '—'}</td>
                  </tr>
                `;
              }).join('') : '<tr><td colspan="7" class="empty-state">No commissions for this period. Use "Calculate commissions" to create from invoice data.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    `;

    const filterForm = container.querySelector('#form-commission-filter');
    if (filterForm) {
      filterForm.addEventListener('submit', function (e) {
        e.preventDefault();
        const period = filterForm.elements.period.value || '';
        const rep = filterForm.elements.rep.value || '';
        const paramsNext = {};
        if (period) paramsNext.period = period;
        if (rep) paramsNext.rep = rep;
        navigateTo('commissions', paramsNext);
      });
    }

    // Calculate commissions button handler
    const calcBtn = container.querySelector('#btn-calculate-commissions');
    if (calcBtn) {
      calcBtn.addEventListener('click', function (e) {
        e.preventDefault();
        const periodInput = document.getElementById('comm-period');
        const repInput = document.getElementById('comm-rep');
        const period = periodInput ? periodInput.value || new Date().toISOString().slice(0, 7) : new Date().toISOString().slice(0, 7);
        const rep = repInput ? repInput.value || '' : '';
        
        if (!Database.calculateCommission || !Database.addCommission || !Database.getCommissions) {
          toast('Commission calculation functions not available.', 'error');
          return;
        }
        
        const commissionRate = 5.0;
        let created = 0;
        let skipped = 0;
        const salespersonsToProcess = rep ? salespersons.filter(sp => sp.code === rep) : salespersons;
        
        if (salespersonsToProcess.length === 0) {
          toast('No salespersons found to process.', 'error');
          return;
        }
        
        salespersonsToProcess.forEach(sp => {
          const calc = Database.calculateCommission(sp.code, period);
          if (calc && calc.salesAmount > 0) {
            const existing = Database.getCommissions({ salespersonCode: sp.code, period: period });
            if (existing.length === 0) {
              Database.addCommission({
                salespersonCode: sp.code,
                period: period,
                salesAmount: calc.salesAmount,
                commissionRate: commissionRate,
                commissionAmount: calc.commissionAmount,
                status: 'Pending'
              });
              created++;
            } else {
              skipped++;
            }
          }
        });
        
        if (created > 0) {
          toast(`${created} commission record(s) created for period ${period}.`, 'success');
        } else if (skipped > 0) {
          toast(`All reps already have commission records for period ${period}.`, 'info');
        } else {
          toast(`No sales found for period ${period} to calculate commissions.`, 'info');
        }
        
        // Refresh the page to show updated commissions
        const paramsNext = {};
        if (period) paramsNext.period = period;
        if (rep) paramsNext.rep = rep;
        navigateTo('commissions', paramsNext);
        handleRoute();
      });
    } else {
      console.warn('Calculate commissions button not found');
    }

    lucide.createIcons();
  }

  // --- Render: Transfers ---
  function renderTransfers(params, container) {
    const inList = Database.getTransfersIn();
    const outList = Database.getTransfersOut();
    const locations = Database.getLocations();
    const products = Database.getProducts ? Database.getProducts() : [];
    const editInId = params.get('editIn') || '';
    const editOutId = params.get('editOut') || '';
    const addInFromOrder = params.get('addIn') === '1';
    const orderNoParam = params.get('orderNo') || '';
    const transferIn = editInId && Database.getTransferInById ? Database.getTransferInById(editInId) : null;
    const transferOut = editOutId && Database.getTransferOutById ? Database.getTransferOutById(editOutId) : null;
    container.innerHTML = `
      <div class="stats-grid mb-4">
        <div class="stat-card"><div class="stat-icon blue"><i data-lucide="package-down"></i></div><div class="stat-value">${inList.length}</div><div class="stat-label">Transfer In</div></div>
        <div class="stat-card"><div class="stat-icon green"><i data-lucide="package-up"></i></div><div class="stat-value">${outList.length}</div><div class="stat-label">Transfer Out</div></div>
      </div>
      <div class="tabs">
        <button type="button" class="tab active" data-tab="in">Transfer In</button>
        <button type="button" class="tab" data-tab="out">Transfer Out</button>
        <button type="button" class="tab" data-tab="addin">Add Transfer In</button>
        <button type="button" class="tab" data-tab="addout">Add Transfer Out</button>
      </div>
      <div id="transfer-in-panel" class="card">
        <div class="card-header"><span class="card-title"><i data-lucide="package-down"></i> Transfer In</span></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Document</th><th>From → To</th><th>Item</th><th>Qty</th><th>Received</th><th>Status</th><th></th></tr></thead>
            <tbody>
              ${inList.length ? inList.map(t => `<tr><td>${escapeHtml(t.documentNo)}</td><td>${escapeHtml(t.transferFromCode)} → ${escapeHtml(t.transferToCode)}</td><td>${escapeHtml(t.itemNo)}</td><td class="num">${t.quantity}</td><td class="num">${t.receivedQty}</td><td><span class="badge badge-${t.status === 'Received' ? 'success' : 'warning'}">${escapeHtml(t.status)}</span></td><td>${t.status !== 'Received' ? `<a href="#transfers?editIn=${encodeURIComponent(t.id)}" class="btn btn-secondary btn-sm">Edit</a>` : '-'}</td></tr>`).join('') : '<tr><td colspan="7" class="empty-state">No transfer in orders.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
      <div id="transfer-out-panel" class="card hidden">
        <div class="card-header"><span class="card-title"><i data-lucide="package-up"></i> Transfer Out</span></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Document</th><th>From → To</th><th>Item</th><th>Qty</th><th>Shipped</th><th>Status</th><th></th></tr></thead>
            <tbody>
              ${outList.length ? outList.map(t => `<tr><td>${escapeHtml(t.documentNo)}</td><td>${escapeHtml(t.transferFromCode)} → ${escapeHtml(t.transferToCode)}</td><td>${escapeHtml(t.itemNo)}</td><td class="num">${t.quantity}</td><td class="num">${t.shippedQty}</td><td><span class="badge badge-success">${escapeHtml(t.status)}</span></td><td>${t.status !== 'Shipped' ? `<a href="#transfers?editOut=${encodeURIComponent(t.id)}" class="btn btn-secondary btn-sm">Edit</a>` : '-'}</td></tr>`).join('') : '<tr><td colspan="7" class="empty-state">No transfer out orders.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
      <div id="transfer-addin-panel" class="card hidden">
        <div class="card-header"><span class="card-title"><i data-lucide="plus"></i> Add Transfer In (load to van)</span></div>
        <div style="padding:20px;">
          <form id="form-transfer-in" class="form-section">
            <div class="form-row">
              <div class="form-group">
                <label for="ti-order">Order no (for van load)</label>
                <input type="text" id="ti-order" name="orderNo" placeholder="e.g. SO-1003" value="${escapeHtml(orderNoParam)}" />
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label for="ti-from">From location *</label>
                <select id="ti-from" name="transferFromCode" required>${locations.map(l => `<option value="${escapeHtml(l.code)}">${escapeHtml(l.name)}</option>`).join('')}</select>
              </div>
              <div class="form-group">
                <label for="ti-to">To location *</label>
                <select id="ti-to" name="transferToCode" required>${locations.map(l => `<option value="${escapeHtml(l.code)}" ${l.code === 'VAN1' && addInFromOrder ? 'selected' : ''}>${escapeHtml(l.name)}</option>`).join('')}</select>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label for="ti-item">Item *</label>
                <select id="ti-item" name="itemNo" required>${products.length ? products.map(p => `<option value="${escapeHtml(p.itemNo)}">${escapeHtml(p.itemNo)} - ${escapeHtml(p.description)}</option>`).join('') : '<option value="ITEM-A">ITEM-A</option>'}</select>
              </div>
              <div class="form-group">
                <label for="ti-qty">Quantity *</label>
                <input type="number" id="ti-qty" name="quantity" required min="1" value="1" />
              </div>
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary"><i data-lucide="check" class="btn-icon"></i> Create transfer in</button>
              <a href="#transfers" class="btn btn-secondary">Cancel</a>
            </div>
          </form>
        </div>
      </div>
      <div id="transfer-addout-panel" class="card hidden">
        <div class="card-header"><span class="card-title"><i data-lucide="plus"></i> Add Transfer Out</span></div>
        <div style="padding:20px;">
          <form id="form-transfer-out" class="form-section">
            <div class="form-row">
              <div class="form-group">
                <label for="to-from">From location *</label>
                <select id="to-from" name="transferFromCode" required>${locations.map(l => `<option value="${escapeHtml(l.code)}">${escapeHtml(l.name)}</option>`).join('')}</select>
              </div>
              <div class="form-group">
                <label for="to-to">To location *</label>
                <select id="to-to" name="transferToCode" required>${locations.map(l => `<option value="${escapeHtml(l.code)}">${escapeHtml(l.name)}</option>`).join('')}</select>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label for="to-item">Item *</label>
                <select id="to-item" name="itemNo" required>${products.length ? products.map(p => `<option value="${escapeHtml(p.itemNo)}">${escapeHtml(p.itemNo)} - ${escapeHtml(p.description)}</option>`).join('') : '<option value="ITEM-A">ITEM-A</option>'}</select>
              </div>
              <div class="form-group">
                <label for="to-qty">Quantity *</label>
                <input type="number" id="to-qty" name="quantity" required min="1" value="1" />
              </div>
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary"><i data-lucide="check" class="btn-icon"></i> Create transfer out</button>
              <a href="#transfers" class="btn btn-secondary">Cancel</a>
            </div>
          </form>
        </div>
      </div>
      ${transferIn ? `
      <div id="transfer-editin-panel" class="card">
        <div class="card-header"><span class="card-title"><i data-lucide="edit"></i> Edit Transfer In ${escapeHtml(transferIn.documentNo)}</span></div>
        <div style="padding:20px;">
          <form id="form-transfer-edit-in" class="form-section">
            <input type="hidden" name="id" value="${escapeHtml(transferIn.id)}" />
            <div class="form-group">
              <label for="tie-received">Received quantity *</label>
              <input type="number" id="tie-received" name="receivedQty" min="0" value="${transferIn.receivedQty || 0}" />
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary"><i data-lucide="check" class="btn-icon"></i> Update</button>
              <a href="#transfers" class="btn btn-secondary">Cancel</a>
            </div>
          </form>
        </div>
      </div>
      ` : ''}
      ${transferOut ? `
      <div id="transfer-editout-panel" class="card">
        <div class="card-header"><span class="card-title"><i data-lucide="edit"></i> Edit Transfer Out ${escapeHtml(transferOut.documentNo)}</span></div>
        <div style="padding:20px;">
          <form id="form-transfer-edit-out" class="form-section">
            <input type="hidden" name="id" value="${escapeHtml(transferOut.id)}" />
            <div class="form-group">
              <label for="toe-shipped">Shipped quantity *</label>
              <input type="number" id="toe-shipped" name="shippedQty" min="0" value="${transferOut.shippedQty || 0}" />
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary"><i data-lucide="check" class="btn-icon"></i> Update</button>
              <a href="#transfers" class="btn btn-secondary">Cancel</a>
            </div>
          </form>
        </div>
      </div>
      ` : ''}
    `;
    container.querySelectorAll('.tab').forEach(btn => {
      btn.addEventListener('click', function () {
        container.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
        this.classList.add('active');
        const tab = this.getAttribute('data-tab');
        ['transfer-in-panel', 'transfer-out-panel', 'transfer-addin-panel', 'transfer-addout-panel'].forEach((id, i) => {
          const el = document.getElementById(id);
          if (el) el.classList.toggle('hidden', tab !== ['in', 'out', 'addin', 'addout'][i]);
        });
        ['transfer-editin-panel', 'transfer-editout-panel'].forEach(id => {
          const el = document.getElementById(id);
          if (el) el.classList.add('hidden');
        });
      });
    });
    if (transferIn) {
      document.getElementById('transfer-in-panel').classList.add('hidden');
      const el = document.getElementById('transfer-editin-panel');
      if (el) el.classList.remove('hidden');
    }
    if (transferOut) {
      document.getElementById('transfer-out-panel').classList.add('hidden');
      const el = document.getElementById('transfer-editout-panel');
      if (el) el.classList.remove('hidden');
    }
    if (addInFromOrder) {
      container.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
      const addInTab = container.querySelector('.tab[data-tab="addin"]');
      if (addInTab) addInTab.classList.add('active');
      ['transfer-in-panel', 'transfer-out-panel', 'transfer-addin-panel', 'transfer-addout-panel'].forEach((id, i) => {
        const el = document.getElementById(id);
        if (el) el.classList.toggle('hidden', ['in', 'out', 'addin', 'addout'][i] !== 'addin');
      });
    }
    const formIn = document.getElementById('form-transfer-in');
    if (formIn) formIn.addEventListener('submit', function (e) {
      e.preventDefault();
      const orderNoEl = formIn.querySelector('#ti-order');
      const orderNo = orderNoEl && orderNoEl.value ? orderNoEl.value.trim() : undefined;
      Database.addTransferIn({
        transferFromCode: formIn.querySelector('#ti-from').value,
        transferToCode: formIn.querySelector('#ti-to').value,
        itemNo: formIn.querySelector('#ti-item').value,
        quantity: parseInt(formIn.querySelector('#ti-qty').value, 10) || 1,
        orderNo: orderNo || undefined
      });
      toast('Transfer In created.' + (orderNo ? ' Linked to order ' + orderNo + '.' : ''), 'success');
      navigateTo('transfers');
      handleRoute();
    });
    const formOut = document.getElementById('form-transfer-out');
    if (formOut) formOut.addEventListener('submit', function (e) {
      e.preventDefault();
      Database.addTransferOut({
        transferFromCode: formOut.querySelector('#to-from').value,
        transferToCode: formOut.querySelector('#to-to').value,
        itemNo: formOut.querySelector('#to-item').value,
        quantity: parseInt(formOut.querySelector('#to-qty').value, 10) || 1
      });
      toast('Transfer Out created.', 'success');
      navigateTo('transfers');
      handleRoute();
    });
    const formEditIn = document.getElementById('form-transfer-edit-in');
    if (formEditIn) formEditIn.addEventListener('submit', function (e) {
      e.preventDefault();
      const id = formEditIn.querySelector('input[name="id"]').value;
      const receivedQty = parseInt(formEditIn.querySelector('#tie-received').value, 10) || 0;
      Database.updateTransferIn(id, { receivedQty });
      toast('Transfer In updated.', 'success');
      navigateTo('transfers');
      handleRoute();
    });
    const formEditOut = document.getElementById('form-transfer-edit-out');
    if (formEditOut) formEditOut.addEventListener('submit', function (e) {
      e.preventDefault();
      const id = formEditOut.querySelector('input[name="id"]').value;
      const shippedQty = parseInt(formEditOut.querySelector('#toe-shipped').value, 10) || 0;
      Database.updateTransferOut(id, { shippedQty });
      toast('Transfer Out updated.', 'success');
      navigateTo('transfers');
      handleRoute();
    });
    lucide.createIcons();
  }

  // --- Render: Exceptions ---
  function renderExceptions(_, container) {
    const cash = Database.getExceptionsCash();
    const inv = Database.getExceptionsInventory();
    const cashOpen = cash.filter(e => e.status !== 'Resolved');
    const invOpen = inv.filter(e => e.status !== 'Resolved');
    container.innerHTML = `
      <div class="stats-grid mb-4">
        <div class="stat-card"><div class="stat-icon blue"><i data-lucide="banknote"></i></div><div class="stat-value">${cash.length}</div><div class="stat-label">Cash exceptions</div></div>
        <div class="stat-card"><div class="stat-icon amber"><i data-lucide="package"></i></div><div class="stat-value">${inv.length}</div><div class="stat-label">Inventory exceptions</div></div>
        <div class="stat-card"><div class="stat-icon purple"><i data-lucide="alert-circle"></i></div><div class="stat-value">${cashOpen.length + invOpen.length}</div><div class="stat-label">Open (to resolve)</div></div>
      </div>
      <div class="tabs">
        <button type="button" class="tab active" data-tab="cash">Cash exceptions</button>
        <button type="button" class="tab" data-tab="inv">Inventory exceptions</button>
      </div>
      <div id="exc-cash-panel" class="card">
        <div class="card-header"><span class="card-title"><i data-lucide="banknote"></i> Cash exceptions</span></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Date</th><th>Rep</th><th>Expected</th><th>Actual</th><th>Reason</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              ${cash.length ? cash.map(e => `<tr><td>${escapeHtml(e.date)}</td><td>${escapeHtml(e.salespersonCode)}</td><td class="num">${e.expected}</td><td class="num">${e.actual}</td><td>${escapeHtml(e.reason)}</td><td><span class="badge badge-${e.status === 'Resolved' ? 'success' : 'warning'}">${escapeHtml(e.status)}</span></td><td>${e.status !== 'Resolved' ? `<button type="button" class="btn btn-success btn-sm exc-cash-resolve" data-id="${e.id}">Resolve</button>` : '-'}</td></tr>`).join('') : '<tr><td colspan="7" class="empty-state">No cash exceptions.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
      <div id="exc-inv-panel" class="card hidden">
        <div class="card-header"><span class="card-title"><i data-lucide="package"></i> Inventory exceptions</span></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Date</th><th>Item</th><th>Location</th><th>Expected</th><th>Actual</th><th>Reason</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              ${inv.length ? inv.map(e => `<tr><td>${escapeHtml(e.date)}</td><td>${escapeHtml(e.itemNo)}</td><td>${escapeHtml(e.locationCode)}</td><td class="num">${e.expected}</td><td class="num">${e.actual}</td><td>${escapeHtml(e.reason)}</td><td><span class="badge badge-${e.status === 'Open' ? 'warning' : e.status === 'Resolved' ? 'success' : 'neutral'}">${escapeHtml(e.status)}</span></td><td>${e.status !== 'Resolved' ? `<button type="button" class="btn btn-success btn-sm exc-inv-resolve" data-id="${e.id}">Resolve</button>` : '-'}</td></tr>`).join('') : '<tr><td colspan="8" class="empty-state">No inventory exceptions.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    `;
    container.querySelectorAll('.tab').forEach(btn => {
      btn.addEventListener('click', function () {
        container.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
        this.classList.add('active');
        const tab = this.getAttribute('data-tab');
        document.getElementById('exc-cash-panel').classList.toggle('hidden', tab !== 'cash');
        document.getElementById('exc-inv-panel').classList.toggle('hidden', tab !== 'inv');
      });
    });
    container.querySelectorAll('.exc-cash-resolve').forEach(btn => {
      btn.addEventListener('click', function () {
        Database.updateExceptionCash(this.getAttribute('data-id'), { status: 'Resolved' });
        toast('Cash exception resolved.', 'success');
        handleRoute();
      });
    });
    container.querySelectorAll('.exc-inv-resolve').forEach(btn => {
      btn.addEventListener('click', function () {
        Database.updateExceptionInventory(this.getAttribute('data-id'), { status: 'Resolved' });
        toast('Inventory exception resolved.', 'success');
        handleRoute();
      });
    });
    lucide.createIcons();
  }

  // --- Render: EOD Reports ---
  function renderEodReports(_, container) {
    const list = Database.getEodReports();
    const byDate = {};
    list.forEach(r => {
      if (!byDate[r.date]) byDate[r.date] = [];
      byDate[r.date].push(r);
    });
    const dates = Object.keys(byDate).sort().reverse();
    const totalSales = list.reduce((s, r) => s + (r.totalSales || 0), 0);
    const totalCash = list.reduce((s, r) => s + (r.cashCollected || 0), 0);
    container.innerHTML = `
      <div class="stats-grid mb-4">
        <div class="stat-card"><div class="stat-icon blue"><i data-lucide="bar-chart-2"></i></div><div class="stat-value">${list.length}</div><div class="stat-label">Report entries</div></div>
        <div class="stat-card"><div class="stat-icon green"><i data-lucide="circle-dollar-sign"></i></div><div class="stat-value">${formatMoney(totalSales)}</div><div class="stat-label">Total sales (SAR)</div></div>
        <div class="stat-card"><div class="stat-icon amber"><i data-lucide="wallet"></i></div><div class="stat-value">${formatMoney(totalCash)}</div><div class="stat-label">Cash collected (SAR)</div></div>
      </div>
      <div class="card">
        <div class="card-header"><span class="card-title"><i data-lucide="bar-chart-2"></i> End of day reports</span></div>
        <div style="padding:20px;">
          ${dates.length ? dates.map(d => `
            <div class="mb-4">
              <h3 style="font-size:1rem;margin-bottom:12px;">${escapeHtml(d)}</h3>
              <div class="table-wrap">
                <table class="data-table">
                  <thead><tr><th>Salesperson</th><th>Total sales (SAR)</th><th>Invoices</th><th>Cash collected</th><th>Credit sales</th></tr></thead>
                  <tbody>
                    ${byDate[d].map(r => `<tr><td>${escapeHtml(r.salespersonName)} (${escapeHtml(r.salespersonCode)})</td><td class="num">${formatMoney(r.totalSales)}</td><td class="num">${r.totalInvoices}</td><td class="num">${formatMoney(r.cashCollected)}</td><td class="num">${formatMoney(r.creditSales)}</td></tr>`).join('')}
                  </tbody>
                </table>
              </div>
            </div>
          `).join('') : '<div class="empty-state">No EOD reports.</div>'}
        </div>
      </div>
    `;
    lucide.createIcons();
  }

  // --- Render: Execution (live, alerts, visits, session log) ---
  function renderExecution(_, container) {
    const repStatus = Database.getRepStatus();
    const alerts = Database.getAlerts();
    const visits = Database.getPlannedVisits({ date: new Date().toISOString().slice(0, 10) });
    const sessionLog = Database.getSessionLog();
    const unreadAlerts = alerts.filter(a => !a.read);
    container.innerHTML = `
      <div class="stats-grid mb-4">
        <div class="stat-card"><div class="stat-icon blue"><i data-lucide="radio"></i></div><div class="stat-value">${repStatus.length}</div><div class="stat-label">Reps</div></div>
        <div class="stat-card"><div class="stat-icon amber"><i data-lucide="bell"></i></div><div class="stat-value">${alerts.length}</div><div class="stat-label">Alerts</div></div>
        <div class="stat-card"><div class="stat-icon purple"><i data-lucide="map-pin"></i></div><div class="stat-value">${visits.length}</div><div class="stat-label">Visits today</div></div>
        <div class="stat-card"><div class="stat-icon green"><i data-lucide="activity"></i></div><div class="stat-value">${sessionLog.length}</div><div class="stat-label">Session events</div></div>
      </div>
      <div class="tabs">
        <button type="button" class="tab active" data-tab="live">Live status</button>
        <button type="button" class="tab" data-tab="alerts">Alerts</button>
        <button type="button" class="tab" data-tab="visits">Visit status</button>
        <button type="button" class="tab" data-tab="session">Session log</button>
      </div>
      <div id="exec-live" class="card">
        <div class="card-header"><span class="card-title"><i data-lucide="radio"></i> Rep status</span></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Rep</th><th>Status</th><th>Current stop</th><th>Next stop</th><th>Visits</th><th>Last sync</th></tr></thead>
            <tbody>
              ${repStatus.length ? repStatus.map(r => `<tr><td>${escapeHtml(r.repName)} (${escapeHtml(r.repCode)})</td><td><span class="badge badge-success">${escapeHtml(r.status)}</span></td><td>${escapeHtml(r.currentStop)}</td><td>${escapeHtml(r.nextStop || '-')}</td><td class="num">${r.completedVisits}/${r.plannedVisits}</td><td>${escapeHtml((r.lastSync || '').slice(0, 16))}</td></tr>`).join('') : '<tr><td colspan="6" class="empty-state">No rep status.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
      <div id="exec-alerts" class="card hidden">
        <div class="card-header"><span class="card-title"><i data-lucide="bell"></i> Event alerts</span></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Time</th><th>Type</th><th>Rep</th><th>Message</th><th>Read</th></tr></thead>
            <tbody>
              ${alerts.length ? alerts.map(a => `<tr><td>${escapeHtml((a.time || '').slice(0, 16))}</td><td>${escapeHtml(a.type)}</td><td>${escapeHtml(a.repCode)}</td><td>${escapeHtml(a.message)}</td><td>${a.read ? 'Yes' : 'No'}</td></tr>`).join('') : '<tr><td colspan="5" class="empty-state">No alerts.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
      <div id="exec-visits" class="card hidden">
        <div class="card-header"><span class="card-title"><i data-lucide="map-pin"></i> Today's visits</span></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Rep</th><th>Customer</th><th>Sequence</th><th>Status</th><th>Planned</th><th>Actual</th></tr></thead>
            <tbody>
              ${visits.length ? visits.map(v => `<tr><td>${escapeHtml(v.repCode)}</td><td>${escapeHtml(v.customerName)}</td><td class="num">${v.sequence}</td><td><span class="badge badge-${v.status === 'Completed' ? 'success' : v.status === 'In progress' ? 'warning' : 'neutral'}">${escapeHtml(v.status)}</span></td><td>${escapeHtml(v.plannedTime)}</td><td>${escapeHtml(v.actualTime || '-')}</td></tr>`).join('') : '<tr><td colspan="6" class="empty-state">No visits for today.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
      <div id="exec-session" class="card hidden">
        <div class="card-header"><span class="card-title"><i data-lucide="activity"></i> Session log</span></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Time</th><th>Rep</th><th>Event</th><th>Detail</th></tr></thead>
            <tbody>
              ${sessionLog.length ? sessionLog.map(s => `<tr><td>${escapeHtml((s.time || '').slice(0, 16))}</td><td>${escapeHtml(s.repCode)}</td><td>${escapeHtml(s.event)}</td><td>${escapeHtml(s.detail || '-')}</td></tr>`).join('') : '<tr><td colspan="4" class="empty-state">No session log.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    `;
    container.querySelectorAll('.tab').forEach(btn => {
      btn.addEventListener('click', function () {
        container.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
        this.classList.add('active');
        const tab = this.getAttribute('data-tab');
        ['exec-live', 'exec-alerts', 'exec-visits', 'exec-session'].forEach((id, i) => {
          document.getElementById(id).classList.toggle('hidden', tab !== ['live', 'alerts', 'visits', 'session'][i]);
        });
      });
    });
    lucide.createIcons();
  }

  function renderTerritories(params, container) {
    const list = Database.getTerritories();
    const salespersons = Database.getSalespersons();
    const editId = params.get('edit') || '';
    const territory = editId ? Database.getTerritoryById(editId) : null;
    const totalCustomers = list.reduce((s, t) => s + (t.customerCount || 0), 0);
    container.innerHTML = `
      <div class="stats-grid mb-4">
        <div class="stat-card"><div class="stat-icon blue"><i data-lucide="map-pin"></i></div><div class="stat-value">${list.length}</div><div class="stat-label">Territories</div></div>
        <div class="stat-card"><div class="stat-icon green"><i data-lucide="users"></i></div><div class="stat-value">${totalCustomers}</div><div class="stat-label">Customers in territories</div></div>
      </div>
      <div class="tabs">
        <button type="button" class="tab active" data-tab="list">List</button>
        <button type="button" class="tab" data-tab="add">Add territory</button>
      </div>
      <div id="terr-list" class="card">
        <div class="card-header"><span class="card-title"><i data-lucide="map-pin"></i> Territories</span></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Code</th><th>Name</th><th>Assigned rep</th><th>Customers</th><th></th></tr></thead>
            <tbody>
              ${list.length ? list.map(t => `<tr><td>${escapeHtml(t.code)}</td><td>${escapeHtml(t.name)}</td><td>${escapeHtml((salespersons.find(s => s.code === t.repCode) || {}).name || t.repCode)}</td><td class="num">${t.customerCount}</td><td><button type="button" class="btn btn-secondary btn-sm terr-edit" data-id="${t.id}">Edit</button></td></tr>`).join('') : '<tr><td colspan="5" class="empty-state">No territories.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
      <div id="terr-add" class="card hidden">
        <div class="card-header"><span class="card-title"><i data-lucide="plus"></i> ${territory ? 'Edit territory' : 'Add territory'}</span></div>
        <div style="padding:20px;">
          <form id="form-territory" class="form-section">
            <input type="hidden" name="id" value="${escapeHtml(territory ? territory.id : '')}" />
            <div class="form-row">
              <div class="form-group">
                <label for="terr-code">Code</label>
                <input type="text" id="terr-code" name="code" value="${escapeHtml(territory ? territory.code : '')}" placeholder="T-NORTH" ${territory ? 'readonly' : ''} />
              </div>
              <div class="form-group">
                <label for="terr-name">Name *</label>
                <input type="text" id="terr-name" name="name" required value="${escapeHtml(territory ? territory.name : '')}" placeholder="North Territory" />
                <span class="field-error" id="form-territory-name-error"></span>
              </div>
            </div>
            <div class="form-group">
              <label for="terr-rep">Assigned rep</label>
              <select id="terr-rep" name="repCode">${salespersons.map(s => `<option value="${escapeHtml(s.code)}" ${territory && territory.repCode === s.code ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}</select>
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary"><i data-lucide="check" class="btn-icon"></i> ${territory ? 'Update' : 'Save'}</button>
              <a href="#territories" class="btn btn-secondary">Cancel</a>
            </div>
          </form>
        </div>
      </div>
    `;
    container.querySelectorAll('.tab').forEach(btn => {
      btn.addEventListener('click', function () {
        container.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
        this.classList.add('active');
        document.getElementById('terr-list').classList.toggle('hidden', this.getAttribute('data-tab') !== 'list');
        document.getElementById('terr-add').classList.toggle('hidden', this.getAttribute('data-tab') !== 'add');
      });
    });
    if (editId && territory) {
      container.querySelector('[data-tab="add"]').click();
    }
    container.querySelectorAll('.terr-edit').forEach(btn => {
      btn.addEventListener('click', function () { navigateTo('territories', { edit: this.getAttribute('data-id') }); handleRoute(); });
    });
    document.getElementById('form-territory').addEventListener('submit', function (e) {
      e.preventDefault();
      clearFieldErrors(this);
      const id = this.elements.id.value;
      const name = this.elements.name.value.trim();
      const repCode = this.elements.repCode.value;
      if (!name) { toast('Name is required.', 'error'); return; }
      if (id) {
        Database.updateTerritory(id, { name, repCode });
        toast('Territory updated.', 'success');
      } else {
        Database.addTerritory({ code: this.elements.code.value.trim() || undefined, name, repCode });
        toast('Territory added.', 'success');
      }
      navigateTo('territories');
      handleRoute();
    });
    lucide.createIcons();
  }

  function renderRoutes(params, container) {
    const today = new Date().toISOString().slice(0, 10);
    const repFilter = params.get('rep') || '';
    const dateFilter = params.get('date') || '';
    const routesList = Database.getDailyRoutes({
      repCode: repFilter || undefined,
      date: dateFilter || undefined
    });
    const workload = Database.getWorkload();
    const salespersons = Database.getSalespersons();
    const customers = Database.getCustomers();
    const editId = params.get('edit') || '';
    const routeEdit = editId && Database.getDailyRouteById ? Database.getDailyRouteById(editId) : null;
    const totalStops = routesList.reduce((s, r) => s + (r.stops || []).length, 0);
    container.innerHTML = `
      <div class="stats-grid mb-4">
        <div class="stat-card"><div class="stat-icon blue"><i data-lucide="route"></i></div><div class="stat-value">${routesList.length}</div><div class="stat-label">Routes</div></div>
        <div class="stat-card"><div class="stat-icon green"><i data-lucide="map-pin"></i></div><div class="stat-value">${totalStops}</div><div class="stat-label">Total stops</div></div>
        <div class="stat-card"><div class="stat-icon amber"><i data-lucide="users"></i></div><div class="stat-value">${workload.length}</div><div class="stat-label">Reps with routes</div></div>
      </div>
      <div class="tabs">
        <button type="button" class="tab active" data-tab="plan">Route planning</button>
        <button type="button" class="tab" data-tab="actual">Route vs actual</button>
        <button type="button" class="tab" data-tab="workload">Workload</button>
        <button type="button" class="tab" data-tab="add">Add route</button>
        ${routeEdit ? '<button type="button" class="tab" data-tab="edit">Edit route</button>' : ''}
      </div>
      <div id="routes-plan" class="card">
        <div class="card-header" style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
          <span class="card-title"><i data-lucide="route"></i> Daily routes &amp; map</span>
          <form id="routes-filters" class="form-inline" style="display:flex;align-items:flex-end;gap:8px;flex-wrap:wrap;">
            <div class="form-group" style="min-width:160px;">
              <label for="routes-filter-rep" style="font-size:0.75rem;margin-bottom:2px;display:block;">Rep</label>
              <select id="routes-filter-rep" name="rep" class="form-control form-control-sm">
                <option value="">All reps</option>
                ${salespersons.map(s => `<option value="${escapeHtml(s.code)}" ${repFilter === s.code ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group" style="min-width:150px;">
              <label for="routes-filter-date" style="font-size:0.75rem;margin-bottom:2px;display:block;">Date</label>
              <input type="date" id="routes-filter-date" name="date" class="form-control form-control-sm" value="${escapeHtml(dateFilter || '')}" />
            </div>
            <div class="form-group" style="display:flex;gap:6px;">
              <button type="submit" class="btn btn-secondary btn-sm"><i data-lucide="filter" class="btn-icon"></i> Filter</button>
              <button type="button" id="routes-filter-clear" class="btn btn-ghost btn-sm">Clear</button>
            </div>
          </form>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Rep</th><th>Date</th><th>Stops</th><th>Status</th><th></th></tr></thead>
            <tbody>
              ${routesList.length ? routesList.map(r => `<tr data-route-id="${escapeHtml(r.id)}"><td>${escapeHtml(r.repCode)}</td><td>${escapeHtml(r.date)}</td><td>${(r.stops || []).join(', ')}</td><td><span class="badge badge-warning">${escapeHtml(r.status)}</span></td><td><a href="#routes?edit=${encodeURIComponent(r.id)}" class="btn btn-secondary btn-sm">Edit</a></td></tr>`).join('') : '<tr><td colspan="5" class="empty-state">No routes.</td></tr>'}
            </tbody>
          </table>
        </div>
        <div style="padding:16px 20px 20px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;flex-wrap:wrap;gap:8px;">
            <h3 style="font-size:0.9375rem;margin:0;display:flex;align-items:center;gap:8px;">
              <i data-lucide="map-pin"></i> GPS route map
            </h3>
            ${(repFilter || dateFilter) ? `
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <span style="font-size:0.875rem;color:#666;">Active filters:</span>
                ${repFilter ? `<span class="badge badge-info" style="font-size:0.75rem;">Rep: ${escapeHtml(salespersons.find(s => s.code === repFilter)?.name || repFilter)}</span>` : ''}
                ${dateFilter ? `<span class="badge badge-info" style="font-size:0.75rem;">Date: ${escapeHtml(dateFilter)}</span>` : ''}
              </div>
            ` : ''}
          </div>
          <p class="mb-2 text-muted" style="font-size:0.875rem;">Showing ${routesList.length} route${routesList.length !== 1 ? 's' : ''} with ${totalStops} stop${totalStops !== 1 ? 's' : ''}. Click on routes or markers for details.</p>
          <div id="routes-map" class="routes-map"></div>
        </div>
      </div>
      <div id="routes-actual" class="card hidden">
        <div class="card-header"><span class="card-title"><i data-lucide="git-compare"></i> Route vs actual</span></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Route</th><th>Stop</th><th>Planned</th><th>Actual arrival</th><th>Adherence</th></tr></thead>
            <tbody>
              ${(function () { const raList = Database.getRouteActuals ? Database.getRouteActuals('1') : []; return raList.length ? raList.map(ra => `<tr><td>1</td><td>${ra.stopSequence}</td><td>${escapeHtml(ra.plannedTime)}</td><td>${escapeHtml(ra.actualArrival)}</td><td><span class="badge badge-warning">${escapeHtml(ra.adherence)}</span></td></tr>`).join('') : '<tr><td colspan="5" class="empty-state">No route actual data.</td></tr>'; })()}
            </tbody>
          </table>
        </div>
      </div>
      <div id="routes-workload" class="card hidden">
        <div class="card-header"><span class="card-title"><i data-lucide="users"></i> Workload by rep</span></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Rep</th><th>Customers assigned</th></tr></thead>
            <tbody>
              ${workload.length ? workload.map(w => `<tr><td>${escapeHtml(w.repName)} (${escapeHtml(w.repCode)})</td><td class="num">${w.customerCount}</td></tr>`).join('') : '<tr><td colspan="2" class="empty-state">No data.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
      <div id="routes-add" class="card hidden">
        <div class="card-header"><span class="card-title"><i data-lucide="plus"></i> Add route</span></div>
        <div style="padding:20px;">
          <form id="form-route" class="form-section">
            <div class="form-row">
              <div class="form-group">
                <label for="route-rep">Rep *</label>
                <select id="route-rep" name="repCode" required>${salespersons.map(s => `<option value="${escapeHtml(s.code)}">${escapeHtml(s.name)}</option>`).join('')}</select>
              </div>
              <div class="form-group">
                <label for="route-date">Date *</label>
                <input type="date" id="route-date" name="date" required value="${today}" />
              </div>
            </div>
            <div class="form-group">
              <label for="route-stops">Stops (customer codes, comma-separated)</label>
              <input type="text" id="route-stops" name="stops" placeholder="C001, C003, C002" />
              <span class="field-error" id="form-route-stops-error"></span>
              <p class="text-muted" style="margin-top:4px;font-size:0.875rem;">Or add stops by clicking on the map below.</p>
            </div>
            <div class="form-group">
              <label>Add stops from map (click to add)</label>
              <div id="route-map-container" class="routes-map" style="height:400px;margin-top:8px;"></div>
              <div id="route-map-stops-list" style="margin-top:12px;padding:12px;background:var(--bg-secondary);border-radius:8px;max-height:200px;overflow-y:auto;">
                <p class="text-muted" style="margin:0;font-size:0.875rem;">No stops added yet. Click on the map above to add stops.</p>
              </div>
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary"><i data-lucide="check" class="btn-icon"></i> Save route</button>
              <button type="button" id="btn-clear-stops" class="btn btn-secondary"><i data-lucide="x" class="btn-icon"></i> Clear map stops</button>
              <a href="#routes" class="btn btn-secondary">Cancel</a>
            </div>
          </form>
        </div>
      </div>
      ${routeEdit ? `
      <div id="routes-edit" class="card hidden">
        <div class="card-header"><span class="card-title"><i data-lucide="edit"></i> Edit route</span></div>
        <div style="padding:20px;">
          <form id="form-route-edit" class="form-section">
            <input type="hidden" name="id" value="${escapeHtml(routeEdit.id)}" />
            <div class="form-row">
              <div class="form-group">
                <label for="route-edit-rep">Rep *</label>
                <select id="route-edit-rep" name="repCode" required>${salespersons.map(s => `<option value="${escapeHtml(s.code)}" ${s.code === (routeEdit.repCode || '') ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}</select>
              </div>
              <div class="form-group">
                <label for="route-edit-date">Date *</label>
                <input type="date" id="route-edit-date" name="date" required value="${escapeHtml(routeEdit.date || today)}" />
              </div>
            </div>
            <div class="form-group">
              <label for="route-edit-stops">Stops (customer codes, comma-separated)</label>
              <input type="text" id="route-edit-stops" name="stops" value="${escapeHtml((routeEdit.stops || []).join(', '))}" placeholder="C001, C003, C002" />
            </div>
            <div class="form-group">
              <label for="route-edit-status">Status</label>
              <select id="route-edit-status" name="status">
                <option value="Open" ${routeEdit.status === 'Open' ? 'selected' : ''}>Open</option>
                <option value="In progress" ${routeEdit.status === 'In progress' ? 'selected' : ''}>In progress</option>
                <option value="Completed" ${routeEdit.status === 'Completed' ? 'selected' : ''}>Completed</option>
              </select>
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary"><i data-lucide="check" class="btn-icon"></i> Update</button>
              <a href="#routes" class="btn btn-secondary">Cancel</a>
            </div>
          </form>
        </div>
      </div>
      ` : ''}
    `;
    const tabIds = ['routes-plan', 'routes-actual', 'routes-workload', 'routes-add'].concat(routeEdit ? ['routes-edit'] : []);
    const tabKeys = ['plan', 'actual', 'workload', 'add'].concat(routeEdit ? ['edit'] : []);
    container.querySelectorAll('.tab').forEach(btn => {
      btn.addEventListener('click', function () {
        container.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
        this.classList.add('active');
        const tab = this.getAttribute('data-tab');
        tabIds.forEach((id, i) => {
          const el = document.getElementById(id);
          if (el) el.classList.toggle('hidden', tab !== tabKeys[i]);
        });
      });
    });
    if (routeEdit) {
      document.getElementById('routes-plan').classList.add('hidden');
      document.getElementById('routes-edit').classList.remove('hidden');
      container.querySelector('.tab[data-tab="plan"]').classList.remove('active');
      const editTab = container.querySelector('.tab[data-tab="edit"]');
      if (editTab) editTab.classList.add('active');
    }
    // Route stops from map (shared between form and map)
    let routeStops = [];

    // Filters form (rep + date) driving both table and map
    const routesFiltersForm = document.getElementById('routes-filters');
    if (routesFiltersForm) {
      routesFiltersForm.addEventListener('submit', function (e) {
        e.preventDefault();
        const repSelect = document.getElementById('routes-filter-rep');
        const dateInput = document.getElementById('routes-filter-date');
        const rep = repSelect ? repSelect.value || '' : '';
        const date = dateInput ? dateInput.value || '' : '';
        const query = [];
        if (rep) query.push('rep=' + encodeURIComponent(rep));
        if (date) query.push('date=' + encodeURIComponent(date));
        const qs = query.length ? '?' + query.join('&') : '';
        window.location.hash = '#routes' + qs;
        handleRoute();
      });
      const clearBtnFilters = document.getElementById('routes-filter-clear');
      if (clearBtnFilters) {
        clearBtnFilters.addEventListener('click', function () {
          window.location.hash = '#routes';
          handleRoute();
        });
      }
    }
    
    document.getElementById('form-route').addEventListener('submit', function (e) {
      e.preventDefault();
      clearFieldErrors(this);
      const repCode = this.elements.repCode.value;
      const date = this.elements.date.value;
      const stopsStr = this.elements.stops.value.trim();
      const stopsFromInput = stopsStr ? stopsStr.split(',').map(s => s.trim()).filter(Boolean) : [];
      
      // Combine stops from input and map
      const stopsFromMap = routeStops.map(s => s.customerCode).filter(Boolean);
      const allStops = [...new Set([...stopsFromInput, ...stopsFromMap])]; // Remove duplicates
      
      if (allStops.length === 0 && routeStops.length === 0) {
        toast('Please add at least one stop (via text input or map).', 'error');
        return;
      }
      
      // Build stopCoordinates: prefer map coordinates, fallback to customer coordinates
      const stopCoordinates = [];
      
      // First add coordinates from map clicks
      routeStops.forEach(stop => {
        stopCoordinates.push({
          customerCode: stop.customerCode || null,
          lat: stop.lat,
          lng: stop.lng
        });
      });
      
      // Then add coordinates from text input (if not already added)
      stopsFromInput.forEach(customerCode => {
        if (!routeStops.some(s => s.customerCode === customerCode)) {
          const customer = customers.find(c => c.no === customerCode);
          if (customer && customer.lat && customer.lng) {
            stopCoordinates.push({
              customerCode: customerCode,
              lat: customer.lat,
              lng: customer.lng
            });
          }
        }
      });
      
      Database.addDailyRoute({ repCode, date, stops: allStops, stopCoordinates, status: 'Open' });
      toast('Route added.', 'success');
      
      // Reset
      routeStops = [];
      updateStopsList();
      updateMapPolyline();
      this.elements.stops.value = '';
      
      navigateTo('routes');
      handleRoute();
    });
    const formRouteEdit = document.getElementById('form-route-edit');
    if (formRouteEdit) {
      formRouteEdit.addEventListener('submit', function (e) {
        e.preventDefault();
        const id = formRouteEdit.querySelector('input[name="id"]').value;
        const repCode = formRouteEdit.querySelector('#route-edit-rep').value;
        const date = formRouteEdit.querySelector('#route-edit-date').value;
        const stopsStr = (formRouteEdit.querySelector('#route-edit-stops') && formRouteEdit.querySelector('#route-edit-stops').value) || '';
        const stops = stopsStr ? stopsStr.split(',').map(s => s.trim()).filter(Boolean) : [];
        const status = formRouteEdit.querySelector('#route-edit-status').value;
        
        // Build stopCoordinates from customer data
        const stopCoordinates = stops.map(customerCode => {
          const customer = customers.find(c => c.no === customerCode);
          if (customer && customer.lat && customer.lng) {
            return { customerCode: customerCode, lat: customer.lat, lng: customer.lng };
          }
          return null;
        }).filter(Boolean);
        
        Database.updateDailyRoute(id, { repCode, date, stops, stopCoordinates, status });
        toast('Route updated.', 'success');
        navigateTo('routes');
        handleRoute();
      });
    }

    // Normalize routes to ensure we always have coordinates (for older saved data)
    const routesWithCoords = (routesList || []).map(function (route) {
      let sc = route.stopCoordinates;
      if (!sc || !sc.length) {
        const stopsArr = route.stops || [];
        sc = stopsArr.map(function (code) {
          const cust = customers.find(function (c) { return c.no === code; });
          if (cust && typeof cust.lat === 'number' && typeof cust.lng === 'number') {
            return { customerCode: code, lat: cust.lat, lng: cust.lng };
          }
          return null;
        }).filter(Boolean);
      }
      return Object.assign({}, route, { stopCoordinates: sc });
    });

    // Initialize GPS map for route planning - show filtered routes with coordinates
    const mapEl = document.getElementById('routes-map');
    if (mapEl && typeof L !== 'undefined') {
      // Clear any existing map instance
      if (window.routeMapInstance) {
        window.routeMapInstance.remove();
        window.routeMapInstance = null;
      }
      mapEl.innerHTML = '';
      
      const map = L.map(mapEl).setView([24.7136, 46.6753], 11); // Riyadh area (example)
      window.routeMapInstance = map; // Store reference for later
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors'
      }).addTo(map);

      // Show filtered routes with their actual coordinates
      const colors = ['#2563eb', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];
      let allBounds = [];
      const routeShapes = {}; // for table → map linking
      
      routesWithCoords.forEach(function (route, routeIdx) {
        if (route.stopCoordinates && route.stopCoordinates.length > 0) {
          const coords = route.stopCoordinates.map(sc => [sc.lat, sc.lng]);
          const color = colors[routeIdx % colors.length];
          
          // Create polyline with route label
          const polyline = L.polyline(coords, { 
            color: color, 
            weight: 5, 
            opacity: 0.8 
          }).addTo(map);
          
          const repObj = salespersons.find(s => s.code === route.repCode);
          const repName = repObj ? repObj.name : route.repCode;
          polyline.bindPopup(
            '<div style="font-weight:bold;margin-bottom:4px;">Route ' + route.id + '</div>' +
            '<div><strong>Rep:</strong> ' + repName + ' (' + route.repCode + ')</div>' +
            '<div><strong>Date:</strong> ' + route.date + '</div>' +
            '<div><strong>Status:</strong> ' + route.status + '</div>' +
            '<div><strong>Stops:</strong> ' + (route.stops || []).length + '</div>'
          );

          routeShapes[route.id] = { coords, color, polyline };
          
          // Add simple Leaflet markers for each stop so they are always visible
          coords.forEach((c, i) => {
            const stopInfo = route.stopCoordinates[i];
            const customer = customers.find(cu => cu.no === stopInfo.customerCode);
            const marker = L.marker(c).addTo(map);
            const popupText = customer
              ? 'Stop ' + (i + 1) + ': ' + customer.name + ' (' + (stopInfo.customerCode || '') + ')'
              : 'Stop ' + (i + 1) + ': ' + (stopInfo.customerCode || 'Custom location');
            marker.bindPopup(popupText);
          });
          
          // Add route label at midpoint
          if (coords.length > 1) {
            const midIdx = Math.floor(coords.length / 2);
            const midCoord = coords[midIdx];
            L.marker(midCoord, {
              icon: L.divIcon({
                className: 'route-label',
                html: '<div style="background:' + color + ';color:white;padding:4px 8px;border-radius:4px;font-size:11px;font-weight:bold;white-space:nowrap;border:2px solid white;box-shadow:0 2px 4px rgba(0,0,0,0.3);">Route ' + route.id + ': ' + repName + '</div>',
                iconSize: [120, 24],
                iconAnchor: [60, 12]
              }),
              interactive: false
            }).addTo(map);
          }
          
          allBounds = allBounds.concat(coords);
        }
      });

      // Add legend showing route colors
      if (routesWithCoords.length > 0) {
        const legend = L.control({ position: 'topright' });
        legend.onAdd = function() {
          const div = L.DomUtil.create('div', 'route-legend');
          div.style.cssText = 'background:white;padding:12px;border-radius:8px;box-shadow:0 2px 8px rgba(0,0,0,0.3);font-size:12px;min-width:200px;z-index:1000;';
          div.innerHTML = ''
            + '<div style="font-weight:bold;margin-bottom:10px;border-bottom:2px solid #2563eb;padding-bottom:6px;color:#1e293b;">Route Legend</div>'
            + '<div style="margin-bottom:10px;">'
            + '  <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">'
            + '    <div style="width:20px;height:20px;background:#10b981;border-radius:50%;border:2px solid white;box-shadow:0 2px 4px rgba(0,0,0,0.3);display:flex;align-items:center;justify-content:center;color:white;font-size:10px;font-weight:bold;">S</div>'
            + '    <span style="font-weight:500;">Start point</span>'
            + '  </div>'
            + '  <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">'
            + '    <div style="width:20px;height:20px;background:#ef4444;border-radius:50%;border:2px solid white;box-shadow:0 2px 4px rgba(0,0,0,0.3);display:flex;align-items:center;justify-content:center;color:white;font-size:10px;font-weight:bold;">E</div>'
            + '    <span style="font-weight:500;">End point</span>'
            + '  </div>'
            + '  <div style="display:flex;align-items:center;gap:8px;">'
            + '    <div style="width:20px;height:20px;background:#64748b;border-radius:50%;border:2px solid white;box-shadow:0 2px 4px rgba(0,0,0,0.3);"></div>'
            + '    <span style="font-weight:500;">Intermediate stop</span>'
            + '  </div>'
            + '</div>'
            + '<div style="margin-top:12px;padding-top:12px;border-top:1px solid #e2e8f0;">'
            + '  <div style="font-weight:600;margin-bottom:8px;color:#475569;">Routes (' + routesWithCoords.length + '):</div>'
            + routesWithCoords.map(function(route, idx) {
                const color = colors[idx % colors.length];
                const repObjInner = salespersons.find(function(s) { return s.code === route.repCode; });
                const repNameInner = repObjInner ? repObjInner.name : route.repCode;
                return '<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;padding:4px;border-radius:4px;background:#f8fafc;">'
                  + '<div style="width:24px;height:6px;background:' + color + ';border-radius:3px;box-shadow:0 1px 2px rgba(0,0,0,0.2);"></div>'
                  + '<span style="font-size:11px;font-weight:500;">Route ' + route.id + '</span>'
                  + '<span style="font-size:10px;color:#64748b;margin-left:auto;">' + repNameInner + '</span>'
                  + '</div>';
              }).join('')
            + '</div>';
          return div;
        };
        legend.addTo(map);
      }

      // Fit map to show all routes
      if (allBounds.length > 0) {
        map.fitBounds(allBounds, { padding: [50, 50] });
      } else {
        map.setView([24.7136, 46.6753], 11);
      }

      // Link table rows to map (click row to focus route)
      const routeRows = document.querySelectorAll('#routes-plan tbody tr[data-route-id]');
      routeRows.forEach(function (row) {
        row.addEventListener('click', function () {
          const id = this.getAttribute('data-route-id');
          const shape = routeShapes[id];
          if (shape && shape.coords && shape.coords.length) {
            const bounds = L.latLngBounds(shape.coords);
            map.fitBounds(bounds, { padding: [40, 40] });
            shape.polyline.openPopup();
          }
        });
      });
    }

    // Initialize map for "Add route" tab (map-based route creation)
    const mapAddEl = document.getElementById('route-map-container');
    let mapAdd = null;
    let markers = [];
    let polyline = null;

    const updateStopsList = () => {
      const stopsListEl = document.getElementById('route-map-stops-list');
      if (!stopsListEl) return;
      
      if (routeStops.length === 0) {
        stopsListEl.innerHTML = '<p class="text-muted" style="margin:0;font-size:0.875rem;">No stops added yet. Click on the map above to add stops.</p>';
        return;
      }

      stopsListEl.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <strong style="font-size:0.875rem;">Stops from map (${routeStops.length})</strong>
        </div>
        ${routeStops.map((stop, idx) => `
          <div style="padding:8px;background:white;border-radius:4px;margin-bottom:4px;display:flex;justify-content:space-between;align-items:center;font-size:0.875rem;">
            <span><strong>${idx + 1}.</strong> ${stop.customerCode || 'Custom location'} (${stop.lat.toFixed(4)}, ${stop.lng.toFixed(4)})</span>
            <button type="button" class="btn btn-secondary btn-sm" data-stop-index="${idx}" style="padding:4px 8px;font-size:0.75rem;">Remove</button>
          </div>
        `).join('')}
      `;

      // Add remove handlers
      stopsListEl.querySelectorAll('button[data-stop-index]').forEach(btn => {
        btn.addEventListener('click', function() {
          const idx = parseInt(this.getAttribute('data-stop-index'));
          routeStops.splice(idx, 1);
          updateStopsList();
          updateMapPolyline();
        });
      });
    };

    const updateMapPolyline = () => {
      if (!mapAdd) return;
      
      // Remove existing markers and polyline
      markers.forEach(m => mapAdd.removeLayer(m));
      markers = [];
      if (polyline) {
        mapAdd.removeLayer(polyline);
        polyline = null;
      }

      if (routeStops.length === 0) return;

      // Add markers for each stop
      routeStops.forEach((stop, idx) => {
        const marker = L.marker([stop.lat, stop.lng], {
          icon: L.divIcon({
            className: 'route-stop-marker',
            html: `<div style="background:#2563eb;width:14px;height:14px;border-radius:50%;border:2px solid white;box-shadow:0 2px 4px rgba(0,0,0,0.3);display:flex;align-items:center;justify-content:center;color:white;font-size:10px;font-weight:bold;">${idx + 1}</div>`
          })
        }).addTo(mapAdd);
        marker.bindPopup(`Stop ${idx + 1}: ${stop.customerCode || 'Custom'} (${stop.lat.toFixed(4)}, ${stop.lng.toFixed(4)})`);
        markers.push(marker);
      });

      // Add polyline connecting stops
      const coords = routeStops.map(s => [s.lat, s.lng]);
      polyline = L.polyline(coords, { color: '#2563eb', weight: 4, opacity: 0.7 }).addTo(mapAdd);
      
      if (coords.length > 0) {
        mapAdd.fitBounds(coords, { padding: [50, 50] });
      }
    };

    const initMapAdd = () => {
      if (mapAdd || !mapAddEl || typeof L === 'undefined') return;
      
      mapAdd = L.map(mapAddEl).setView([24.7136, 46.6753], 11);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors'
      }).addTo(mapAdd);

      // Add customer markers
      customers.forEach(customer => {
        if (customer.lat && customer.lng) {
          L.marker([customer.lat, customer.lng], {
            icon: L.divIcon({
              className: 'customer-marker',
              html: `<div style="background:#10b981;width:10px;height:10px;border-radius:50%;border:2px solid white;box-shadow:0 2px 4px rgba(0,0,0,0.3);"></div>`
            })
          }).addTo(mapAdd).bindPopup(`${customer.name} (${customer.no})`);
        }
      });

      // Click handler to add stops
      mapAdd.on('click', function(e) {
        const lat = e.latlng.lat;
        const lng = e.latlng.lng;
        
        // Find nearest customer within 0.01 degrees (~1km)
        let nearestCustomer = null;
        let minDist = Infinity;
        customers.forEach(c => {
          if (c.lat && c.lng) {
            const dist = Math.sqrt(Math.pow(c.lat - lat, 2) + Math.pow(c.lng - lng, 2));
            if (dist < 0.01 && dist < minDist) {
              minDist = dist;
              nearestCustomer = c;
            }
          }
        });

        const stop = {
          lat: lat,
          lng: lng,
          customerCode: nearestCustomer ? nearestCustomer.no : null,
          stopNumber: routeStops.length + 1
        };
        
        routeStops.push(stop);
        updateStopsList();
        updateMapPolyline();
      });
    };

    // Initialize map when "Add route" tab is shown
    const addTab = container.querySelector('.tab[data-tab="add"]');
    if (addTab) {
      addTab.addEventListener('click', function() {
        setTimeout(() => {
          if (!document.getElementById('routes-add').classList.contains('hidden')) {
            initMapAdd();
          }
        }, 100);
      });
    }

    // Also initialize immediately if tab is already active
    setTimeout(() => {
      if (!document.getElementById('routes-add').classList.contains('hidden')) {
        initMapAdd();
      }
    }, 100);

    // Clear stops button
    const clearBtn = document.getElementById('btn-clear-stops');
    if (clearBtn) {
      clearBtn.addEventListener('click', function() {
        routeStops = [];
        updateStopsList();
        updateMapPolyline();
      });
    }

    lucide.createIcons();
  }

  function renderTargets(params, container) {
    const referenceDate = new Date('2025-02-07T12:00:00');
    const period = referenceDate.toISOString().slice(0, 7);
    const targetsList = Database.getTargets({ period });
    const performance = Database.getPerformanceSummary ? Database.getPerformanceSummary(period) : [];
    const salespersons = Database.getSalespersons();
    const editId = params.get('edit') || '';
    const targetRow = editId ? targetsList.find(t => t.id === editId) : null;
    container.innerHTML = `
      <div class="stats-grid mb-4">
        <div class="stat-card"><div class="stat-icon blue"><i data-lucide="target"></i></div><div class="stat-value">${targetsList.length}</div><div class="stat-label">Targets (${period})</div></div>
        <div class="stat-card"><div class="stat-icon green"><i data-lucide="trending-up"></i></div><div class="stat-value">${performance.length}</div><div class="stat-label">Performance entries</div></div>
      </div>
      <div class="tabs">
        <button type="button" class="tab active" data-tab="targets">Targets</button>
        <button type="button" class="tab" data-tab="perf">Performance</button>
        <button type="button" class="tab" data-tab="set">Set target</button>
      </div>
      <div id="targets-list" class="card">
        <div class="card-header"><span class="card-title"><i data-lucide="target"></i> Targets (${period})</span></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Rep</th><th>Revenue target</th><th>Visits target</th><th>New accounts</th><th>Collection %</th><th></th></tr></thead>
            <tbody>
              ${targetsList.length ? targetsList.map(t => `<tr><td>${escapeHtml(t.repCode)}</td><td class="num">${formatMoney(t.revenueTarget)}</td><td class="num">${t.visitsTarget}</td><td class="num">${t.newAccountsTarget}</td><td class="num">${t.collectionTargetPct}%</td><td><button type="button" class="btn btn-secondary btn-sm target-edit" data-id="${t.id}">Edit</button></td></tr>`).join('') : '<tr><td colspan="6" class="empty-state">No targets.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
      <div id="targets-perf" class="card hidden">
        <div class="card-header"><span class="card-title"><i data-lucide="trending-up"></i> Achievement</span></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Rep</th><th>Revenue actual</th><th>Target</th><th>Achievement %</th><th>Collection %</th></tr></thead>
            <tbody>
              ${performance.length ? performance.map(p => `<tr><td>${escapeHtml(p.repName)}</td><td class="num">${formatMoney(p.revenueActual)}</td><td class="num">${formatMoney(p.revenueTarget)}</td><td class="num">${p.achievementPct}%</td><td class="num">${p.collectionActualPct}%</td></tr>`).join('') : '<tr><td colspan="5" class="empty-state">No performance data.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
      <div id="targets-set" class="card hidden">
        <div class="card-header"><span class="card-title"><i data-lucide="plus"></i> ${targetRow ? 'Edit target' : 'Set target'}</span></div>
        <div style="padding:20px;">
          <form id="form-target" class="form-section">
            <input type="hidden" name="id" value="${targetRow ? targetRow.id : ''}" />
            <div class="form-row">
              <div class="form-group">
                <label for="target-rep">Rep *</label>
                <select id="target-rep" name="repCode" required ${targetRow ? 'disabled' : ''}>
                  ${salespersons.map(s => `<option value="${escapeHtml(s.code)}" ${targetRow && targetRow.repCode === s.code ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}
                </select>
                ${targetRow ? '<input type="hidden" name="repCode" value="' + escapeHtml(targetRow.repCode) + '" />' : ''}
              </div>
              <div class="form-group">
                <label for="target-period">Period (YYYY-MM) *</label>
                <input type="month" id="target-period" name="period" required value="${targetRow ? targetRow.period : period}" ${targetRow ? 'readonly' : ''} />
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label for="target-revenue">Revenue target (SAR) *</label>
                <input type="number" id="target-revenue" name="revenueTarget" required min="0" value="${targetRow ? targetRow.revenueTarget : ''}" />
                <span class="field-error" id="form-target-revenueTarget-error"></span>
              </div>
              <div class="form-group">
                <label for="target-visits">Visits target *</label>
                <input type="number" id="target-visits" name="visitsTarget" min="0" value="${targetRow ? targetRow.visitsTarget : ''}" />
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label for="target-new">New accounts target</label>
                <input type="number" id="target-new" name="newAccountsTarget" min="0" value="${targetRow ? targetRow.newAccountsTarget : '0'}" />
              </div>
              <div class="form-group">
                <label for="target-collection">Collection % target</label>
                <input type="number" id="target-collection" name="collectionTargetPct" min="0" max="100" value="${targetRow ? targetRow.collectionTargetPct : '80'}" />
              </div>
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary"><i data-lucide="check" class="btn-icon"></i> ${targetRow ? 'Update' : 'Save'}</button>
              <a href="#targets" class="btn btn-secondary">Cancel</a>
            </div>
          </form>
        </div>
      </div>
    `;
    container.querySelectorAll('.tab').forEach(btn => {
      btn.addEventListener('click', function () {
        container.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
        this.classList.add('active');
        const tab = this.getAttribute('data-tab');
        document.getElementById('targets-list').classList.toggle('hidden', tab !== 'targets');
        document.getElementById('targets-perf').classList.toggle('hidden', tab !== 'perf');
        document.getElementById('targets-set').classList.toggle('hidden', tab !== 'set');
      });
    });
    if (editId && targetRow) container.querySelector('[data-tab="set"]').click();
    container.querySelectorAll('.target-edit').forEach(btn => {
      btn.addEventListener('click', function () { navigateTo('targets', { edit: this.getAttribute('data-id') }); handleRoute(); });
    });
    document.getElementById('form-target').addEventListener('submit', function (e) {
      e.preventDefault();
      clearFieldErrors(this);
      const id = this.elements.id.value;
      const repCode = (this.querySelector('input[name="repCode"]') && this.querySelector('input[name="repCode"]').value) || this.elements.repCode.value;
      const periodVal = this.elements.period.value;
      const revenueTarget = parseFloat(this.elements.revenueTarget.value);
      const visitsTarget = parseInt(this.elements.visitsTarget.value, 10) || 0;
      const newAccountsTarget = parseInt(this.elements.newAccountsTarget.value, 10) || 0;
      const collectionTargetPct = parseInt(this.elements.collectionTargetPct.value, 10) || 80;
      if (!repCode || !periodVal || isNaN(revenueTarget) || revenueTarget < 0) { toast('Rep, period and revenue target are required.', 'error'); return; }
      if (id) {
        Database.updateTarget(id, { revenueTarget, visitsTarget, newAccountsTarget, collectionTargetPct });
        toast('Target updated.', 'success');
      } else {
        Database.addTarget({ repCode, period: periodVal, revenueTarget, visitsTarget, newAccountsTarget, collectionTargetPct });
        toast('Target added.', 'success');
      }
      navigateTo('targets');
      handleRoute();
    });
    lucide.createIcons();
  }

  function renderCollections(_, container) {
    const aging = Database.getReceivablesAging ? Database.getReceivablesAging() : { buckets: { current: 0, days30: 0, days60: 0, days90: 0, over90: 0 }, byCustomer: [] };
    const totalOutstanding = (aging.buckets.current || 0) + (aging.buckets.days30 || 0) + (aging.buckets.days60 || 0) + (aging.buckets.days90 || 0) + (aging.buckets.over90 || 0);
    container.innerHTML = `
      <div class="stats-grid mb-4">
        <div class="stat-card"><div class="stat-icon blue"><i data-lucide="wallet"></i></div><div class="stat-value">${formatMoney(totalOutstanding)}</div><div class="stat-label">Total outstanding (SAR)</div></div>
        <div class="stat-card"><div class="stat-icon green"><i data-lucide="users"></i></div><div class="stat-value">${(aging.byCustomer || []).length}</div><div class="stat-label">Customers with balance</div></div>
        <div class="stat-card"><div class="stat-icon blue"><i data-lucide="circle-dollar-sign"></i></div><div class="stat-value">${formatMoney(aging.buckets.current)}</div><div class="stat-label">Current</div></div>
        <div class="stat-card"><div class="stat-icon amber"><i data-lucide="clock"></i></div><div class="stat-value">${formatMoney(aging.buckets.days30)}</div><div class="stat-label">1-30 days</div></div>
        <div class="stat-card"><div class="stat-icon purple"><i data-lucide="alert-circle"></i></div><div class="stat-value">${formatMoney((aging.buckets.days60 || 0) + (aging.buckets.days90 || 0) + (aging.buckets.over90 || 0))}</div><div class="stat-label">Over 30 days</div></div>
      </div>
      <div class="card mb-4">
        <div class="card-header"><span class="card-title"><i data-lucide="wallet"></i> Receivables aging</span></div>
        <div style="padding:20px;">
          <h3 style="font-size:0.9375rem;margin-bottom:8px;">By customer</h3>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Customer</th><th>Total</th><th>Current</th><th>1-30</th><th>31-60</th><th>61-90</th><th>90+</th></tr></thead>
              <tbody>
                ${aging.byCustomer.length ? aging.byCustomer.map(c => `<tr><td>${escapeHtml(c.customerName)} (${escapeHtml(c.customerNo)})</td><td class="num">${formatMoney(c.total)}</td><td class="num">${formatMoney(c.current)}</td><td class="num">${formatMoney(c.days30)}</td><td class="num">${formatMoney(c.days60)}</td><td class="num">${formatMoney(c.days90)}</td><td class="num">${formatMoney(c.over90)}</td></tr>`).join('') : '<tr><td colspan="7" class="empty-state">No receivables.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
    lucide.createIcons();
  }

  function renderReconciliation(_, container) {
    const list = Database.getPaymentReconciliation ? Database.getPaymentReconciliation() : [];
    const unreconciled = list.filter(p => !p.reconciled);
    const reconciledCount = list.filter(p => p.reconciled).length;
    const user = getCurrentUser();
    container.innerHTML = `
      <div class="stats-grid mb-4">
        <div class="stat-card"><div class="stat-icon blue"><i data-lucide="credit-card"></i></div><div class="stat-value">${list.length}</div><div class="stat-label">Payments</div></div>
        <div class="stat-card"><div class="stat-icon green"><i data-lucide="check-circle"></i></div><div class="stat-value">${reconciledCount}</div><div class="stat-label">Reconciled</div></div>
        <div class="stat-card"><div class="stat-icon amber"><i data-lucide="clock"></i></div><div class="stat-value">${unreconciled.length}</div><div class="stat-label">Pending</div></div>
      </div>
      <div class="tabs">
        <button type="button" class="tab active" data-tab="list">Payments list</button>
        <button type="button" class="tab" data-tab="reconcile">Reconcile</button>
      </div>
      <div id="recon-list" class="card">
        <div class="card-header"><span class="card-title"><i data-lucide="scale"></i> Payment reconciliation</span></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Payment</th><th>Invoice</th><th>Amount</th><th>Date</th><th>Bank ref</th><th>Reconciled</th></tr></thead>
            <tbody>
              ${list.length ? list.map(p => `<tr><td>${escapeHtml(p.paymentReference)}</td><td>${escapeHtml(p.externalDocumentNo)}</td><td class="num">${formatMoney(p.paymentAmount)}</td><td>${escapeHtml(p.paymentDate)}</td><td>${escapeHtml(p.bankRef || '-')}</td><td>${p.reconciled ? '<span class="badge badge-success">Yes</span>' : '<span class="badge badge-warning">No</span>'}</td></tr>`).join('') : '<tr><td colspan="6" class="empty-state">No payments.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
      <div id="recon-form" class="card hidden">
        <div class="card-header"><span class="card-title"><i data-lucide="check-circle"></i> Mark reconciled</span></div>
        <div style="padding:20px;">
          <form id="form-reconcile" class="form-section">
            <div class="form-group">
              <label for="recon-payment">Payment *</label>
              <select id="recon-payment" name="paymentId" required>
                <option value="">Select payment...</option>
                ${unreconciled.map(p => `<option value="${p.id}">${escapeHtml(p.paymentReference)} - ${escapeHtml(p.externalDocumentNo)} - ${formatMoney(p.paymentAmount)} SAR</option>`).join('')}
              </select>
              <span class="field-error" id="form-reconcile-paymentId-error"></span>
            </div>
            <div class="form-group">
              <label for="recon-bankref">Bank reference *</label>
              <input type="text" id="recon-bankref" name="bankRef" required placeholder="BANK-REF-001" />
              <span class="field-error" id="form-reconcile-bankRef-error"></span>
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary"><i data-lucide="check" class="btn-icon"></i> Mark reconciled</button>
              <a href="#reconciliation" class="btn btn-secondary">Cancel</a>
            </div>
          </form>
        </div>
      </div>
    `;
    container.querySelectorAll('.tab').forEach(btn => {
      btn.addEventListener('click', function () {
        container.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
        this.classList.add('active');
        document.getElementById('recon-list').classList.toggle('hidden', this.getAttribute('data-tab') !== 'list');
        document.getElementById('recon-form').classList.toggle('hidden', this.getAttribute('data-tab') !== 'reconcile');
      });
    });
    document.getElementById('form-reconcile').addEventListener('submit', function (e) {
      e.preventDefault();
      clearFieldErrors(this);
      const paymentId = this.elements.paymentId.value;
      const bankRef = this.elements.bankRef.value.trim();
      if (!paymentId || !bankRef) { toast('Select payment and enter bank reference.', 'error'); return; }
      Database.setPaymentReconciled(paymentId, bankRef, (user && user.username) || 'admin');
      toast('Payment marked as reconciled.', 'success');
      navigateTo('reconciliation');
      handleRoute();
    });
    lucide.createIcons();
  }

  function renderCashFloat(_, container) {
    const today = new Date().toISOString().slice(0, 10);
    const list = Database.getCashFloat ? Database.getCashFloat({ date: today }) : [];
    const salespersons = Database.getSalespersons();
    const openFloats = list.filter(f => f.status === 'Open');
    container.innerHTML = `
      <div class="stats-grid mb-4">
        <div class="stat-card"><div class="stat-icon blue"><i data-lucide="banknote"></i></div><div class="stat-value">${list.length}</div><div class="stat-label">Float entries</div></div>
        <div class="stat-card"><div class="stat-icon amber"><i data-lucide="clock"></i></div><div class="stat-value">${openFloats.length}</div><div class="stat-label">Open today</div></div>
        <div class="stat-card"><div class="stat-icon green"><i data-lucide="lock"></i></div><div class="stat-value">${list.length - openFloats.length}</div><div class="stat-label">Closed</div></div>
      </div>
      <div class="tabs">
        <button type="button" class="tab active" data-tab="list">Float list</button>
        <button type="button" class="tab" data-tab="close">Record closing</button>
      </div>
      <div id="float-list" class="card">
        <div class="card-header"><span class="card-title"><i data-lucide="banknote"></i> Cash & float</span></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Rep</th><th>Date</th><th>Opening float</th><th>Expected cash</th><th>Closing</th><th>Status</th></tr></thead>
            <tbody>
              ${list.length ? list.map(f => `<tr><td>${escapeHtml(f.repCode)}</td><td>${escapeHtml(f.date)}</td><td class="num">${formatMoney(f.openingFloat)}</td><td class="num">${formatMoney(f.expectedCash)}</td><td class="num">${f.closingFloat != null ? formatMoney(f.closingFloat) : '-'}</td><td><span class="badge badge-${f.status === 'Open' ? 'warning' : 'success'}">${escapeHtml(f.status)}</span></td></tr>`).join('') : '<tr><td colspan="6" class="empty-state">No float data.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
      <div id="float-close" class="card hidden">
        <div class="card-header"><span class="card-title"><i data-lucide="lock"></i> Record closing</span></div>
        <div style="padding:20px;">
          <form id="form-float-close" class="form-section">
            <div class="form-group">
              <label for="float-rep">Rep *</label>
              <select id="float-rep" name="repCode" required>
                <option value="">Select rep...</option>
                ${salespersons.map(s => `<option value="${escapeHtml(s.code)}">${escapeHtml(s.name)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label for="float-date">Date</label>
              <input type="date" id="float-date" name="date" value="${today}" />
            </div>
            <div class="form-row">
              <div class="form-group">
                <label for="float-closing">Closing float (SAR) *</label>
                <input type="number" id="float-closing" name="closingFloat" required min="0" step="0.01" placeholder="0" />
                <span class="field-error" id="form-float-close-closingFloat-error"></span>
              </div>
              <div class="form-group">
                <label for="float-actual">Actual cash (SAR) *</label>
                <input type="number" id="float-actual" name="actualCash" required min="0" step="0.01" placeholder="0" />
                <span class="field-error" id="form-float-close-actualCash-error"></span>
              </div>
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary"><i data-lucide="check" class="btn-icon"></i> Save closing</button>
              <a href="#cash-float" class="btn btn-secondary">Cancel</a>
            </div>
          </form>
        </div>
      </div>
    `;
    container.querySelectorAll('.tab').forEach(btn => {
      btn.addEventListener('click', function () {
        container.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
        this.classList.add('active');
        document.getElementById('float-list').classList.toggle('hidden', this.getAttribute('data-tab') !== 'list');
        document.getElementById('float-close').classList.toggle('hidden', this.getAttribute('data-tab') !== 'close');
      });
    });
    document.getElementById('form-float-close').addEventListener('submit', function (e) {
      e.preventDefault();
      clearFieldErrors(this);
      const repCode = this.elements.repCode.value;
      const date = this.elements.date.value;
      const closingFloat = parseFloat(this.elements.closingFloat.value);
      const actualCash = parseFloat(this.elements.actualCash.value);
      if (!repCode || isNaN(closingFloat) || isNaN(actualCash)) { toast('Fill all required fields.', 'error'); return; }
      Database.updateCashFloatClosing(repCode, date, closingFloat, actualCash);
      toast('Closing recorded.', 'success');
      navigateTo('cash-float');
      handleRoute();
    });
    lucide.createIcons();
  }

  function renderProducts(params, container) {
    const list = Database.getProducts ? Database.getProducts() : [];
    const products = list;
    const editId = params.get('edit') || '';
    const product = editId ? (products.find(p => p.id === editId) || Database.getProductByItemNo(editId)) : null;
    container.innerHTML = `
      <div class="stats-grid mb-4">
        <div class="stat-card"><div class="stat-icon blue"><i data-lucide="box"></i></div><div class="stat-value">${list.length}</div><div class="stat-label">Products</div></div>
      </div>
      <div class="tabs">
        <button type="button" class="tab active" data-tab="list">List</button>
        <button type="button" class="tab" data-tab="add">Add product</button>
      </div>
      <div id="prod-list" class="card">
        <div class="card-header"><span class="card-title"><i data-lucide="box"></i> Product catalog</span></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Item no</th><th>Description</th><th>UoM</th><th>Category</th><th></th></tr></thead>
            <tbody>
              ${list.length ? list.map(p => `<tr><td>${escapeHtml(p.itemNo)}</td><td>${escapeHtml(p.description)}</td><td>${escapeHtml(p.unitOfMeasureCode)}</td><td>${escapeHtml(p.category || '-')}</td><td><button type="button" class="btn btn-secondary btn-sm prod-edit" data-id="${p.id}">Edit</button></td></tr>`).join('') : '<tr><td colspan="5" class="empty-state">No products.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
      <div id="prod-add" class="card hidden">
        <div class="card-header"><span class="card-title"><i data-lucide="plus"></i> ${product ? 'Edit product' : 'Add product'}</span></div>
        <div style="padding:20px;">
          <form id="form-product" class="form-section">
            <input type="hidden" name="id" value="${product ? product.id : ''}" />
            <div class="form-row">
              <div class="form-group">
                <label for="prod-itemNo">Item no</label>
                <input type="text" id="prod-itemNo" name="itemNo" value="${escapeHtml(product ? product.itemNo : '')}" placeholder="ITEM-A" ${product ? 'readonly' : ''} />
              </div>
              <div class="form-group">
                <label for="prod-description">Description *</label>
                <input type="text" id="prod-description" name="description" required value="${escapeHtml(product ? product.description : '')}" />
                <span class="field-error" id="form-product-description-error"></span>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label for="prod-uom">UoM</label>
                <input type="text" id="prod-uom" name="unitOfMeasureCode" value="${escapeHtml(product ? product.unitOfMeasureCode : 'PCS')}" />
              </div>
              <div class="form-group">
                <label for="prod-category">Category</label>
                <input type="text" id="prod-category" name="category" value="${escapeHtml(product ? product.category : '')}" placeholder="Beverage" />
              </div>
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary"><i data-lucide="check" class="btn-icon"></i> ${product ? 'Update' : 'Save'}</button>
              <a href="#products" class="btn btn-secondary">Cancel</a>
            </div>
          </form>
        </div>
      </div>
    `;
    container.querySelectorAll('.tab').forEach(btn => {
      btn.addEventListener('click', function () {
        container.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
        this.classList.add('active');
        document.getElementById('prod-list').classList.toggle('hidden', this.getAttribute('data-tab') !== 'list');
        document.getElementById('prod-add').classList.toggle('hidden', this.getAttribute('data-tab') !== 'add');
      });
    });
    if (editId && product) container.querySelector('[data-tab="add"]').click();
    container.querySelectorAll('.prod-edit').forEach(btn => {
      btn.addEventListener('click', function () { navigateTo('products', { edit: this.getAttribute('data-id') }); handleRoute(); });
    });
    document.getElementById('form-product').addEventListener('submit', function (e) {
      e.preventDefault();
      clearFieldErrors(this);
      const id = this.elements.id.value;
      const description = this.elements.description.value.trim();
      if (!description) { toast('Description is required.', 'error'); return; }
      if (id) {
        Database.updateProduct(id, { description: description, unitOfMeasureCode: this.elements.unitOfMeasureCode.value, category: this.elements.category.value });
        toast('Product updated.', 'success');
      } else {
        Database.addProduct({ itemNo: this.elements.itemNo.value.trim() || undefined, description, unitOfMeasureCode: this.elements.unitOfMeasureCode.value || 'PCS', category: this.elements.category.value });
        toast('Product added.', 'success');
      }
      navigateTo('products');
      handleRoute();
    });
    lucide.createIcons();
  }

  function renderPricing(params, container) {
    const list = Database.getCustomerPricing ? Database.getCustomerPricing() : [];
    const customers = Database.getCustomers();
    const products = Database.getProducts ? Database.getProducts() : [];
    const editId = params.get('edit') || '';
    const priceRow = editId ? list.find(p => p.id === editId) : null;
    container.innerHTML = `
      <div class="stats-grid mb-4">
        <div class="stat-card"><div class="stat-icon blue"><i data-lucide="tag"></i></div><div class="stat-value">${list.length}</div><div class="stat-label">Price rules</div></div>
      </div>
      <div class="tabs">
        <button type="button" class="tab active" data-tab="list">List</button>
        <button type="button" class="tab" data-tab="add">Add price</button>
      </div>
      <div id="price-list" class="card">
        <div class="card-header"><span class="card-title"><i data-lucide="tag"></i> Customer-specific pricing</span></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Customer</th><th>Item</th><th>Price (SAR)</th><th>Effective from</th><th></th></tr></thead>
            <tbody>
              ${list.length ? list.map(p => `<tr><td>${escapeHtml(p.customerNo)}</td><td>${escapeHtml(p.itemNo)}</td><td class="num">${formatMoney(p.price)}</td><td>${escapeHtml(p.effectiveFrom)}</td><td><button type="button" class="btn btn-secondary btn-sm price-edit" data-id="${p.id}">Edit</button></td></tr>`).join('') : '<tr><td colspan="5" class="empty-state">No customer pricing.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
      <div id="price-add" class="card hidden">
        <div class="card-header"><span class="card-title"><i data-lucide="plus"></i> ${priceRow ? 'Edit price' : 'Add price'}</span></div>
        <div style="padding:20px;">
          <form id="form-pricing" class="form-section">
            <input type="hidden" name="id" value="${priceRow ? priceRow.id : ''}" />
            <div class="form-row">
              <div class="form-group">
                <label for="price-customer">Customer *</label>
                <select id="price-customer" name="customerNo" required>${customers.map(c => `<option value="${escapeHtml(c.no)}" ${priceRow && priceRow.customerNo === c.no ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('')}</select>
              </div>
              <div class="form-group">
                <label for="price-item">Item *</label>
                <select id="price-item" name="itemNo" required>${products.map(pr => `<option value="${escapeHtml(pr.itemNo)}" ${priceRow && priceRow.itemNo === pr.itemNo ? 'selected' : ''}>${escapeHtml(pr.itemNo)} - ${escapeHtml(pr.description)}</option>`).join('')}</select>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label for="price-amount">Price (SAR) *</label>
                <input type="number" id="price-amount" name="price" required min="0" step="0.01" value="${priceRow ? priceRow.price : ''}" />
                <span class="field-error" id="form-pricing-price-error"></span>
              </div>
              <div class="form-group">
                <label for="price-from">Effective from</label>
                <input type="date" id="price-from" name="effectiveFrom" value="${priceRow ? priceRow.effectiveFrom : new Date().toISOString().slice(0, 10)}" />
              </div>
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary"><i data-lucide="check" class="btn-icon"></i> ${priceRow ? 'Update' : 'Save'}</button>
              <a href="#pricing" class="btn btn-secondary">Cancel</a>
            </div>
          </form>
        </div>
      </div>
    `;
    container.querySelectorAll('.tab').forEach(btn => {
      btn.addEventListener('click', function () {
        container.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
        this.classList.add('active');
        document.getElementById('price-list').classList.toggle('hidden', this.getAttribute('data-tab') !== 'list');
        document.getElementById('price-add').classList.toggle('hidden', this.getAttribute('data-tab') !== 'add');
      });
    });
    if (editId && priceRow) container.querySelector('[data-tab="add"]').click();
    container.querySelectorAll('.price-edit').forEach(btn => {
      btn.addEventListener('click', function () { navigateTo('pricing', { edit: this.getAttribute('data-id') }); handleRoute(); });
    });
    document.getElementById('form-pricing').addEventListener('submit', function (e) {
      e.preventDefault();
      clearFieldErrors(this);
      const id = this.elements.id.value;
      const price = parseFloat(this.elements.price.value);
      if (isNaN(price) || price < 0) { toast('Valid price is required.', 'error'); return; }
      if (id) {
        Database.updateCustomerPricing(id, { price, effectiveFrom: this.elements.effectiveFrom.value });
        toast('Price updated.', 'success');
      } else {
        Database.addCustomerPricing({ customerNo: this.elements.customerNo.value, itemNo: this.elements.itemNo.value, price, effectiveFrom: this.elements.effectiveFrom.value });
        toast('Price added.', 'success');
      }
      navigateTo('pricing');
      handleRoute();
    });
    lucide.createIcons();
  }

  function renderPromotions(params, container) {
    const list = Database.getPromotions ? Database.getPromotions() : [];
    const editId = params.get('edit') || '';
    const prom = editId ? list.find(p => p.id === editId) : null;
    const activeCount = list.filter(p => (p.status || '') === 'Active').length;
    container.innerHTML = `
      <div class="stats-grid mb-4">
        <div class="stat-card"><div class="stat-icon blue"><i data-lucide="gift"></i></div><div class="stat-value">${list.length}</div><div class="stat-label">Promotions</div></div>
        <div class="stat-card"><div class="stat-icon green"><i data-lucide="check-circle"></i></div><div class="stat-value">${activeCount}</div><div class="stat-label">Active</div></div>
      </div>
      <div class="tabs">
        <button type="button" class="tab active" data-tab="list">List</button>
        <button type="button" class="tab" data-tab="add">Add promotion</button>
      </div>
      <div id="promo-list" class="card">
        <div class="card-header"><span class="card-title"><i data-lucide="gift"></i> Promotions</span></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Code</th><th>Name</th><th>Type</th><th>Value</th><th>Period</th><th>Status</th><th></th></tr></thead>
            <tbody>
              ${list.length ? list.map(p => `<tr><td>${escapeHtml(p.code)}</td><td>${escapeHtml(p.name)}</td><td>${escapeHtml(p.type)}</td><td class="num">${p.value}%</td><td>${escapeHtml(p.startDate)} - ${escapeHtml(p.endDate)}</td><td><span class="badge badge-success">${escapeHtml(p.status)}</span></td><td><button type="button" class="btn btn-secondary btn-sm promo-edit" data-id="${p.id}">Edit</button></td></tr>`).join('') : '<tr><td colspan="7" class="empty-state">No promotions.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
      <div id="promo-add" class="card hidden">
        <div class="card-header"><span class="card-title"><i data-lucide="plus"></i> ${prom ? 'Edit promotion' : 'Add promotion'}</span></div>
        <div style="padding:20px;">
          <form id="form-promo" class="form-section">
            <input type="hidden" name="id" value="${prom ? prom.id : ''}" />
            <div class="form-row">
              <div class="form-group">
                <label for="promo-code">Code</label>
                <input type="text" id="promo-code" name="code" value="${escapeHtml(prom ? prom.code : '')}" ${prom ? 'readonly' : ''} />
              </div>
              <div class="form-group">
                <label for="promo-name">Name *</label>
                <input type="text" id="promo-name" name="name" required value="${escapeHtml(prom ? prom.name : '')}" />
                <span class="field-error" id="form-promo-name-error"></span>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label for="promo-value">Value (%) *</label>
                <input type="number" id="promo-value" name="value" required min="0" value="${prom ? prom.value : ''}" />
              </div>
              <div class="form-group">
                <label for="promo-start">Start date</label>
                <input type="date" id="promo-start" name="startDate" value="${prom ? prom.startDate : new Date().toISOString().slice(0, 10)}" />
              </div>
              <div class="form-group">
                <label for="promo-end">End date</label>
                <input type="date" id="promo-end" name="endDate" value="${prom ? prom.endDate : ''}" />
              </div>
            </div>
            <div class="form-group">
              <label for="promo-status">Status</label>
              <select id="promo-status" name="status"><option value="Active" ${prom && prom.status === 'Active' ? 'selected' : ''}>Active</option><option value="Inactive" ${prom && prom.status === 'Inactive' ? 'selected' : ''}>Inactive</option></select>
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary"><i data-lucide="check" class="btn-icon"></i> ${prom ? 'Update' : 'Save'}</button>
              <a href="#promotions" class="btn btn-secondary">Cancel</a>
            </div>
          </form>
        </div>
      </div>
    `;
    container.querySelectorAll('.tab').forEach(btn => {
      btn.addEventListener('click', function () {
        container.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
        this.classList.add('active');
        document.getElementById('promo-list').classList.toggle('hidden', this.getAttribute('data-tab') !== 'list');
        document.getElementById('promo-add').classList.toggle('hidden', this.getAttribute('data-tab') !== 'add');
      });
    });
    if (editId && prom) container.querySelector('[data-tab="add"]').click();
    container.querySelectorAll('.promo-edit').forEach(btn => {
      btn.addEventListener('click', function () { navigateTo('promotions', { edit: this.getAttribute('data-id') }); handleRoute(); });
    });
    document.getElementById('form-promo').addEventListener('submit', function (e) {
      e.preventDefault();
      clearFieldErrors(this);
      const id = this.elements.id.value;
      const name = this.elements.name.value.trim();
      if (!name) { toast('Name is required.', 'error'); return; }
      if (id) {
        Database.updatePromotion(id, { name, value: this.elements.value.value, startDate: this.elements.startDate.value, endDate: this.elements.endDate.value, status: this.elements.status.value });
        toast('Promotion updated.', 'success');
      } else {
        Database.addPromotion({ code: this.elements.code.value.trim() || undefined, name, type: 'Discount', value: parseFloat(this.elements.value.value) || 0, startDate: this.elements.startDate.value, endDate: this.elements.endDate.value, status: this.elements.status.value });
        toast('Promotion added.', 'success');
      }
      navigateTo('promotions');
      handleRoute();
    });
    lucide.createIcons();
  }

  function renderInventory(params, container) {
    const inv = Database.getInventory();
    const returns = Database.getReturnsDamages ? Database.getReturnsDamages() : [];
    const stockCounts = Database.getStockCounts();
    const lostSales = Database.getLostSales ? Database.getLostSales() : [];
    const vanLoadings = Database.getTransfersInToVan ? Database.getTransfersInToVan() : [];
    const locations = [...new Set(inv.map(i => i.locationCode))];
    const editReturnId = params.get('editReturn') || '';
    const returnEdit = editReturnId && Database.getReturnDamageById ? Database.getReturnDamageById(editReturnId) : null;
    container.innerHTML = `
      <div class="stats-grid mb-4">
        <div class="stat-card"><div class="stat-icon blue"><i data-lucide="warehouse"></i></div><div class="stat-value">${locations.length}</div><div class="stat-label">Locations</div></div>
        <div class="stat-card"><div class="stat-icon green"><i data-lucide="truck"></i></div><div class="stat-value">${vanLoadings.length}</div><div class="stat-label">Load to van</div></div>
        <div class="stat-card"><div class="stat-icon amber"><i data-lucide="rotate-ccw"></i></div><div class="stat-value">${returns.length}</div><div class="stat-label">Returns & damage</div></div>
        <div class="stat-card"><div class="stat-icon purple"><i data-lucide="clipboard-check"></i></div><div class="stat-value">${stockCounts.length}</div><div class="stat-label">Stock counts</div></div>
        <div class="stat-card"><div class="stat-icon amber"><i data-lucide="trending-down"></i></div><div class="stat-value">${lostSales.length}</div><div class="stat-label">Lost sales</div></div>
      </div>
      <div class="tabs">
        <button type="button" class="tab active" data-tab="stock">Multi-location stock</button>
        <button type="button" class="tab" data-tab="vanload">Load to van</button>
        <button type="button" class="tab" data-tab="returns">Returns & damage</button>
        <button type="button" class="tab" data-tab="return-add">Add return / damage</button>
        <button type="button" class="tab" data-tab="count">Stock count</button>
        <button type="button" class="tab" data-tab="lost">Lost sales</button>
        ${returnEdit ? '<button type="button" class="tab" data-tab="return-edit">Edit return</button>' : ''}
      </div>
      <div id="inv-stock" class="card">
        <div class="card-header"><span class="card-title"><i data-lucide="warehouse"></i> Stock by location</span></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Item</th><th>Location</th><th>Quantity</th><th>UoM</th></tr></thead>
            <tbody>
              ${inv.length ? inv.map(i => `<tr><td>${escapeHtml(i.itemNo)}</td><td>${escapeHtml(i.locationCode)}</td><td class="num">${i.remainingQuantity}</td><td>${escapeHtml(i.unitOfMeasureCode)}</td></tr>`).join('') : '<tr><td colspan="4" class="empty-state">No inventory.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
      <div id="inv-vanload" class="card hidden">
        <div class="card-header"><span class="card-title"><i data-lucide="truck"></i> Load to van (against orders)</span></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Document</th><th>Order</th><th>From → To</th><th>Item</th><th>Qty</th><th>Received</th><th>Status</th></tr></thead>
            <tbody>
              ${vanLoadings.length ? vanLoadings.map(v => `<tr><td>${escapeHtml(v.documentNo)}</td><td>${escapeHtml(v.orderNo || '—')}</td><td>${escapeHtml(v.transferFromCode)} → ${escapeHtml(v.transferToCode)}</td><td>${escapeHtml(v.itemNo)}</td><td class="num">${v.quantity}</td><td class="num">${v.receivedQty ?? 0}</td><td><span class="badge badge-${v.status === 'Received' ? 'success' : v.status === 'Partial' ? 'warning' : 'secondary'}">${escapeHtml(v.status)}</span></td></tr>`).join('') : '<tr><td colspan="7" class="empty-state">No van loadings.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
      <div id="inv-returns" class="card hidden">
        <div class="card-header"><span class="card-title"><i data-lucide="rotate-ccw"></i> Returns & damage</span></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Date</th><th>Type</th><th>Customer</th><th>Item</th><th>Qty</th><th>Reason</th><th>Order</th><th>Status</th><th></th></tr></thead>
            <tbody>
              ${returns.length ? returns.map(r => {
                const status = r.status || 'Pending';
                const badgeClass = status === 'Processed' ? 'badge-success' : status === 'Pending' ? 'badge-warning' : 'badge-neutral';
                const typeLabel = r.type || (r.reason === 'Damaged' || r.reason === 'Expired' || r.reason === 'Defective' ? 'Damage' : 'Return');
                return `<tr><td>${escapeHtml(r.date)}</td><td>${escapeHtml(typeLabel)}</td><td>${escapeHtml(r.customerNo)}</td><td>${escapeHtml(r.itemNo)}</td><td class="num">${r.quantity}</td><td>${escapeHtml(r.reason)}</td><td>${escapeHtml(r.orderNo || '—')}</td><td><span class="badge ${badgeClass}">${escapeHtml(status)}</span></td><td><a href="#inventory?editReturn=${encodeURIComponent(r.id)}" class="btn btn-secondary btn-sm">Edit</a></td></tr>`;
              }).join('') : '<tr><td colspan="9" class="empty-state">No returns.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
      <div id="inv-return-add" class="card hidden">
        <div class="card-header"><span class="card-title"><i data-lucide="plus"></i> Add return / damage</span></div>
        <div style="padding:20px;">
          <form id="form-return-damage" class="form-section" novalidate>
            <div class="form-grid-2">
              <div class="form-group">
                <label for="ret-type">Type *</label>
                <select id="ret-type" name="type" required>
                  <option value="Return">Return</option>
                  <option value="Damage">Damage</option>
                </select>
                <span class="field-error"></span>
              </div>
              <div class="form-group">
                <label for="ret-date">Date *</label>
                <input type="date" id="ret-date" name="date" required value="${new Date().toISOString().slice(0, 10)}" />
                <span class="field-error"></span>
              </div>
              <div class="form-group">
                <label for="ret-customer">Customer *</label>
                <select id="ret-customer" name="customerNo" required>
                  <option value="">Select customer...</option>
                  ${(Database.getCustomers ? Database.getCustomers() : []).map(c => `<option value="${escapeHtml(c.no)}">${escapeHtml(c.name)} (${escapeHtml(c.no)})</option>`).join('')}
                </select>
                <span class="field-error"></span>
              </div>
              <div class="form-group">
                <label for="ret-item">Item *</label>
                <select id="ret-item" name="itemNo" required>
                  <option value="">Select item...</option>
                  ${(Database.getProducts ? Database.getProducts() : []).map(p => `<option value="${escapeHtml(p.itemNo)}">${escapeHtml(p.itemNo)} – ${escapeHtml(p.description)}</option>`).join('')}
                </select>
                <span class="field-error"></span>
              </div>
              <div class="form-group">
                <label for="ret-qty">Quantity *</label>
                <input type="number" id="ret-qty" name="quantity" required min="1" value="1" />
                <span class="field-error"></span>
              </div>
              <div class="form-group">
                <label for="ret-reason">Reason *</label>
                <select id="ret-reason" name="reason" required>
                  <option value="">Select reason...</option>
                  <option value="Damaged">Damaged</option>
                  <option value="Wrong product">Wrong product</option>
                  <option value="Expired">Expired</option>
                  <option value="Customer return">Customer return</option>
                  <option value="Defective">Defective</option>
                  <option value="Other">Other</option>
                </select>
                <span class="field-error"></span>
              </div>
              <div class="form-group">
                <label for="ret-order">Order No (optional)</label>
                <input type="text" id="ret-order" name="orderNo" placeholder="SO-1001" />
              </div>
              <div class="form-group">
                <label for="ret-status">Status</label>
                <select id="ret-status" name="status">
                  <option value="Pending">Pending</option>
                  <option value="Processed">Processed</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </div>
            </div>
            <div class="form-group">
              <label for="ret-notes">Notes</label>
              <textarea id="ret-notes" name="notes" rows="3" placeholder="Additional details..."></textarea>
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary"><i data-lucide="check" class="btn-icon"></i> Save</button>
              <a href="#inventory" class="btn btn-secondary">Cancel</a>
            </div>
          </form>
        </div>
      </div>
      ${returnEdit ? `
      <div id="inv-return-edit" class="card hidden">
        <div class="card-header"><span class="card-title"><i data-lucide="edit"></i> Edit return / damage</span></div>
        <div style="padding:20px;">
          <form id="form-return-damage-edit" class="form-section" novalidate>
            <input type="hidden" name="id" value="${escapeHtml(returnEdit.id)}" />
            <div class="form-grid-2">
              <div class="form-group">
                <label for="ret-edit-type">Type *</label>
                <select id="ret-edit-type" name="type" required>
                  <option value="Return" ${(returnEdit.type || 'Return') === 'Return' ? 'selected' : ''}>Return</option>
                  <option value="Damage" ${returnEdit.type === 'Damage' ? 'selected' : ''}>Damage</option>
                </select>
                <span class="field-error"></span>
              </div>
              <div class="form-group">
                <label for="ret-edit-date">Date *</label>
                <input type="date" id="ret-edit-date" name="date" required value="${escapeHtml(returnEdit.date || new Date().toISOString().slice(0, 10))}" />
                <span class="field-error"></span>
              </div>
              <div class="form-group">
                <label for="ret-edit-customer">Customer *</label>
                <select id="ret-edit-customer" name="customerNo" required>
                  <option value="">Select customer...</option>
                  ${(Database.getCustomers ? Database.getCustomers() : []).map(c => `<option value="${escapeHtml(c.no)}" ${returnEdit.customerNo === c.no ? 'selected' : ''}>${escapeHtml(c.name)} (${escapeHtml(c.no)})</option>`).join('')}
                </select>
                <span class="field-error"></span>
              </div>
              <div class="form-group">
                <label for="ret-edit-item">Item *</label>
                <select id="ret-edit-item" name="itemNo" required>
                  <option value="">Select item...</option>
                  ${(Database.getProducts ? Database.getProducts() : []).map(p => `<option value="${escapeHtml(p.itemNo)}" ${returnEdit.itemNo === p.itemNo ? 'selected' : ''}>${escapeHtml(p.itemNo)} – ${escapeHtml(p.description)}</option>`).join('')}
                </select>
                <span class="field-error"></span>
              </div>
              <div class="form-group">
                <label for="ret-edit-qty">Quantity *</label>
                <input type="number" id="ret-edit-qty" name="quantity" required min="1" value="${escapeHtml(returnEdit.quantity || 1)}" />
                <span class="field-error"></span>
              </div>
              <div class="form-group">
                <label for="ret-edit-reason">Reason *</label>
                <select id="ret-edit-reason" name="reason" required>
                  <option value="">Select reason...</option>
                  <option value="Damaged" ${returnEdit.reason === 'Damaged' ? 'selected' : ''}>Damaged</option>
                  <option value="Wrong product" ${returnEdit.reason === 'Wrong product' ? 'selected' : ''}>Wrong product</option>
                  <option value="Expired" ${returnEdit.reason === 'Expired' ? 'selected' : ''}>Expired</option>
                  <option value="Customer return" ${returnEdit.reason === 'Customer return' ? 'selected' : ''}>Customer return</option>
                  <option value="Defective" ${returnEdit.reason === 'Defective' ? 'selected' : ''}>Defective</option>
                  <option value="Other" ${returnEdit.reason === 'Other' ? 'selected' : ''}>Other</option>
                </select>
                <span class="field-error"></span>
              </div>
              <div class="form-group">
                <label for="ret-edit-order">Order No (optional)</label>
                <input type="text" id="ret-edit-order" name="orderNo" value="${escapeHtml(returnEdit.orderNo || '')}" placeholder="SO-1001" />
              </div>
              <div class="form-group">
                <label for="ret-edit-status">Status</label>
                <select id="ret-edit-status" name="status">
                  <option value="Pending" ${(returnEdit.status || 'Pending') === 'Pending' ? 'selected' : ''}>Pending</option>
                  <option value="Processed" ${returnEdit.status === 'Processed' ? 'selected' : ''}>Processed</option>
                  <option value="Rejected" ${returnEdit.status === 'Rejected' ? 'selected' : ''}>Rejected</option>
                </select>
              </div>
            </div>
            <div class="form-group">
              <label for="ret-edit-notes">Notes</label>
              <textarea id="ret-edit-notes" name="notes" rows="3" placeholder="Additional details...">${escapeHtml(returnEdit.notes || '')}</textarea>
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary"><i data-lucide="check" class="btn-icon"></i> Update</button>
              <a href="#inventory" class="btn btn-secondary">Cancel</a>
            </div>
          </form>
        </div>
      </div>
      ` : ''}
      <div id="inv-count" class="card hidden">
        <div class="card-header"><span class="card-title"><i data-lucide="clipboard-check"></i> Stock counts</span></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Doc</th><th>Date</th><th>Inspector</th><th>Location</th><th>Status</th></tr></thead>
            <tbody>
              ${stockCounts.length ? stockCounts.map(s => `<tr><td>${escapeHtml(s.docNumber)}</td><td>${escapeHtml(s.createDate)}</td><td>${escapeHtml(s.inspector)}</td><td>${escapeHtml(s.location)}</td><td><span class="badge badge-warning">${escapeHtml(s.status)}</span></td></tr>`).join('') : '<tr><td colspan="5" class="empty-state">No stock counts.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
      <div id="inv-lost" class="card hidden">
        <div class="card-header"><span class="card-title"><i data-lucide="trending-down"></i> Lost sales</span></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Date</th><th>Rep</th><th>Customer</th><th>Item</th><th>Qty</th><th>Reason</th></tr></thead>
            <tbody>
              ${lostSales.length ? lostSales.map(l => `<tr><td>${escapeHtml(l.date)}</td><td>${escapeHtml(l.repCode)}</td><td>${escapeHtml(l.customerNo)}</td><td>${escapeHtml(l.itemNo)}</td><td class="num">${l.quantity}</td><td>${escapeHtml(l.reason)}</td></tr>`).join('') : '<tr><td colspan="6" class="empty-state">No lost sales.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    `;
    container.querySelectorAll('.tab').forEach(btn => {
      btn.addEventListener('click', function () {
        container.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
        this.classList.add('active');
        const tab = this.getAttribute('data-tab');
        const tabMap = {
          'stock': 'inv-stock',
          'vanload': 'inv-vanload',
          'returns': 'inv-returns',
          'return-add': 'inv-return-add',
          'return-edit': 'inv-return-edit',
          'count': 'inv-count',
          'lost': 'inv-lost'
        };
        Object.keys(tabMap).forEach(key => {
          const el = document.getElementById(tabMap[key]);
          if (el) el.classList.toggle('hidden', tab !== key);
        });
      });
    });
    
    // Handle return edit tab display
    if (returnEdit) {
      const returnsCard = container.querySelector('#inv-returns');
      const editCard = container.querySelector('#inv-return-edit');
      const returnsTab = container.querySelector('.tab[data-tab="returns"]');
      const editTab = container.querySelector('.tab[data-tab="return-edit"]');
      if (returnsCard) returnsCard.classList.add('hidden');
      if (editCard) editCard.classList.remove('hidden');
      if (returnsTab) returnsTab.classList.remove('active');
      if (editTab) editTab.classList.add('active');
    }
    
    // Handle add return form submission
    const formReturnAdd = container.querySelector('#form-return-damage');
    if (formReturnAdd) {
      formReturnAdd.addEventListener('submit', function (e) {
        e.preventDefault();
        clearFieldErrors(this);
        const rules = {
          date: [validators.required],
          customerNo: [validators.required],
          itemNo: [validators.required],
          quantity: [validators.required],
          reason: [validators.required]
        };
        const result = validateForm(this, rules);
        if (!result.valid) return;
        
        const data = {
          type: this.elements.type.value || 'Return',
          date: this.elements.date.value,
          customerNo: this.elements.customerNo.value,
          itemNo: this.elements.itemNo.value,
          quantity: this.elements.quantity.value,
          reason: this.elements.reason.value,
          orderNo: this.elements.orderNo.value || null,
          status: this.elements.status.value || 'Pending',
          notes: this.elements.notes.value || ''
        };
        
        if (Database.addReturnDamage) {
          Database.addReturnDamage(data);
          toast('Return/damage record added.', 'success');
          navigateTo('inventory');
          handleRoute();
        } else {
          toast('Add return function not available.', 'error');
        }
      });
    }
    
    // Handle edit return form submission
    const formReturnEdit = container.querySelector('#form-return-damage-edit');
    if (formReturnEdit) {
      formReturnEdit.addEventListener('submit', function (e) {
        e.preventDefault();
        clearFieldErrors(this);
        const rules = {
          date: [validators.required],
          customerNo: [validators.required],
          itemNo: [validators.required],
          quantity: [validators.required],
          reason: [validators.required]
        };
        const result = validateForm(this, rules);
        if (!result.valid) return;
        
        const id = this.querySelector('input[name="id"]').value;
        const data = {
          type: this.elements.type.value || 'Return',
          date: this.elements.date.value,
          customerNo: this.elements.customerNo.value,
          itemNo: this.elements.itemNo.value,
          quantity: this.elements.quantity.value,
          reason: this.elements.reason.value,
          orderNo: this.elements.orderNo.value || null,
          status: this.elements.status.value || 'Pending',
          notes: this.elements.notes.value || ''
        };
        
        if (Database.updateReturnDamage) {
          Database.updateReturnDamage(id, data);
          toast('Return/damage record updated.', 'success');
          navigateTo('inventory');
          handleRoute();
        } else {
          toast('Update return function not available.', 'error');
        }
      });
    }
    
    lucide.createIcons();
  }

  function renderCustomersApprovals(_, container) {
    const list = Database.getNewAccountApprovals ? Database.getNewAccountApprovals() : [];
    const pending = list.filter(a => (a.status || '') === 'Pending');
    container.innerHTML = `
      <div class="stats-grid mb-4">
        <div class="stat-card"><div class="stat-icon blue"><i data-lucide="user-plus"></i></div><div class="stat-value">${list.length}</div><div class="stat-label">Approval requests</div></div>
        <div class="stat-card"><div class="stat-icon amber"><i data-lucide="clock"></i></div><div class="stat-value">${pending.length}</div><div class="stat-label">Pending</div></div>
      </div>
      <div class="card">
        <div class="card-header"><span class="card-title"><i data-lucide="user-plus"></i> New account approval</span></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Name</th><th>Phone</th><th>Post code</th><th>Submitted by</th><th>Date</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              ${list.length ? list.map(a => `<tr><td>${escapeHtml(a.name)}</td><td>${escapeHtml(a.phoneNo)}</td><td>${escapeHtml(a.postCode)}</td><td>${escapeHtml(a.submittedBy)}</td><td>${escapeHtml(a.submittedAt)}</td><td><span class="badge badge-${a.status === 'Pending' ? 'warning' : a.status === 'Approved' ? 'success' : 'danger'}">${escapeHtml(a.status)}</span></td><td>${a.status === 'Pending' ? `<button type="button" class="btn btn-success btn-sm approve-btn" data-id="${a.id}" data-ok="1">Approve</button> <button type="button" class="btn btn-danger btn-sm approve-btn" data-id="${a.id}" data-ok="0">Reject</button>` : '-'}</td></tr>`).join('') : '<tr><td colspan="7" class="empty-state">No pending approvals.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    `;
    container.querySelectorAll('.approve-btn').forEach(btn => {
      btn.addEventListener('click', function () {
        const id = this.getAttribute('data-id');
        const ok = this.getAttribute('data-ok') === '1';
        Database.approveNewAccount(id, ok);
        toast(ok ? 'Account approved.' : 'Account rejected.', 'success');
        handleRoute();
      });
    });
    lucide.createIcons();
  }

  function renderVisitPlans(params, container) {
    const list = Database.getVisitPlans ? Database.getVisitPlans() : [];
    const customers = Database.getCustomers();
    const editCustomerNo = params.get('edit') || '';
    const plan = editCustomerNo ? list.find(v => v.customerNo === editCustomerNo) : null;
    container.innerHTML = `
      <div class="stats-grid mb-4">
        <div class="stat-card"><div class="stat-icon blue"><i data-lucide="calendar-check"></i></div><div class="stat-value">${list.length}</div><div class="stat-label">Visit plans</div></div>
        <div class="stat-card"><div class="stat-icon green"><i data-lucide="users"></i></div><div class="stat-value">${customers.length}</div><div class="stat-label">Customers</div></div>
      </div>
      <div class="tabs">
        <button type="button" class="tab active" data-tab="list">List</button>
        <button type="button" class="tab" data-tab="add">Add / Edit plan</button>
      </div>
      <div id="vp-list" class="card">
        <div class="card-header"><span class="card-title"><i data-lucide="calendar-check"></i> Visit plans</span></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Customer</th><th>Frequency</th><th>Last visit</th><th>Next due</th><th></th></tr></thead>
            <tbody>
              ${list.length ? list.map(v => {
                const c = customers.find(cu => cu.no === v.customerNo);
                return `<tr><td>${escapeHtml((c && c.name) || v.customerNo)}</td><td>${escapeHtml(v.frequency)} ${escapeHtml((v.unit || '').replace('_', ' '))}</td><td>${escapeHtml(v.lastVisit)}</td><td>${escapeHtml(v.nextDue)}</td><td><button type="button" class="btn btn-secondary btn-sm vp-edit" data-customer="${escapeHtml(v.customerNo)}">Edit</button></td></tr>`;
              }).join('') : '<tr><td colspan="5" class="empty-state">No visit plans.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
      <div id="vp-add" class="card hidden">
        <div class="card-header"><span class="card-title"><i data-lucide="plus"></i> ${plan ? 'Edit visit plan' : 'Add visit plan'}</span></div>
        <div style="padding:20px;">
          <form id="form-visit-plan" class="form-section">
            <div class="form-group">
              <label for="vp-customer">Customer *</label>
              <select id="vp-customer" name="customerNo" required ${plan ? 'disabled' : ''}>
                <option value="">Select customer...</option>
                ${customers.map(c => `<option value="${escapeHtml(c.no)}" ${plan && plan.customerNo === c.no ? 'selected' : ''}>${escapeHtml(c.name)} (${escapeHtml(c.no)})</option>`).join('')}
              </select>
              ${plan ? '<input type="hidden" name="customerNo" value="' + escapeHtml(plan.customerNo) + '" />' : ''}
              <span class="field-error" id="form-visit-plan-customerNo-error"></span>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label for="vp-frequency">Frequency (e.g. visits per period) *</label>
                <input type="number" id="vp-frequency" name="frequency" required min="1" value="${plan ? plan.frequency : '1'}" placeholder="2" />
                <span class="field-error" id="form-visit-plan-frequency-error"></span>
              </div>
              <div class="form-group">
                <label for="vp-unit">Unit</label>
                <select id="vp-unit" name="unit"><option value="per_week" ${plan && plan.unit === 'per_week' ? 'selected' : ''}>per week</option><option value="per_month" ${plan && plan.unit === 'per_month' ? 'selected' : ''}>per month</option></select>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label for="vp-last">Last visit</label>
                <input type="date" id="vp-last" name="lastVisit" value="${plan ? plan.lastVisit : new Date().toISOString().slice(0, 10)}" />
              </div>
              <div class="form-group">
                <label for="vp-next">Next due</label>
                <input type="date" id="vp-next" name="nextDue" value="${plan ? plan.nextDue : ''}" />
              </div>
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary"><i data-lucide="check" class="btn-icon"></i> ${plan ? 'Update' : 'Save'}</button>
              <a href="#visit-plans" class="btn btn-secondary">Cancel</a>
            </div>
          </form>
        </div>
      </div>
    `;
    container.querySelectorAll('.tab').forEach(btn => {
      btn.addEventListener('click', function () {
        container.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
        this.classList.add('active');
        document.getElementById('vp-list').classList.toggle('hidden', this.getAttribute('data-tab') !== 'list');
        document.getElementById('vp-add').classList.toggle('hidden', this.getAttribute('data-tab') !== 'add');
      });
    });
    if (editCustomerNo && plan) container.querySelector('[data-tab="add"]').click();
    container.querySelectorAll('.vp-edit').forEach(btn => {
      btn.addEventListener('click', function () { navigateTo('visit-plans', { edit: this.getAttribute('data-customer') }); handleRoute(); });
    });
    document.getElementById('form-visit-plan').addEventListener('submit', function (e) {
      e.preventDefault();
      clearFieldErrors(this);
      const customerNo = (this.querySelector('input[name="customerNo"]') && this.querySelector('input[name="customerNo"]').value) || this.elements.customerNo.value;
      const frequency = this.elements.frequency.value;
      const unit = this.elements.unit.value;
      const lastVisit = this.elements.lastVisit.value;
      const nextDue = this.elements.nextDue.value;
      if (!customerNo || !frequency) { toast('Customer and frequency are required.', 'error'); return; }
      if (plan) {
        Database.updateVisitPlan(customerNo, { frequency, unit, lastVisit, nextDue });
        toast('Visit plan updated.', 'success');
      } else {
        const added = Database.addVisitPlan({ customerNo, frequency, unit, lastVisit, nextDue });
        if (!added) toast('A plan already exists for this customer. Edit it instead.', 'error');
        else toast('Visit plan added.', 'success');
      }
      navigateTo('visit-plans');
      handleRoute();
    });
    lucide.createIcons();
  }

  function renderAudit(_, container) {
    const auditTrail = Database.getAuditTrail ? Database.getAuditTrail() : [];
    const compliance = Database.getComplianceReports ? Database.getComplianceReports() : [];
    container.innerHTML = `
      <div class="stats-grid mb-4">
        <div class="stat-card"><div class="stat-icon blue"><i data-lucide="clipboard-list"></i></div><div class="stat-value">${auditTrail.length}</div><div class="stat-label">Audit entries</div></div>
        <div class="stat-card"><div class="stat-icon green"><i data-lucide="shield-check"></i></div><div class="stat-value">${compliance.length}</div><div class="stat-label">Compliance reports</div></div>
      </div>
      <div class="tabs">
        <button type="button" class="tab active" data-tab="trail">Audit trail</button>
        <button type="button" class="tab" data-tab="compliance">Compliance</button>
      </div>
      <div id="audit-trail" class="card">
        <div class="card-header"><span class="card-title"><i data-lucide="clipboard-list"></i> Audit trail</span></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Time</th><th>Action</th><th>Entity</th><th>User</th></tr></thead>
            <tbody>
              ${auditTrail.length ? auditTrail.map(a => `<tr><td>${escapeHtml((a.time || '').slice(0, 16))}</td><td>${escapeHtml(a.action)}</td><td>${escapeHtml(a.entityType)} ${escapeHtml(a.entityId)}</td><td>${escapeHtml(a.user)}</td></tr>`).join('') : '<tr><td colspan="4" class="empty-state">No audit trail.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
      <div id="audit-compliance" class="card hidden">
        <div class="card-header"><span class="card-title"><i data-lucide="shield-check"></i> Compliance reports</span></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Rep</th><th>Period</th><th>Visit compliance %</th><th>Payment on visit %</th><th>Route adherence %</th></tr></thead>
            <tbody>
              ${compliance.length ? compliance.map(c => `<tr><td>${escapeHtml(c.repCode)}</td><td>${escapeHtml(c.period)}</td><td class="num">${c.visitCompliancePct}</td><td class="num">${c.paymentOnVisitPct}</td><td class="num">${c.routeAdherencePct}</td></tr>`).join('') : '<tr><td colspan="5" class="empty-state">No compliance data.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    `;
    container.querySelectorAll('.tab').forEach(btn => {
      btn.addEventListener('click', function () {
        container.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
        this.classList.add('active');
        document.getElementById('audit-trail').classList.toggle('hidden', this.getAttribute('data-tab') !== 'trail');
        document.getElementById('audit-compliance').classList.toggle('hidden', this.getAttribute('data-tab') !== 'compliance');
      });
    });
    lucide.createIcons();
  }

  function renderReports(_, container) {
    const stats = Database.getDashboardStats();
    const invoices = Database.getInvoices();
    const payments = Database.getPayments();
    const salespersons = Database.getSalespersons();
    const monthStart = new Date().toISOString().slice(0, 7) + '-01';
    const salesByRep = salespersons.map(sp => {
      const invRep = invoices.filter(i => i.postingDate >= monthStart && i.salespersonCode === sp.code);
      const payRep = payments.filter(p => p.paymentDate >= monthStart);
      const repInvAmount = invRep.reduce((s, i) => s + (i.amountIncludingVat || i.amount || 0), 0);
      return { repCode: sp.code, repName: sp.name, invoicesCount: invRep.length, salesMTD: repInvAmount, paymentsCount: payRep.length };
    });
    container.innerHTML = `
      <div class="stats-grid mb-4">
        <div class="stat-card"><div class="stat-icon purple"><i data-lucide="file-text"></i></div><div class="stat-value">EOD by rep</div><div class="stat-label"><a href="#eod-reports" class="link">View</a></div></div>
        <div class="stat-card"><div class="stat-icon blue"><i data-lucide="trending-up"></i></div><div class="stat-value">${formatMoney(stats.totalSales)}</div><div class="stat-label">Sales MTD (SAR)</div></div>
        <div class="stat-card"><div class="stat-icon green"><i data-lucide="wallet"></i></div><div class="stat-value">${stats.totalInvoices || 0}</div><div class="stat-label">Invoices MTD</div></div>
        <div class="stat-card"><div class="stat-icon amber"><i data-lucide="credit-card"></i></div><div class="stat-value">${stats.totalPayments || 0}</div><div class="stat-label">Payments MTD</div></div>
      </div>
      <div class="card mb-4">
        <div class="card-header"><span class="card-title"><i data-lucide="file-bar-chart"></i> Standard reports</span></div>
        <div style="padding:20px;">
          <p class="mb-4">Quick access to standard reports. Export to CSV/PDF (mock: button only).</p>
          <h3 style="font-size:0.9375rem;margin-bottom:8px;">Sales by rep (MTD)</h3>
          <div class="table-wrap mb-4">
            <table class="data-table">
              <thead><tr><th>Rep</th><th>Invoices</th><th>Sales (SAR)</th><th>Payments count</th></tr></thead>
              <tbody>
                ${salesByRep.length ? salesByRep.map(r => `<tr><td>${escapeHtml(r.repName)} (${escapeHtml(r.repCode)})</td><td class="num">${r.invoicesCount}</td><td class="num">${formatMoney(r.salesMTD)}</td><td class="num">${r.paymentsCount}</td></tr>`).join('') : '<tr><td colspan="4" class="empty-state">No data.</td></tr>'}
              </tbody>
            </table>
          </div>
          <div class="form-actions mt-4">
            <button type="button" class="btn btn-secondary" onclick="alert('Mock: Export would generate CSV/PDF')"><i data-lucide="download" class="btn-icon"></i> Export report</button>
          </div>
        </div>
      </div>
    `;
    lucide.createIcons();
  }

  function renderAdmin(params, container) {
    const users = Database.getUsers();
    const config = Database.getConfig ? Database.getConfig() : [];
    const mobileUsers = Database.getMobileAppUsers ? Database.getMobileAppUsers() : [];
    const adminLog = Database.getAdminAuditLog ? Database.getAdminAuditLog() : [];
    const salespersons = Database.getSalespersons();
    const roles = [{ value: 'admin', label: 'Admin' }, { value: 'manager', label: 'Manager' }, { value: 'viewer', label: 'Viewer' }];
    const editUserId = params.get('editUser') || '';
    const editMobileId = params.get('editMobile') || '';
    const userEdit = editUserId && Database.getUserById ? Database.getUserById(editUserId) : null;
    const mobileEdit = editMobileId && Database.getMobileAppUsers ? (Database.getMobileAppUsers().find(m => m.id === editMobileId)) : null;
    container.innerHTML = `
      <div class="stats-grid mb-4">
        <div class="stat-card"><div class="stat-icon blue"><i data-lucide="users"></i></div><div class="stat-value">${users.length}</div><div class="stat-label">Portal users</div></div>
        <div class="stat-card"><div class="stat-icon green"><i data-lucide="smartphone"></i></div><div class="stat-value">${mobileUsers.length}</div><div class="stat-label">Mobile users</div></div>
        <div class="stat-card"><div class="stat-icon amber"><i data-lucide="settings"></i></div><div class="stat-value">${config.length}</div><div class="stat-label">Config keys</div></div>
        <div class="stat-card"><div class="stat-icon purple"><i data-lucide="clipboard-list"></i></div><div class="stat-value">${adminLog.length}</div><div class="stat-label">Audit log</div></div>
      </div>
      <div class="tabs">
        <button type="button" class="tab active" data-tab="users">Portal users</button>
        <button type="button" class="tab" data-tab="config">Configuration</button>
        <button type="button" class="tab" data-tab="mobile">Mobile app users</button>
        <button type="button" class="tab" data-tab="adminlog">Admin audit log</button>
      </div>
      <div id="admin-users" class="card">
        <div class="card-header"><span class="card-title"><i data-lucide="users"></i> Portal users</span></div>
        <div style="padding:20px;">
          <div class="table-wrap mb-4">
            <table class="data-table">
              <thead><tr><th>Username</th><th>Name</th><th>Role</th><th></th></tr></thead>
              <tbody>
                ${users.map(u => `<tr><td>${escapeHtml(u.username)}</td><td>${escapeHtml(u.name)}</td><td><span class="badge badge-neutral">${escapeHtml(u.role)}</span></td><td><a href="#admin?editUser=${encodeURIComponent(u.id)}" class="btn btn-secondary btn-sm">Edit</a></td></tr>`).join('')}
              </tbody>
            </table>
          </div>
          ${userEdit ? `
          <form id="form-portal-user-edit" class="form-section mb-4">
            <h3 style="font-size:0.9375rem;margin-bottom:12px;">Edit portal user: ${escapeHtml(userEdit.username)}</h3>
            <input type="hidden" name="id" value="${escapeHtml(userEdit.id)}" />
            <div class="form-row">
              <div class="form-group">
                <label>Username</label>
                <input type="text" value="${escapeHtml(userEdit.username)}" disabled />
              </div>
              <div class="form-group">
                <label for="portal-edit-name">Display name *</label>
                <input type="text" id="portal-edit-name" name="name" required value="${escapeHtml(userEdit.name)}" />
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label for="portal-edit-password">New password (leave blank to keep)</label>
                <input type="password" id="portal-edit-password" name="password" placeholder="••••••••" />
              </div>
              <div class="form-group">
                <label for="portal-edit-role">Role</label>
                <select id="portal-edit-role" name="role">${roles.map(r => `<option value="${escapeHtml(r.value)}" ${userEdit.role === r.value ? 'selected' : ''}>${escapeHtml(r.label)}</option>`).join('')}</select>
              </div>
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary"><i data-lucide="check" class="btn-icon"></i> Update</button>
              <a href="#admin" class="btn btn-secondary">Cancel</a>
            </div>
          </form>
          ` : ''}
          <form id="form-portal-user" class="form-section">
            <h3 style="font-size:0.9375rem;margin-bottom:12px;">Add portal user</h3>
            <div class="form-row">
              <div class="form-group">
                <label for="portal-username">Username *</label>
                <input type="text" id="portal-username" name="username" required placeholder="e.g. jsmith" autocomplete="off" />
                <span class="field-error" id="form-portal-user-username-error"></span>
              </div>
              <div class="form-group">
                <label for="portal-password">Password *</label>
                <input type="password" id="portal-password" name="password" required placeholder="••••••••" />
                <span class="field-error" id="form-portal-user-password-error"></span>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label for="portal-name">Display name *</label>
                <input type="text" id="portal-name" name="name" required placeholder="e.g. John Smith" />
                <span class="field-error" id="form-portal-user-name-error"></span>
              </div>
              <div class="form-group">
                <label for="portal-role">Role</label>
                <select id="portal-role" name="role">${roles.map(r => `<option value="${escapeHtml(r.value)}">${escapeHtml(r.label)}</option>`).join('')}</select>
              </div>
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary"><i data-lucide="user-plus" class="btn-icon"></i> Add portal user</button>
            </div>
          </form>
        </div>
      </div>
      <div id="admin-config" class="card hidden">
        <div class="card-header"><span class="card-title"><i data-lucide="settings"></i> Configuration</span></div>
        <div style="padding:20px;">
          <div class="table-wrap mb-4">
            <table class="data-table">
              <thead><tr><th>Key</th><th>Value</th></tr></thead>
              <tbody>
                ${config.length ? config.map(c => `<tr><td>${escapeHtml(c.key)}</td><td>${escapeHtml(c.value)}</td></tr>`).join('') : '<tr><td colspan="2" class="empty-state">No config.</td></tr>'}
              </tbody>
            </table>
          </div>
          <form id="form-config-edit" class="form-section">
            <h3 style="font-size:0.9375rem;margin-bottom:12px;">Edit config value</h3>
            <div class="form-row">
              <div class="form-group">
                <label for="config-key">Key</label>
                <select id="config-key" name="key" required>${config.length ? config.map(c => `<option value="${escapeHtml(c.key)}">${escapeHtml(c.key)}</option>`).join('') : '<option value="">No keys</option>'}</select>
              </div>
              <div class="form-group">
                <label for="config-value">Value *</label>
                <input type="text" id="config-value" name="value" required placeholder="New value" />
                <span class="field-error" id="form-config-edit-value-error"></span>
              </div>
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary"><i data-lucide="check" class="btn-icon"></i> Update</button>
            </div>
          </form>
        </div>
      </div>
      <div id="admin-mobile" class="card hidden">
        <div class="card-header"><span class="card-title"><i data-lucide="smartphone"></i> Mobile app users</span></div>
        <div style="padding:20px;">
          <div class="table-wrap mb-4">
            <table class="data-table">
              <thead><tr><th>Rep</th><th>Device / user</th><th>Last login</th><th>Enabled</th><th></th></tr></thead>
              <tbody>
                ${mobileUsers.length ? mobileUsers.map(m => `<tr><td>${escapeHtml(m.repCode)}</td><td>${escapeHtml(m.appUserId)}</td><td>${escapeHtml((m.lastLogin || '').slice(0, 16))}</td><td>${m.enabled ? '<span class="badge badge-success">Yes</span>' : '<span class="badge badge-danger">No</span>'}</td><td><a href="#admin?editMobile=${encodeURIComponent(m.id)}" class="btn btn-secondary btn-sm">Edit</a></td></tr>`).join('') : '<tr><td colspan="5" class="empty-state">No mobile users.</td></tr>'}
              </tbody>
            </table>
          </div>
          ${mobileEdit ? `
          <form id="form-mobile-user-edit" class="form-section mb-4">
            <h3 style="font-size:0.9375rem;margin-bottom:12px;">Edit mobile user</h3>
            <input type="hidden" name="id" value="${escapeHtml(mobileEdit.id)}" />
            <div class="form-row">
              <div class="form-group">
                <label for="mobile-edit-rep">Rep *</label>
                <select id="mobile-edit-rep" name="repCode" required>${salespersons.map(s => `<option value="${escapeHtml(s.code)}" ${s.code === (mobileEdit.repCode || '') ? 'selected' : ''}>${escapeHtml(s.name)} (${escapeHtml(s.code)})</option>`).join('')}</select>
              </div>
              <div class="form-group">
                <label for="mobile-edit-appuserid">Device / App user ID</label>
                <input type="text" id="mobile-edit-appuserid" name="appUserId" value="${escapeHtml(mobileEdit.appUserId || '')}" />
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="checkbox-label"><input type="checkbox" id="mobile-edit-enabled" name="enabled" ${mobileEdit.enabled ? 'checked' : ''} /> Enabled</label>
              </div>
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary"><i data-lucide="check" class="btn-icon"></i> Update</button>
              <a href="#admin" class="btn btn-secondary">Cancel</a>
            </div>
          </form>
          ` : ''}
          <form id="form-mobile-user" class="form-section">
            <h3 style="font-size:0.9375rem;margin-bottom:12px;">Add mobile app user</h3>
            <div class="form-row">
              <div class="form-group">
                <label for="mobile-rep">Rep *</label>
                <select id="mobile-rep" name="repCode" required>${salespersons.map(s => `<option value="${escapeHtml(s.code)}">${escapeHtml(s.name)} (${escapeHtml(s.code)})</option>`).join('')}</select>
              </div>
              <div class="form-group">
                <label for="mobile-appuserid">Device / App user ID *</label>
                <input type="text" id="mobile-appuserid" name="appUserId" placeholder="e.g. sp01_device_1" />
                <span class="field-error" id="form-mobile-user-appuserid-error"></span>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="checkbox-label"><input type="checkbox" id="mobile-enabled" name="enabled" checked /> Enabled</label>
              </div>
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary"><i data-lucide="smartphone" class="btn-icon"></i> Add mobile user</button>
            </div>
          </form>
        </div>
      </div>
      <div id="admin-log" class="card hidden">
        <div class="card-header"><span class="card-title"><i data-lucide="history"></i> Admin audit log</span></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Time</th><th>Action</th><th>By</th></tr></thead>
            <tbody>
              ${adminLog.length ? adminLog.map(l => `<tr><td>${escapeHtml((l.time || '').slice(0, 16))}</td><td>${escapeHtml(l.action)} ${escapeHtml(l.detail || '')}</td><td>${escapeHtml(l.by)}</td></tr>`).join('') : '<tr><td colspan="3" class="empty-state">No admin log.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    `;
    container.querySelectorAll('.tab').forEach(btn => {
      btn.addEventListener('click', function () {
        container.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
        this.classList.add('active');
        const tab = this.getAttribute('data-tab');
        ['admin-users', 'admin-config', 'admin-mobile', 'admin-log'].forEach((id, i) => {
          document.getElementById(id).classList.toggle('hidden', tab !== ['users', 'config', 'mobile', 'adminlog'][i]);
        });
      });
    });
    const formConfigEdit = document.getElementById('form-config-edit');
    if (formConfigEdit) {
      const keySelect = formConfigEdit.querySelector('#config-key');
      const valueInput = formConfigEdit.querySelector('#config-value');
      const valueError = formConfigEdit.querySelector('#form-config-edit-value-error');
      const prefillValue = () => {
        const key = keySelect && keySelect.value;
        const c = key && config.find(x => x.key === key);
        if (valueInput) valueInput.value = c ? c.value : '';
      };
      if (keySelect) keySelect.addEventListener('change', prefillValue);
      prefillValue();
      formConfigEdit.addEventListener('submit', function (e) {
        e.preventDefault();
        const key = (keySelect && keySelect.value) || '';
        const value = (valueInput && valueInput.value) ?? '';
        if (valueError) valueError.textContent = '';
        if (valueInput) valueInput.classList.remove('invalid');
        if (!key) return;
        if (String(value).trim() === '') {
          if (valueError) valueError.textContent = 'Value is required';
          if (valueInput) valueInput.classList.add('invalid');
          return;
        }
        Database.setConfig(key, String(value).trim());
        toast('Configuration updated.', 'success');
        renderAdmin(container, { path: 'admin' });
      });
    }
    const formPortalUser = document.getElementById('form-portal-user');
    if (formPortalUser) {
      formPortalUser.addEventListener('submit', function (e) {
        e.preventDefault();
        const username = (this.querySelector('#portal-username') && this.querySelector('#portal-username').value) || '';
        const password = (this.querySelector('#portal-password') && this.querySelector('#portal-password').value) || '';
        const name = (this.querySelector('#portal-name') && this.querySelector('#portal-name').value) || '';
        const role = (this.querySelector('#portal-role') && this.querySelector('#portal-role').value) || 'viewer';
        const usernameErr = document.getElementById('form-portal-user-username-error');
        const passwordErr = document.getElementById('form-portal-user-password-error');
        const nameErr = document.getElementById('form-portal-user-name-error');
        [usernameErr, passwordErr, nameErr].forEach(el => { if (el) el.textContent = ''; });
        this.querySelectorAll('#portal-username, #portal-password, #portal-name').forEach(inp => { if (inp) inp.classList.remove('invalid'); });
        let valid = true;
        if (!username.trim()) { if (usernameErr) usernameErr.textContent = 'Username is required'; formPortalUser.querySelector('#portal-username').classList.add('invalid'); valid = false; }
        if (!password) { if (passwordErr) passwordErr.textContent = 'Password is required'; formPortalUser.querySelector('#portal-password').classList.add('invalid'); valid = false; }
        if (!name.trim()) { if (nameErr) nameErr.textContent = 'Display name is required'; formPortalUser.querySelector('#portal-name').classList.add('invalid'); valid = false; }
        if (!valid) return;
        const added = Database.addUser({ username: username.trim(), password, name: name.trim(), role });
        if (!added) {
          if (usernameErr) usernameErr.textContent = 'Username already exists';
          formPortalUser.querySelector('#portal-username').classList.add('invalid');
          return;
        }
        toast('Portal user added.', 'success');
        renderAdmin(container, { path: 'admin' });
      });
    }
    const formPortalUserEdit = document.getElementById('form-portal-user-edit');
    if (formPortalUserEdit) {
      formPortalUserEdit.addEventListener('submit', function (e) {
        e.preventDefault();
        const id = formPortalUserEdit.querySelector('input[name="id"]').value;
        const name = (formPortalUserEdit.querySelector('#portal-edit-name') && formPortalUserEdit.querySelector('#portal-edit-name').value) || '';
        const password = formPortalUserEdit.querySelector('#portal-edit-password') && formPortalUserEdit.querySelector('#portal-edit-password').value;
        const role = formPortalUserEdit.querySelector('#portal-edit-role') && formPortalUserEdit.querySelector('#portal-edit-role').value;
        if (!id || !name.trim()) { toast('Name is required.', 'error'); return; }
        Database.updateUser(id, { name: name.trim(), password: password || undefined, role });
        toast('Portal user updated.', 'success');
        renderAdmin(container, { path: 'admin' });
      });
    }
    const formMobileUser = document.getElementById('form-mobile-user');
    if (formMobileUser) {
      formMobileUser.addEventListener('submit', function (e) {
        e.preventDefault();
        const repCode = (formMobileUser.querySelector('#mobile-rep') && formMobileUser.querySelector('#mobile-rep').value) || '';
        const appUserId = (formMobileUser.querySelector('#mobile-appuserid') && formMobileUser.querySelector('#mobile-appuserid').value) || '';
        const enabled = formMobileUser.querySelector('#mobile-enabled') ? formMobileUser.querySelector('#mobile-enabled').checked : true;
        if (!repCode) return;
        Database.addMobileAppUser({ repCode, appUserId: appUserId.trim() || undefined, enabled });
        toast('Mobile user added.', 'success');
        renderAdmin(container, { path: 'admin' });
      });
    }
    const formMobileUserEdit = document.getElementById('form-mobile-user-edit');
    if (formMobileUserEdit) {
      formMobileUserEdit.addEventListener('submit', function (e) {
        e.preventDefault();
        const id = formMobileUserEdit.querySelector('input[name="id"]').value;
        const repCode = formMobileUserEdit.querySelector('#mobile-edit-rep') && formMobileUserEdit.querySelector('#mobile-edit-rep').value;
        const appUserId = formMobileUserEdit.querySelector('#mobile-edit-appuserid') && formMobileUserEdit.querySelector('#mobile-edit-appuserid').value;
        const enabled = formMobileUserEdit.querySelector('#mobile-edit-enabled') ? formMobileUserEdit.querySelector('#mobile-edit-enabled').checked : true;
        if (!id || !repCode) return;
        Database.updateMobileAppUser(id, { repCode, appUserId, enabled });
        toast('Mobile user updated.', 'success');
        renderAdmin(container, { path: 'admin' });
      });
    }
    lucide.createIcons();
  }

  // --- Helpers ---
  function formatMoney(n) {
    const x = Number(n);
    if (isNaN(x)) return '0.00';
    return x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function escapeHtml(s) {
    if (s === undefined || s === null) return '';
    const div = document.createElement('div');
    div.textContent = s;
    return div.innerHTML;
  }

  // --- Login form ---
  document.getElementById('form-login').addEventListener('submit', function (e) {
    e.preventDefault();
    const username = (this.elements.username && this.elements.username.value) || '';
    const password = (this.elements.password && this.elements.password.value) || '';
    document.getElementById('login-username-error').textContent = '';
    document.getElementById('login-password-error').textContent = '';
    this.elements.username.classList.remove('invalid');
    this.elements.password.classList.remove('invalid');
    let valid = true;
    if (!username.trim()) {
      document.getElementById('login-username-error').textContent = 'Username is required';
      this.elements.username.classList.add('invalid');
      valid = false;
    }
    if (!password) {
      document.getElementById('login-password-error').textContent = 'Password is required';
      this.elements.password.classList.add('invalid');
      valid = false;
    }
    if (!valid) return;
    const user = Database.getUserByUsername(username.trim());
    if (!user || user.password !== password) {
      toast('Invalid username or password.', 'error');
      document.getElementById('login-password-error').textContent = 'Invalid credentials';
      this.elements.password.classList.add('invalid');
      return;
    }
    setCurrentUser(user);
    toast('Welcome, ' + user.name + '.', 'success');
    location.hash = 'dashboard';
    handleRoute();
  });

  // --- Logout link ---
  document.getElementById('nav-logout').addEventListener('click', function (e) {
    e.preventDefault();
    logout();
  });

  // --- Hash routing ---
  window.addEventListener('hashchange', handleRoute);
  if (location.hash) handleRoute();
  else {
    if (getCurrentUser()) location.hash = 'dashboard';
    handleRoute();
  }
  if (document.getElementById('sidebar-nav')) initSidebar();
})();
