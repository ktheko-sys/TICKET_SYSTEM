// ====================== DATA ======================
let tickets = JSON.parse(localStorage.getItem('slaTickets') || '[]');
let customers = JSON.parse(localStorage.getItem('slaCustomers') || '[]');
let partners = JSON.parse(localStorage.getItem('slaPartners') || '[]');

let typeChartInstance = null;
let customerChartInstance = null;
let assignedChartInstance = null;
let currentModalId = null;

const countryTimezones = {
    "South Africa": "Africa/Johannesburg",
    "United States - New York (EDT)": "America/New_York",
    "United States - Chicago (CDT)": "America/Chicago",
    "United States - Denver (MDT)": "America/Denver",
    "United States - Los Angeles (PDT)": "America/Los_Angeles",
    "United Kingdom": "Europe/London",
    "Germany": "Europe/Berlin",
    "France": "Europe/Paris",
    "Netherlands": "Europe/Amsterdam",
    "UAE - Dubai": "Asia/Dubai",
    "India": "Asia/Kolkata",
    "Singapore": "Asia/Singapore",
    "Australia - Sydney (AEST)": "Australia/Sydney"
};

// ====================== UTILITIES ======================
function getRandomColor() {
    const hue = Math.floor(Math.random() * 360);
    return `hsl(${hue}, 85%, 62%)`;
}

function generateTicketNumber() {
    const num = Math.floor(10000 + Math.random() * 90000);
    document.getElementById('ticketNumber').value = `TKT-${num}`;
}

// ====================== THEME ======================
const themeColors = ['#3498db','#e74c3c','#2ecc71','#f39c12','#9b59b6','#1abc9c'];
function applyRandomTheme() {
    const randomColor = themeColors[Math.floor(Math.random() * themeColors.length)];
    document.documentElement.style.setProperty('--blue', randomColor);
}
applyRandomTheme();

// ====================== FORM COLLAPSE ======================
function toggleForm() {
    const container = document.getElementById('mainContainer');
    container.classList.toggle('form-collapsed');
}

// ====================== CUSTOMERS ======================
function loadCustomers() {
    const sel = document.getElementById('customer');
    while (sel.options.length > 2) sel.remove(2);
    customers.sort((a,b) => a.name.localeCompare(b.name)).forEach(c => {
        const o = document.createElement('option');
        o.value = c.name; o.textContent = c.name;
        sel.appendChild(o);
    });
}

function handleCustomerSelect() {
    const val = document.getElementById('customer').value;
    document.getElementById('newCustomerFields').classList.toggle('show', val === '__new__');
}

function saveNewCustomer() {
    const name = document.getElementById('newCustomerName').value.trim();
    if (!name) return alert("Customer name is required");
    if (customers.some(c => c.name.toLowerCase() === name.toLowerCase())) 
        return alert("Customer already exists");

    customers.push({ name, contact: "", phone: "", color: getRandomColor() });
    localStorage.setItem('slaCustomers', JSON.stringify(customers));
    loadCustomers();
    document.getElementById('customer').value = name;
    document.getElementById('newCustomerFields').classList.remove('show');
}

function cancelNewCustomer() {
    document.getElementById('newCustomerFields').classList.remove('show');
    document.getElementById('customer').value = '';
}

// ====================== PARTNERS ======================
function loadPartners() {
    const sel = document.getElementById('assigned');
    while (sel.options.length > 2) sel.remove(2);

    partners.sort((a,b) => a.name.localeCompare(b.name)).forEach(p => {
        const o = document.createElement('option');
        o.value = p.name; o.textContent = p.name;
        sel.appendChild(o);
    });
}

function handleAssignedSelect() {
    const val = document.getElementById('assigned').value;
    document.getElementById('newPartnerFields').classList.toggle('show', val === '__new__');
}

function saveNewPartner() {
    const name = document.getElementById('newPartnerName').value.trim();
    if (!name) return alert("Partner name is required");
    if (partners.some(p => p.name.toLowerCase() === name.toLowerCase())) 
        return alert("Partner already exists");

    partners.push({ name, color: getRandomColor() });
    localStorage.setItem('slaPartners', JSON.stringify(partners));
    loadPartners();
    document.getElementById('assigned').value = name;
    document.getElementById('newPartnerFields').classList.remove('show');
}

function cancelNewPartner() {
    document.getElementById('newPartnerFields').classList.remove('show');
    document.getElementById('assigned').value = '';
}

// ====================== TIME FUNCTIONS ======================
function updateLocalTime() {
    const country = document.getElementById('country').value;
    const el = document.getElementById('localTime');
    if (!country) return el.value = '';
    
    const tz = countryTimezones[country];
    const now = new Date();
    el.value = now.toLocaleTimeString('en-US', { 
        timeZone: tz, 
        hour: 'numeric', 
        minute: '2-digit', 
        hour12: true 
    });
}

function convertToSATime() {
    const localInput = document.getElementById('dueDateLocal').value;
    const country = document.getElementById('country').value;
    const helper = document.getElementById('saTimeHelper');
    
    if (!localInput || !country) {
        helper.textContent = '';
        document.getElementById('dueDateSA').value = '';
        return;
    }

    const localDate = new Date(localInput);
    const saTime = new Date(localDate.toLocaleString("en-US", { timeZone: "Africa/Johannesburg" }));
    
    document.getElementById('dueDateSA').value = saTime.toISOString();
    
    const formatter = new Intl.DateTimeFormat('en-ZA', {
        timeZone: 'Africa/Johannesburg',
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', hour12: true
    });
    
    helper.innerHTML = `<strong>SA Equivalent:</strong> ${formatter.format(saTime)}`;
}

// ====================== TICKET CRUD ======================
function saveTicket() {
    const ticketNumber = document.getElementById('ticketNumber').value.trim();
    const customer = document.getElementById('customer').value;
    const country = document.getElementById('country').value;
    const assigned = document.getElementById('assigned').value;
    
    if (!ticketNumber) return alert('Ticket Number is required.');
    if (!customer || customer === '__new__' || !country) return alert('Customer and Country are required.');
    if (!assigned) return alert('Assigned To is required.');

    const editId = document.getElementById('editId').value;
    const duplicate = tickets.some(t => t.ticketNumber === ticketNumber && t.id !== editId);
    if (duplicate) return alert('A ticket with this number already exists.');

    const existing = editId ? tickets.find(t => t.id === editId) : null;

    const ticket = {
        id: editId || Date.now().toString(),
        ticketNumber,
        customer,
        country,
        type: document.getElementById('type').value,
        priority: document.getElementById('priority').value,
        dueDate: document.getElementById('dueDateSA').value || null,
        dueDateLocal: document.getElementById('dueDateLocal').value || '',
        status: document.getElementById('status').value,
        assigned: assigned,
        notes: existing ? existing.notes || '' : '',
        onRoute: existing ? existing.onRoute || false : false,
        onSite: existing ? existing.onSite || false : false,
        createdAt: existing ? existing.createdAt : new Date().toISOString()
    };

    if (editId) {
        tickets = tickets.map(t => t.id === editId ? ticket : t);
    } else {
        tickets.push(ticket);
    }

    localStorage.setItem('slaTickets', JSON.stringify(tickets));
    clearForm();
    render();
    alert(editId ? '✅ Ticket updated!' : '✅ Ticket saved!');
}

function clearForm() {
    document.getElementById('editId').value = '';
    document.getElementById('ticketNumber').value = '';
    document.getElementById('customer').value = '';
    document.getElementById('country').value = '';
    document.getElementById('type').value = 'Tech Dispatch';
    document.getElementById('priority').value = 'Critical - Site Down';
    document.getElementById('dueDateLocal').value = '';
    document.getElementById('dueDateSA').value = '';
    document.getElementById('localTime').value = '';
    document.getElementById('status').value = 'Active';
    document.getElementById('assigned').value = '';
    document.getElementById('newCustomerFields').classList.remove('show');
    document.getElementById('newPartnerFields').classList.remove('show');
    document.getElementById('saTimeHelper').textContent = '';
}

function toggleDueDateRequired() {
    const isPending = document.getElementById('status').value === 'Pending';
    document.getElementById('dueDateLabel').textContent = isPending ? 
        'Client Local Due Date/Time' : 'Client Local Due Date/Time *';
}

function clearAllData() {
    if (confirm("⚠️ This will delete ALL tickets, customers and partners. Are you sure?")) {
        localStorage.clear();
        tickets = []; customers = []; partners = [];
        render();
        loadCustomers();
        loadPartners();
        alert("All data has been wiped.");
    }
}

// ====================== RENDER & CHARTS ======================
function getSLAInfo(dueDate) {
    if (!dueDate) return { lane: 'pending', timeStr: 'No Due Date', colorClass: '' };

    const diffMs = new Date(dueDate) - new Date();
    const diffHrs = diffMs / (1000 * 60 * 60);

    if (diffMs < 0) return { lane: 'doNow', timeStr: 'OVERDUE', colorClass: 'sla-red' };
    if (diffHrs <= 1) return { lane: 'today', timeStr: Math.floor(diffHrs*60)+'m left', colorClass: 'sla-red' };
    if (diffHrs <= 3) return { lane: 'doNow', timeStr: Math.floor(diffHrs)+'h left', colorClass: 'sla-red' };
    if (diffHrs <= 12) return { lane: 'scheduled', timeStr: Math.floor(diffHrs)+'h left', colorClass: 'sla-orange' };
    return { lane: 'pending', timeStr: Math.floor(diffHrs)+'h left', colorClass: 'sla-green' };
}

function createTicketHTML(t) {
    const sla = getSLAInfo(t.dueDate);
    const color = customers.find(c => c.name === t.customer)?.color || '#95a5a6';
    const showFEStatus = sla.lane === 'doNow' || sla.lane === 'today';

    return `
        <div class="ticket" style="border-left-color: ${color}" onclick="openTicketModal('${t.id}')">
            <div class="ticket-number">#${t.ticketNumber || 'N/A'}</div>
            <div class="ticket-header">
                <div>${t.customer}</div>
                <div class="ticket-sla ${sla.colorClass}">${sla.timeStr}</div>
            </div>
            <div>${t.type} | ${t.priority}</div>
            <small>Assigned: ${t.assigned}</small>
            ${showFEStatus ? `
            <div class="fe-status" onclick="event.stopPropagation()">
                <label class="fe-checkbox">
                    <input type="checkbox" ${t.onRoute ? 'checked' : ''} onchange="toggleOnRoute('${t.id}', this.checked)">
                    <span>On Route</span>
                </label>
                <label class="fe-checkbox">
                    <input type="checkbox" ${t.onSite ? 'checked' : ''} onchange="toggleOnSite('${t.id}', this.checked)">
                    <span>On Site</span>
                </label>
            </div>` : ''}
            <div class="ticket-actions">
                <button onclick="event.stopPropagation(); editTicket('${t.id}')">Edit</button>
                <button onclick="event.stopPropagation(); markDone('${t.id}')">Done</button>
                <button class="btn-danger" onclick="event.stopPropagation(); deleteTicket('${t.id}')">Delete</button>
            </div>
        </div>
    `;
}

function render() {
    const lanes = { today: [], doNow: [], scheduled: [], pending: [], completed: [] };

    tickets.forEach(t => {
        if (t.status === 'Done' || t.status === 'Completed') {
            lanes.completed.push(createTicketHTML(t));
        } else if (t.status === 'Pending' || !t.dueDate) {
            lanes.pending.push(createTicketHTML(t));
        } else {
            const sla = getSLAInfo(t.dueDate);
            lanes[sla.lane].push(createTicketHTML(t));
        }
    });

    document.getElementById('laneToday').innerHTML = lanes.today.join('') || '<p style="opacity:0.5; text-align:center;">No tickets</p>';
    document.getElementById('laneDoNow').innerHTML = lanes.doNow.join('') || '<p style="opacity:0.5; text-align:center;">No tickets</p>';
    document.getElementById('laneScheduled').innerHTML = lanes.scheduled.join('') || '<p style="opacity:0.5; text-align:center;">No tickets</p>';
    document.getElementById('lanePending').innerHTML = lanes.pending.join('') || '<p style="opacity:0.5; text-align:center;">No tickets</p>';
    document.getElementById('laneCompleted').innerHTML = lanes.completed.join('') || '<p style="opacity:0.5; text-align:center;">No completed tickets</p>';

    updateCharts();
}

function updateCharts() {
    const typeCount = {}, customerCount = {}, assignedCount = {};

    tickets.forEach(t => {
        typeCount[t.type] = (typeCount[t.type] || 0) + 1;
        customerCount[t.customer] = (customerCount[t.customer] || 0) + 1;
        const assigned = t.assigned || 'Unassigned';
        assignedCount[assigned] = (assignedCount[assigned] || 0) + 1;
    });

    [typeChartInstance, customerChartInstance, assignedChartInstance].forEach(chart => {
        if (chart) chart.destroy();
    });

    typeChartInstance = new Chart(document.getElementById('typeChart'), {
        type: 'doughnut', data: {
            labels: Object.keys(typeCount),
            datasets: [{ data: Object.values(typeCount), backgroundColor: ['#3498db','#2ecc71','#f1c40f','#9b59b6'] }]
        }, options: { responsive: true, maintainAspectRatio: false }
    });

    customerChartInstance = new Chart(document.getElementById('customerChart'), {
        type: 'bar', data: {
            labels: Object.keys(customerCount),
            datasets: [{ label: 'Tickets', data: Object.values(customerCount), backgroundColor: Object.keys(customerCount).map(() => getRandomColor()) }]
        }, options: { responsive: true, maintainAspectRatio: false }
    });

    assignedChartInstance = new Chart(document.getElementById('assignedChart'), {
        type: 'bar', data: {
            labels: Object.keys(assignedCount),
            datasets: [{ label: 'Tickets', data: Object.values(assignedCount), backgroundColor: Object.keys(assignedCount).map(() => getRandomColor()) }]
        }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }}}
    });
}

// ====================== FE STATUS ======================
function toggleOnRoute(id, checked) {
    const ticket = tickets.find(t => t.id === id);
    if (ticket) {
        ticket.onRoute = checked;
        if (!checked) ticket.onSite = false;
        localStorage.setItem('slaTickets', JSON.stringify(tickets));
        render();
    }
}

function toggleOnSite(id, checked) {
    const ticket = tickets.find(t => t.id === id);
    if (ticket) {
        ticket.onSite = checked;
        if (checked) ticket.onRoute = true;
        localStorage.setItem('slaTickets', JSON.stringify(tickets));
        render();
    }
}

// ====================== MODAL ======================
function openTicketModal(id) {
    currentModalId = id;
    const t = tickets.find(ticket => ticket.id === id);
    if (!t) return;

    document.getElementById('modalTitle').textContent = `Ticket #${t.ticketNumber || 'N/A'} - ${t.customer}`;
    document.getElementById('modalDetails').innerHTML = `
        <div style="background:white; padding:16px; border-radius:10px; border:1px solid #ddd;">
            <p><strong>Ticket Number:</strong> ${t.ticketNumber || 'N/A'}</p>
            <p><strong>Customer:</strong> ${t.customer}</p>
            <p><strong>Due (Local):</strong> ${t.dueDateLocal || 'Not set'}</p>
            <p><strong>Assigned:</strong> ${t.assigned || 'Unassigned'}</p>
            <p><strong>Status:</strong> ${t.status}</p>
        </div>
    `;
    document.getElementById('modalNotes').value = t.notes || '';
    document.getElementById('ticketModal').classList.add('show');
}

function closeModal() {
    document.getElementById('ticketModal').classList.remove('show');
}

function saveNotes() {
    if (!currentModalId) return;
    const notes = document.getElementById('modalNotes').value.trim();
    const ticket = tickets.find(t => t.id === currentModalId);
    if (ticket) {
        ticket.notes = notes;
        localStorage.setItem('slaTickets', JSON.stringify(tickets));
        alert("✅ Notes saved!");
        closeModal();
        render();
    }
}

function editTicket(id) {
    const t = tickets.find(ticket => ticket.id === id);
    if (!t) return;
    
    document.getElementById('editId').value = t.id;
    document.getElementById('ticketNumber').value = t.ticketNumber || '';
    document.getElementById('customer').value = t.customer;
    document.getElementById('country').value = t.country || '';
    document.getElementById('type').value = t.type;
    document.getElementById('priority').value = t.priority;
    document.getElementById('dueDateLocal').value = t.dueDateLocal || '';
    document.getElementById('status').value = t.status;
    document.getElementById('assigned').value = t.assigned || '';
    
    if (t.dueDateLocal) convertToSATime();
    updateLocalTime();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function deleteTicket(id) {
    if (confirm("Delete this ticket?")) {
        tickets = tickets.filter(t => t.id !== id);
        localStorage.setItem('slaTickets', JSON.stringify(tickets));
        render();
    }
}

function markDone(id) {
    const ticket = tickets.find(t => t.id === id);
    if (ticket) {
        ticket.status = 'Done';
        ticket.completedAt = new Date().toISOString();
        localStorage.setItem('slaTickets', JSON.stringify(tickets));
        render();
    }
}

// ====================== INIT ======================
Object.keys(countryTimezones).sort().forEach(c => {
    const opt = document.createElement('option');
    opt.value = c; opt.textContent = c;
    document.getElementById('country').appendChild(opt);
});

loadCustomers();
loadPartners();
render();