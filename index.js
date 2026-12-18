/* ===========================================================
   Office Seating Planner
   - 5 rows, each row = 5 seats on top side + 5 seats on bottom side
   - Drag people from the team list onto seats
   - Drag seat -> seat to move or swap
   - Drag a seated person back to the list to free the seat
   - Everything is saved in the browser (localStorage)
   =========================================================== */

const ROWS = 5;
const PER_SIDE = 5;
const STORAGE_KEY = 'office_seating_v2';

// Default team (Anmol Singhal removed, Abhishek B S added)
const DEFAULT_PEOPLE = [
    // Senior
    ['Jawed Akhtar', 'Project Manager', 'Senior'],
    ['Sohan Kumar', 'Mobile Developer', 'Senior'],
    ['Udit Chaudhary', 'Full-stack Developer', 'Senior'],
    ['Mohammad Riyaz Quraishi', 'Project Manager', 'Senior'],
    ['Awanish Kumar Mishra', 'Backend Developer', 'Senior'],
    ['Rahul Kumar Sharma', 'Frontend Developer', 'Senior'],
    ['Anil Kumar', 'QA Engineer', 'Senior'],
    ['Abhishek Bisht', 'Mobile Developer', 'Senior'],
    // Junior
    ['Shalini Singh', 'DevOps Engineer', 'Junior'],
    ['Sandeep Tripathi', 'Frontend Developer', 'Junior'],
    ['Abhishek Rai', 'QA Engineer', 'Junior'],
    ['Nidhi Singh', 'QA Engineer', 'Junior'],
    ['Sumit Soni', 'Backend Developer', 'Junior'],
    ['Alok Rai', 'Backend Developer', 'Junior'],
    ['Gagan Bhatia', 'Frontend Developer', 'Junior'],
    ['Anurag Gautam', 'QA Engineer', 'Junior'],
    ['Shivam Singh', 'Frontend Developer', 'Junior'],
    ['Abhishek B S', 'Project Engineer', 'Junior'],
    ['Kchitiz Shukla', 'Full-stack Developer', 'Junior'],
    // Trainee
    ['Mohammad Emash Siddiqui', 'Backend Developer', 'Trainee'],
    ['Shambhavi Kumari', 'DevOps Engineer', 'Trainee'],
    ['Saurabh Mishra', 'Backend Developer', 'Trainee'],
    ['Yash Pandey', 'Backend Developer', 'Trainee'],
    ['Nikita Gupta', 'Frontend Developer', 'Trainee'],
    ['Achintya Dwivedi', 'Full-stack Developer', 'Trainee'],
    ['Prabhav Goyal', 'Engineer', 'Trainee'],
    ['Apinder Awasthi', 'Backend Developer', 'Trainee'],
    ['Mohammad Arif', 'DevOps Engineer', 'Trainee'],
    ['Shivam Mishra', 'Backend Developer', 'Trainee'],
    ['Fardeen Salmani', 'Frontend Developer', 'Trainee'],
];

/* ---------------- state ---------------- */
let state = loadState();
let bandFilter = 'All';
let editingId = null;

function uid() { return 'p' + Math.random().toString(36).slice(2, 9); }

function defaultState() {
    return {
        people: DEFAULT_PEOPLE.map(p => ({ id: uid(), name: p[0], role: p[1], band: p[2] })),
        seats: {}, // seatKey -> personId
        theme: 'light',
    };
}
function loadState() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
            const s = JSON.parse(raw);
            if (s && s.people && s.seats) return s;
        }
    } catch (e) { }
    return defaultState();
}
function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { }
}

/* ---------------- helpers ---------------- */
const $ = id => document.getElementById(id);
const personById = id => state.people.find(p => p.id === id);
const initials = n => n.trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();
const seatOf = id => Object.keys(state.seats).find(k => state.seats[k] === id) || null;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function seatLabel(key) {
    const [r, side, n] = key.split('-');
    return `Row ${r} ${side === 'T' ? 'Top' : 'Bottom'} ${n}`;
}
function allSeatKeys() {
    const keys = [];
    for (let r = 1; r <= ROWS; r++) {
        for (let n = 1; n <= PER_SIDE; n++) keys.push(`${r}-T-${n}`);
        for (let n = 1; n <= PER_SIDE; n++) keys.push(`${r}-B-${n}`);
    }
    return keys;
}
function toast(msg) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.remove('show'), 1800);
}

/* ---------------- render: sidebar ---------------- */
function renderPeople() {
    const q = $('search').value.trim().toLowerCase();
    const onlyFree = $('onlyFree').checked;
    const list = state.people.filter(p => {
        if (bandFilter !== 'All' && p.band !== bandFilter) return false;
        if (onlyFree && seatOf(p.id)) return false;
        if (q && !(p.name.toLowerCase().includes(q) || p.role.toLowerCase().includes(q))) return false;
        return true;
    });

    $('people').innerHTML = list.map(p => {
        const s = seatOf(p.id);
        return `
      <div class="chip ${p.band} ${s ? 'seated' : ''}" draggable="true" data-id="${p.id}">
        <div class="avatar">${esc(initials(p.name))}</div>
        <div class="meta">
          <div class="nm" title="${esc(p.name)}">${esc(p.name)}</div>
          <div class="rl">${esc(p.role)}</div>
          ${s ? `<div class="where">${seatLabel(s)}</div>` : ''}
        </div>
        <button class="edit" data-edit="${p.id}" title="Edit">&#9998;</button>
      </div>`;
    }).join('') || '<div class="hint">No people found</div>';

    // role suggestions
    const roles = [...new Set(state.people.map(p => p.role))];
    $('roleList').innerHTML = roles.map(r => `<option value="${esc(r)}">`).join('');
}

/* ---------------- render: floor ---------------- */
function seatHTML(key) {
    const pid = state.seats[key];
    const p = pid && personById(pid);
    const no = key.split('-')[2];
    if (p) {
        return `
      <div class="seat filled ${p.band}" draggable="true" data-seat="${key}" title="${esc(p.name)} - ${esc(p.role)}">
        <span class="no">${no}</span>
        <button class="x" data-clear="${key}" title="Remove from seat">&times;</button>
        <div class="avatar">${esc(initials(p.name))}</div>
        <div class="nm">${esc(p.name)}</div>
        <div class="rl">${esc(p.role)}</div>
      </div>`;
    }
    return `
    <div class="seat" data-seat="${key}">
      <span class="no">${no}</span>
      <div class="plus">+</div>
      <div class="empty-t">Empty seat</div>
    </div>`;
}

function renderFloor() {
    let html = '';
    for (let r = 1; r <= ROWS; r++) {
        let top = '', bot = '';
        for (let n = 1; n <= PER_SIDE; n++) {
            top += seatHTML(`${r}-T-${n}`);
            bot += seatHTML(`${r}-B-${n}`);
        }
        html += `
      <div class="row">
        <div class="row-head"><span class="tag">ROW ${r}</span><small>${PER_SIDE * 2} seats</small></div>
        <div class="side">${top}</div>
        <div class="desk"></div>
        <div class="side">${bot}</div>
      </div>`;
    }
    $('floor').innerHTML = html;
    applyFloorSearch();
}

function applyFloorSearch() {
    const q = $('search').value.trim().toLowerCase();
    document.querySelectorAll('.seat').forEach(el => {
        el.classList.remove('hit', 'dim');
        if (!q) return;
        const p = personById(state.seats[el.dataset.seat]);
        const match = p && (p.name.toLowerCase().includes(q) || p.role.toLowerCase().includes(q));
        el.classList.add(match ? 'hit' : 'dim');
    });
}

function renderStats() {
    const seated = Object.values(state.seats).filter(id => personById(id)).length;
    $('statSeated').textContent = seated;
    $('statTotal').textContent = ROWS * PER_SIDE * 2;
}

function renderAll() {
    renderPeople();
    renderFloor();
    renderStats();
    document.body.classList.toggle('dark', state.theme === 'dark');
    $('btnTheme').textContent = state.theme === 'dark' ? 'Light' : 'Dark';
    save();
}

/* ---------------- drag and drop ---------------- */
// payload: { id: personId, from: seatKey | null }
let dragData = null;

document.addEventListener('dragstart', e => {
    const chip = e.target.closest('.chip');
    const seat = e.target.closest('.seat.filled');
    if (chip) {
        dragData = { id: chip.dataset.id, from: null };
        chip.classList.add('dragging');
    } else if (seat) {
        dragData = { id: state.seats[seat.dataset.seat], from: seat.dataset.seat };
        seat.classList.add('dragging');
    } else return;
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', dragData.id);
});

document.addEventListener('dragend', () => {
    dragData = null;
    document.querySelectorAll('.dragging,.over,.drop-over').forEach(el => el.classList.remove('dragging', 'over', 'drop-over'));
});

document.addEventListener('dragover', e => {
    if (!dragData) return;
    const seat = e.target.closest('.seat');
    const side = e.target.closest('#people');
    if (seat || side) {
        e.preventDefault();
        document.querySelectorAll('.over,.drop-over').forEach(el => el.classList.remove('over', 'drop-over'));
        if (seat) seat.classList.add('over');
        if (side) side.classList.add('drop-over');
    }
});

document.addEventListener('drop', e => {
    if (!dragData) return;
    const seat = e.target.closest('.seat');
    const side = e.target.closest('#people');
    if (seat) {
        e.preventDefault();
        placePerson(dragData.id, dragData.from, seat.dataset.seat);
    } else if (side) {
        e.preventDefault();
        if (dragData.from) {
            delete state.seats[dragData.from];
            renderAll();
            toast('Seat freed');
        }
    }
});

function placePerson(personId, fromKey, toKey) {
    if (fromKey === toKey) return;
    const occupant = state.seats[toKey];

    // person may already sit somewhere else (dragged from the list)
    const currentSeat = fromKey || seatOf(personId);
    if (currentSeat) delete state.seats[currentSeat];

    state.seats[toKey] = personId;

    // swap: send the previous occupant to the old seat of the dragged person
    if (occupant && occupant !== personId) {
        if (currentSeat) state.seats[currentSeat] = occupant;
    }
    renderAll();
    const p = personById(personId);
    toast(`${p.name} → ${seatLabel(toKey)}`);
}

/* ---------------- clicks ---------------- */
document.addEventListener('click', e => {
    const clr = e.target.closest('[data-clear]');
    if (clr) {
        delete state.seats[clr.dataset.clear];
        renderAll();
        return;
    }
    const ed = e.target.closest('[data-edit]');
    if (ed) { openModal(ed.dataset.edit); return; }

    // click an empty seat -> quick assign prompt via modal-less selection
    const emptySeat = e.target.closest('.seat:not(.filled)');
    if (emptySeat) quickAssign(emptySeat.dataset.seat);
});

// Double-click a seated person to edit them
document.addEventListener('dblclick', e => {
    const seat = e.target.closest('.seat.filled');
    if (seat) openModal(state.seats[seat.dataset.seat]);
});

function quickAssign(seatKey) {
    const free = state.people.filter(p => !seatOf(p.id));
    if (!free.length) { toast('Everyone already has a seat'); return; }
    const list = free.map((p, i) => `${i + 1}. ${p.name} (${p.role})`).join('\n');
    const ans = prompt(`Assign to ${seatLabel(seatKey)}\nType a number:\n\n${list}`);
    const idx = parseInt(ans, 10) - 1;
    if (free[idx]) placePerson(free[idx].id, null, seatKey);
}

/* ---------------- search / filters ---------------- */
$('search').addEventListener('input', () => { renderPeople(); applyFloorSearch(); });
$('onlyFree').addEventListener('change', renderPeople);
$('filters').addEventListener('click', e => {
    const b = e.target.closest('.pill');
    if (!b) return;
    bandFilter = b.dataset.band;
    document.querySelectorAll('.pill').forEach(x => x.classList.toggle('active', x === b));
    renderPeople();
});

/* ---------------- add / edit person ---------------- */
function openModal(id = null) {
    editingId = id;
    const p = id ? personById(id) : null;
    $('mTitle').textContent = p ? 'Edit person' : 'Add person';
    $('fName').value = p ? p.name : '';
    $('fRole').value = p ? p.role : '';
    $('fBand').value = p ? p.band : 'Junior';
    $('mDelete').hidden = !p;
    $('modal').classList.add('show');
    $('fName').focus();
}
function closeModal() { $('modal').classList.remove('show'); editingId = null; }

$('btnAdd').onclick = () => openModal();
$('mCancel').onclick = closeModal;
$('modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });

$('mSave').onclick = () => {
    const name = $('fName').value.trim();
    const role = $('fRole').value.trim() || 'Team member';
    const band = $('fBand').value;
    if (!name) { toast('Please enter a name'); return; }
    if (editingId) {
        Object.assign(personById(editingId), { name, role, band });
    } else {
        state.people.push({ id: uid(), name, role, band });
    }
    closeModal();
    renderAll();
    toast('Saved');
};

$('mDelete').onclick = () => {
    if (!editingId) return;
    if (!confirm('Delete this person from the team list?')) return;
    const seat = seatOf(editingId);
    if (seat) delete state.seats[seat];
    state.people = state.people.filter(p => p.id !== editingId);
    closeModal();
    renderAll();
};

/* ---------------- toolbar buttons ---------------- */
$('btnAuto').onclick = () => {
    const free = state.people.filter(p => !seatOf(p.id));
    const empty = allSeatKeys().filter(k => !state.seats[k]);
    free.slice(0, empty.length).forEach((p, i) => { state.seats[empty[i]] = p.id; });
    renderAll();
    toast('Auto arranged');
};

$('btnReset').onclick = () => {
    if (!confirm('Clear all seat assignments? (Team list stays)')) return;
    state.seats = {};
    renderAll();
};

$('btnTheme').onclick = () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    renderAll();
};

$('btnPrint').onclick = () => window.print();

$('btnExport').onclick = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'seating-plan.json';
    a.click();
    URL.revokeObjectURL(a.href);
};

$('btnImport').onclick = () => $('fileInput').click();
$('fileInput').addEventListener('change', e => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
        try {
            const s = JSON.parse(reader.result);
            if (!s.people || !s.seats) throw new Error('bad file');
            state = s;
            renderAll();
            toast('Imported');
        } catch (err) {
            toast('Invalid file');
        }
    };
    reader.readAsText(file);
    e.target.value = '';
});

/* ---------------- start ---------------- */
renderAll();