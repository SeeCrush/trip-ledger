// ==========================================
// MAIN APPLICATION STATE, UI & LOGIC
// ==========================================
import {
    appId, auth, db,
    signInAnonymously, signInWithCustomToken,
    doc, setDoc, onSnapshot, collection,
    updateSyncBadge, saveTripDoc, deleteTripDoc,
    saveMemberDoc, deleteMemberDoc,
    saveAuthConfigDoc, saveDepositInfoDoc
} from './firebase.js';
import { INITIAL_DIRECTORY, INITIAL_TRIPS } from './data.js';

let isInitialSeedDone = false;
let directoryLoaded = false;
let tripsLoaded = false;

let state = {
    directory: [],
    trips: [],
    activeTripId: localStorage.getItem('campus_ledger_active_trip') || '',
    activeTab: 'expenses',
    rosterCollapsed: false,
    role: localStorage.getItem('campus_ledger_role') || null,
    roleLabel: localStorage.getItem('campus_ledger_role_label') || 'User',
    authSettings: {
        superPin: '6565',
        recoveryWord: 'LPE',
        adminPins: []
    },
    depositInfo: {
        bankName: 'Commercial Bank / BOC',
        accountName: 'KD.T.N. Kodagoda',
        accountNumber: 'Update via Admin Edit',
        note: 'Put your name as reference & send the receipt to WhatsApp',
        waGroupUrl: ''
    },
    calYear: 2026,
    calMonth: 11,
    calStart: '2026-12-25',
    calEnd: '2026-12-26',
    calSelectingEnd: false
};

// ==========================================
// UTILITY & HELPER FUNCTIONS
// ==========================================
function formatCurrency(val) {
    const num = Number(val) || 0;
    return 'LKR ' + num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function getActiveTrip() {
    return state.trips.find(t => t.id === state.activeTripId) || state.trips[0] || null;
}

function getTripStartDate(trip) {
    if (!trip || !trip.date) return '0000-00-00';
    return trip.date.split('_')[0] || '0000-00-00';
}

function sortTripsLatestFirst(tripsList) {
    return tripsList.sort((a, b) => {
        const dateA = getTripStartDate(a);
        const dateB = getTripStartDate(b);
        if (dateB !== dateA) return dateB.localeCompare(dateA);
        return (a.order || 99) - (b.order || 99);
    });
}

function getMemberInfo(memberId) {
    if (memberId === 'pool_transfer' || memberId === 'pool') {
        return { id: memberId, name: 'Trip Pool (Carry Forward)', nickname: 'Pool', color: 'from-amber-500 to-orange-600' };
    }
    const found = state.directory.find(m => m.id === memberId);
    if (found) return found;
    return { id: memberId, name: memberId, nickname: memberId, color: 'from-slate-500 to-slate-600' };
}

function isAdminRole() {
    return state.role === 'admin' || state.role === 'super';
}

function showToast(msg) {
    const toast = document.getElementById('toast-notification');
    const msgEl = document.getElementById('toast-message');
    if (!toast || !msgEl) return;
    msgEl.textContent = msg;
    toast.classList.remove('translate-y-24', 'opacity-0');
    clearTimeout(window._toastTimer);
    window._toastTimer = setTimeout(() => {
        toast.classList.add('translate-y-24', 'opacity-0');
    }, 2800);
}

function copyTextToClipboard(text, successMsg = 'Copied to clipboard!') {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    try {
        document.execCommand('copy');
        showToast(successMsg);
    } catch (err) {
        console.error('Copy failed:', err);
    }
    document.body.removeChild(ta);
}

// ==========================================
// ROLE & AUTHENTICATION HANDLERS
// ==========================================
function applyRoleUI() {
    const loginScreen = document.getElementById('login-screen');
    const appShell = document.getElementById('app-shell');
    const roleBadge = document.getElementById('role-badge');

    if (!state.role) {
        loginScreen.classList.remove('hidden');
        appShell.classList.add('hidden');
        return;
    }

    loginScreen.classList.add('hidden');
    appShell.classList.remove('hidden');

    if (state.role === 'super') {
        roleBadge.textContent = 'Super Admin';
        roleBadge.className = 'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30';
    } else if (state.role === 'admin') {
        roleBadge.textContent = `Organizer (${state.roleLabel})`;
        roleBadge.className = 'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30';
    } else {
        roleBadge.textContent = 'Crew Member';
        roleBadge.className = 'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30';
    }

    document.querySelectorAll('.admin-only').forEach(el => {
        if (isAdminRole()) el.classList.remove('hidden');
        else el.classList.add('hidden');
    });

    document.querySelectorAll('.super-admin-only').forEach(el => {
        if (state.role === 'super') el.classList.remove('hidden');
        else el.classList.add('hidden');
    });
}

function loginAsUser() {
    state.role = 'user';
    state.roleLabel = 'Crew Member';
    localStorage.setItem('campus_ledger_role', 'user');
    localStorage.setItem('campus_ledger_role_label', 'Crew Member');
    applyRoleUI();
    renderAll();
    showToast('Logged in as Crew Member');
}

function handleAdminLogin(e) {
    e.preventDefault();
    const pin = document.getElementById('login-pin-input').value.trim();
    if (pin === state.authSettings.superPin) {
        state.role = 'super';
        state.roleLabel = 'Super Admin';
        localStorage.setItem('campus_ledger_role', 'super');
        localStorage.setItem('campus_ledger_role_label', 'Super Admin');
        document.getElementById('login-pin-input').value = '';
        applyRoleUI();
        renderAll();
        showToast('Welcome back, Super Admin!');
        return;
    }
    const matchedAdmin = (state.authSettings.adminPins || []).find(a => a.pin === pin);
    if (matchedAdmin) {
        state.role = 'admin';
        state.roleLabel = matchedAdmin.label || 'Organizer';
        localStorage.setItem('campus_ledger_role', 'admin');
        localStorage.setItem('campus_ledger_role_label', state.roleLabel);
        document.getElementById('login-pin-input').value = '';
        applyRoleUI();
        renderAll();
        showToast(`Unlocked as ${state.roleLabel}`);
        return;
    }
    showToast('Invalid PIN! Please try again.');
}

function logoutSession() {
    state.role = null;
    localStorage.removeItem('campus_ledger_role');
    localStorage.removeItem('campus_ledger_role_label');
    applyRoleUI();
}

function toggleRecoveryBox() {
    document.getElementById('recovery-panel').classList.toggle('hidden');
}

async function handleRecoverSuperPin(e) {
    e.preventDefault();
    const word = document.getElementById('recovery-word-input').value.trim();
    if (word.toLowerCase() === (state.authSettings.recoveryWord || 'LPE').toLowerCase()) {
        state.authSettings.superPin = '6565';
        await saveAuthConfigDoc(state.authSettings);
        document.getElementById('recovery-word-input').value = '';
        document.getElementById('recovery-panel').classList.add('hidden');
        showToast('Super Admin PIN has been reset to default.');
    } else {
        showToast('Incorrect recovery word.');
    }
}

function openPinManagerModal() {
    if (state.role !== 'super') return;
    document.getElementById('super-pin-edit').value = state.authSettings.superPin || '6565';
    document.getElementById('recovery-word-edit').value = state.authSettings.recoveryWord || 'LPE';
    renderAdminPinsList();
    origOpenModal('pin-manager-modal');
}

function renderAdminPinsList() {
    const container = document.getElementById('admin-pins-list');
    if (!container) return;
    const pins = state.authSettings.adminPins || [];
    if (pins.length === 0) {
        container.innerHTML = '<p class="text-xs text-slate-500 py-2">No additional organizer PINs created yet.</p>';
        return;
    }
    container.innerHTML = pins.map((p, idx) => `
        <div class="flex items-center justify-between p-2.5 rounded-xl bg-slate-900 border border-slate-800">
            <div>
                <span class="text-xs font-semibold text-white">${p.label}</span>
                <span class="ml-2 px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-mono text-xs">${p.pin}</span>
            </div>
            <button type="button" onclick="deleteAdminPin(${idx})" class="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/15">
                <i data-lucide="trash-2" class="w-4 h-4"></i>
            </button>
        </div>
    `).join('');
    lucide.createIcons();
}

async function handleCreateAdminPin(e) {
    e.preventDefault();
    if (state.role !== 'super') return;
    const label = document.getElementById('new-admin-label').value.trim();
    const pin = document.getElementById('new-admin-pin').value.trim();
    if (!label || !pin) return;
    state.authSettings.adminPins = [...(state.authSettings.adminPins || []), { label, pin }];
    await saveAuthConfigDoc(state.authSettings);
    document.getElementById('new-admin-label').value = '';
    document.getElementById('new-admin-pin').value = '';
    renderAdminPinsList();
    showToast(`PIN created for ${label}`);
}

async function deleteAdminPin(idx) {
    if (state.role !== 'super') return;
    state.authSettings.adminPins.splice(idx, 1);
    await saveAuthConfigDoc(state.authSettings);
    renderAdminPinsList();
    showToast('Organizer PIN removed');
}

async function handleUpdateSuperSecurity(e) {
    e.preventDefault();
    if (state.role !== 'super') return;
    const newPin = document.getElementById('super-pin-edit').value.trim();
    const newWord = document.getElementById('recovery-word-edit').value.trim();
    if (!newPin || !newWord) return;
    state.authSettings.superPin = newPin;
    state.authSettings.recoveryWord = newWord;
    await saveAuthConfigDoc(state.authSettings);
    showToast('Super Admin security updated!');
}

// ==========================================
// INITIALIZATION & FIRESTORE LISTENERS
// ==========================================
async function checkAndSeedIfNeeded(isTripsEmpty) {
    if (isInitialSeedDone || !auth.currentUser) return;
    isInitialSeedDone = true;

    if (state.directory.length === 0) {
        state.directory = [...INITIAL_DIRECTORY];
        for (const m of state.directory) {
            await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'directory', m.id), m);
        }
        await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'directory'), { members: state.directory });
    }

    if (isTripsEmpty) {
        state.trips = [...INITIAL_TRIPS];
        for (const t of state.trips) {
            await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'trips', t.id), t);
        }
        if (!state.activeTripId && state.trips.length > 0) {
            state.activeTripId = state.trips[0].id;
        }
    }
    renderAll();
}

async function initFirebaseSync() {
    try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
            await signInWithCustomToken(auth, __initial_auth_token);
        } else {
            await signInAnonymously(auth);
        }
        if (!auth.currentUser) return;
        updateSyncBadge('live');

        const dirColRef = collection(db, 'artifacts', appId, 'public', 'data', 'directory');
        onSnapshot(dirColRef, (snapshot) => {
            const loadedMembers = [];
            snapshot.forEach(d => loadedMembers.push({ id: d.id, ...d.data() }));
            if (loadedMembers.length > 0) {
                state.directory = loadedMembers.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
            } else if (!directoryLoaded) {
                state.directory = [...INITIAL_DIRECTORY];
            }
            directoryLoaded = true;
            renderAll();
        }, (err) => console.error('Directory listener error:', err));

        const tripsColRef = collection(db, 'artifacts', appId, 'public', 'data', 'trips');
        onSnapshot(tripsColRef, (snapshot) => {
            const loadedTrips = [];
            snapshot.forEach(d => loadedTrips.push({ id: d.id, ...d.data() }));
            sortTripsLatestFirst(loadedTrips);

            if (loadedTrips.length === 0 && !tripsLoaded) {
                tripsLoaded = true;
                checkAndSeedIfNeeded(true);
                return;
            }
            tripsLoaded = true;
            state.trips = loadedTrips;
            if (!state.activeTripId || !state.trips.some(t => t.id === state.activeTripId)) {
                state.activeTripId = state.trips[0]?.id || '';
            }
            renderAll();
        }, (err) => console.error('Trips listener error:', err));

        const authDocRef = doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'authConfig');
        onSnapshot(authDocRef, (snap) => {
            if (snap.exists()) state.authSettings = { ...state.authSettings, ...snap.data() };
        }, (err) => console.error('Auth listener error:', err));

        const depositDocRef = doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'depositInfo');
        onSnapshot(depositDocRef, (snap) => {
            if (snap.exists()) state.depositInfo = { ...state.depositInfo, ...snap.data() };
        }, (err) => console.error('Deposit listener error:', err));
    } catch (err) {
        console.error('Firebase Init Error:', err);
        updateSyncBadge('error');
        if (state.directory.length === 0) state.directory = [...INITIAL_DIRECTORY];
        if (state.trips.length === 0) {
            state.trips = sortTripsLatestFirst([...INITIAL_TRIPS]);
            state.activeTripId = state.trips[0].id;
        }
        renderAll();
    }
}

// ==========================================
// METRICS & SETTLEMENT ENGINE
// ==========================================
function calculateTripMetrics(trip) {
    if (!trip) {
        return {
            totalExpenses: 0, poolExpenses: 0, outOfPocketTotal: 0, unsettledOutOfPocket: 0,
            totalCollected: 0, poolCashLeft: 0, perHeadShare: 0, activeCount: 0,
            poolOnlyCarryIn: 0, transferredOutTotal: 0, memberStats: [], settlements: []
        };
    }

    const expenses = trip.expenses || [];
    const collections = trip.collections || [];
    const roster = trip.roster || [];

    let totalExpenses = 0;
    let poolExpenses = 0;
    let outOfPocketTotal = 0;
    const directPaidByMember = {};

    expenses.forEach(exp => {
        const amt = Number(exp.amount) || 0;
        totalExpenses += amt;
        if (!exp.paidBy || exp.paidBy === 'pool') {
            poolExpenses += amt;
        } else {
            outOfPocketTotal += amt;
            directPaidByMember[exp.paidBy] = (directPaidByMember[exp.paidBy] || 0) + amt;
        }
    });

    let totalCollected = 0;
    let poolOnlyCarryIn = 0;
    let transferredOutTotal = 0;
    let poolReimbursementsTotal = 0;
    const poolPaidByMember = {};
    const reimbursedByMember = {};

    collections.forEach(col => {
        const amt = Number(col.amount) || 0;
        const deduct = Number(col.deduct) || 0;
        totalCollected += amt;

        if (col.method === 'Carry Forward In' && (col.memberId === 'pool_transfer' || col.memberId === 'pool')) {
            poolOnlyCarryIn += amt;
        } else if (col.method === 'Carry Forward Out') {
            transferredOutTotal += Math.abs(amt);
            if (col.memberId && col.memberId !== 'pool_transfer' && col.memberId !== 'pool') {
                poolPaidByMember[col.memberId] = (poolPaidByMember[col.memberId] || 0) + amt;
            }
        } else if (col.method === 'Pool Reimbursement') {
            poolReimbursementsTotal += Math.abs(amt);
            if (col.memberId) {
                reimbursedByMember[col.memberId] = (reimbursedByMember[col.memberId] || 0) + Math.abs(amt);
            }
        } else if (col.memberId) {
            poolPaidByMember[col.memberId] = (poolPaidByMember[col.memberId] || 0) + amt + deduct;
        }
    });

    const activeRoster = roster.filter(r => !r.absent);
    const activeCount = activeRoster.length;
    const netSplitCost = Math.max(0, totalExpenses - poolOnlyCarryIn);
    const perHeadShare = activeCount > 0 ? netSplitCost / activeCount : 0;

    let poolCashLeft = totalCollected - poolExpenses;
    if (Math.abs(poolCashLeft) < 0.05) poolCashLeft = 0;

    const unsettledOutOfPocket = Math.max(0, outOfPocketTotal - poolReimbursementsTotal);

    const memberStats = roster.map(r => {
        const info = getMemberInfo(r.memberId);
        const poolContrib = poolPaidByMember[r.memberId] || 0;
        const directContrib = directPaidByMember[r.memberId] || 0;
        const reimbursed = reimbursedByMember[r.memberId] || 0;
        const totalPaid = poolContrib + directContrib - reimbursed;
        const fairShare = r.absent ? 0 : perHeadShare;
        const netBalance = totalPaid - fairShare;
        return {
            memberId: r.memberId, name: info.name, nickname: info.nickname, color: info.color,
            absent: !!r.absent, poolContrib, directContrib, totalPaid, fairShare, netBalance
        };
    });

    const debtors = memberStats
        .filter(m => m.netBalance < -0.05)
        .map(m => ({ ...m, remaining: Math.abs(m.netBalance) }))
        .sort((a, b) => b.remaining - a.remaining);

    const creditors = memberStats
        .filter(m => m.netBalance > 0.05)
        .map(m => ({ ...m, remaining: m.netBalance }))
        .sort((a, b) => b.remaining - a.remaining);

    const settlements = [];
    let availablePoolForReimburse = Math.max(0, poolCashLeft);

    creditors.forEach(cred => {
        if (availablePoolForReimburse > 0.05 && cred.remaining > 0.05) {
            const payAmt = Math.min(availablePoolForReimburse, cred.remaining);
            settlements.push({
                fromId: 'pool', fromName: 'Collected Pool',
                toId: cred.memberId, toName: cred.name,
                amount: payAmt, type: 'pool_reimburse'
            });
            availablePoolForReimburse -= payAmt;
            cred.remaining -= payAmt;
        }
    });

    let dIdx = 0, cIdx = 0;
    while (dIdx < debtors.length && cIdx < creditors.length) {
        const d = debtors[dIdx];
        const c = creditors[cIdx];
        const transfer = Math.min(d.remaining, c.remaining);
        if (transfer > 0.05) {
            settlements.push({
                fromId: d.memberId, fromName: d.name,
                toId: c.memberId, toName: c.name,
                amount: transfer, type: 'p2p'
            });
        }
        d.remaining -= transfer;
        c.remaining -= transfer;
        if (d.remaining <= 0.05) dIdx++;
        if (c.remaining <= 0.05) cIdx++;
    }

    debtors.forEach(d => {
        if (d.remaining > 0.05) {
            settlements.push({
                fromId: d.memberId, fromName: d.name,
                toId: 'pool', toName: 'Collected Pool',
                amount: d.remaining, type: 'pool_collect'
            });
        }
    });

    return {
        totalExpenses, poolExpenses, outOfPocketTotal, unsettledOutOfPocket,
        totalCollected, poolCashLeft, perHeadShare, activeCount,
        poolOnlyCarryIn, transferredOutTotal, memberStats, settlements
    };
}

// ==========================================
// RENDERING FUNCTIONS
// ==========================================
function renderAll() {
    renderTripDropdown();
    renderKPIs();
    renderExpenses();
    renderCrewAndCollections();
    renderSettlements();
    renderDirectory();
    applyRoleUI();
    lucide.createIcons();
}

function renderTripDropdown() {
    const trip = getActiveTrip();
    const labelEl = document.getElementById('trip-dropdown-selected-label');
    const countEl = document.getElementById('trip-dropdown-count');
    const menuEl = document.getElementById('trip-dropdown-menu');
    const locTextEl = document.getElementById('trip-location-text');
    const mapLinkEl = document.getElementById('trip-map-link');

    if (countEl) countEl.textContent = `${state.trips.length} Trip${state.trips.length === 1 ? '' : 's'}`;
    if (labelEl) {
        labelEl.innerHTML = trip
            ? `${trip.title} <span class="hidden sm:inline text-slate-400 font-normal text-xs ml-1">• ${(trip.date || '').replace('_', ' to ')}</span>`
            : 'No Trips Available';
    }

    if (locTextEl) {
        if (trip && trip.location && trip.location.trim()) {
            locTextEl.textContent = trip.location.trim();
            locTextEl.className = 'font-semibold text-teal-200 truncate';
        } else {
            locTextEl.textContent = 'Not set yet';
            locTextEl.className = 'italic text-slate-500 truncate';
        }
    }

    if (mapLinkEl) {
        if (trip && trip.mapUrl && trip.mapUrl.trim()) {
            mapLinkEl.href = trip.mapUrl.trim();
            mapLinkEl.classList.remove('hidden');
        } else {
            mapLinkEl.href = '#';
            mapLinkEl.classList.add('hidden');
        }
    }

    if (menuEl) {
        menuEl.innerHTML = state.trips.map(t => {
            const isSelected = trip && t.id === trip.id;
            return `
                <button type="button" onclick="selectTrip('${t.id}')" class="w-full px-3 py-2.5 rounded-xl flex items-center justify-between text-left transition-all ${isSelected ? 'bg-teal-600/25 border border-teal-500/40 text-white' : 'hover:bg-slate-900 text-slate-300'}">
                    <div class="min-w-0">
                        <div class="text-xs sm:text-sm font-semibold truncate">${t.title}</div>
                        <div class="text-[10px] text-slate-400">${(t.date || '').replace('_', ' to ')} • ${(t.roster || []).length} crew${t.location ? ` • 📍 ${t.location}` : ''}</div>
                    </div>
                    ${isSelected ? '<i data-lucide="check" class="w-4 h-4 text-teal-400 shrink-0"></i>' : ''}
                </button>
            `;
        }).join('');
    }
}

function toggleTripDropdown(e) {
    if (e) e.stopPropagation();
    const menu = document.getElementById('trip-dropdown-menu');
    const chevron = document.getElementById('trip-dropdown-chevron');
    menu.classList.toggle('hidden');
    chevron.classList.toggle('rotate-180');
}

document.addEventListener('click', (e) => {
    const wrap = document.getElementById('custom-trip-dropdown-wrap');
    const menu = document.getElementById('trip-dropdown-menu');
    const chevron = document.getElementById('trip-dropdown-chevron');
    if (wrap && menu && !wrap.contains(e.target)) {
        menu.classList.add('hidden');
        if (chevron) chevron.classList.remove('rotate-180');
    }
});

function selectTrip(tripId) {
    state.activeTripId = tripId;
    localStorage.setItem('campus_ledger_active_trip', tripId);
    document.getElementById('trip-dropdown-menu').classList.add('hidden');
    document.getElementById('trip-dropdown-chevron').classList.remove('rotate-180');
    renderAll();
}

function switchTab(tabName) {
    state.activeTab = tabName;
    document.querySelectorAll('.tab-btn').forEach(btn => {
        if (btn.dataset.tab === tabName) {
            btn.className = 'tab-btn flex-1 min-w-[115px] py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold bg-gradient-to-r from-teal-500 to-cyan-600 text-slate-950 shadow-lg shadow-teal-500/25 transition-all flex items-center justify-center gap-2 scale-[1.01]';
        } else {
            btn.className = 'tab-btn flex-1 min-w-[115px] py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold text-slate-400 hover:text-teal-200 transition-all flex items-center justify-center gap-2';
        }
    });

    document.querySelectorAll('.tab-panel').forEach(panel => panel.classList.add('hidden'));
    const activePanel = document.getElementById(`panel-${tabName}`);
    if (activePanel) activePanel.classList.remove('hidden');
    lucide.createIcons();
}

function renderKPIs() {
    const container = document.getElementById('kpi-grid');
    if (!container) return;
    const trip = getActiveTrip();
    const m = calculateTripMetrics(trip);
    const expCount = trip ? (trip.expenses || []).length : 0;

    container.innerHTML = `
        <div class="glass-card rounded-2xl border border-slate-800/80 p-4 space-y-2">
            <div class="flex items-center justify-between">
                <span class="text-xs font-medium text-slate-400">Total Expenses</span>
                <span class="w-7 h-7 rounded-lg bg-rose-500/15 text-rose-400 flex items-center justify-center"><i data-lucide="receipt" class="w-4 h-4"></i></span>
            </div>
            <div class="font-display text-lg sm:text-2xl font-extrabold text-white">${formatCurrency(m.totalExpenses)}</div>
            <div class="text-[11px] text-slate-400">${expCount} items recorded</div>
        </div>
        <div class="glass-card rounded-2xl border border-slate-800/80 p-4 space-y-2">
            <div class="flex items-center justify-between">
                <span class="text-xs font-medium text-slate-400">Pool Cash Left</span>
                <span class="w-7 h-7 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center"><i data-lucide="wallet" class="w-4 h-4"></i></span>
            </div>
            <div class="font-display text-lg sm:text-2xl font-extrabold ${m.poolCashLeft < 0 ? 'text-rose-400' : 'text-emerald-400'}">${formatCurrency(m.poolCashLeft)}</div>
            <div class="text-[11px] text-slate-400">
                Funds collected: <span class="font-bold text-slate-200">${formatCurrency(m.totalCollected)}</span>
                ${m.transferredOutTotal > 0 ? `<div class="text-amber-400 mt-0.5">Transferred out: ${formatCurrency(m.transferredOutTotal)}</div>` : ''}
            </div>
        </div>
        <div class="glass-card rounded-2xl border border-slate-800/80 p-4 space-y-2">
            <div class="flex items-center justify-between">
                <span class="text-xs font-medium text-slate-400">Per Head Share</span>
                <span class="w-7 h-7 rounded-lg bg-teal-500/15 text-teal-400 flex items-center justify-center"><i data-lucide="users" class="w-4 h-4"></i></span>
            </div>
            <div class="font-display text-lg sm:text-2xl font-extrabold text-teal-300">${formatCurrency(m.perHeadShare)}</div>
            <div class="text-[11px] text-slate-400">
                Split across ${m.activeCount} active crew
                ${m.poolOnlyCarryIn > 0 ? `<div class="text-emerald-400 mt-0.5">After ${formatCurrency(m.poolOnlyCarryIn)} carry-forward</div>` : ''}
            </div>
        </div>
        <div class="glass-card rounded-2xl border border-slate-800/80 p-4 space-y-2">
            <div class="flex items-center justify-between">
                <span class="text-xs font-medium text-slate-400">Out-of-Pocket Paid</span>
                <span class="w-7 h-7 rounded-lg bg-amber-500/15 text-amber-400 flex items-center justify-center"><i data-lucide="hand-coins" class="w-4 h-4"></i></span>
            </div>
            <div class="font-display text-lg sm:text-2xl font-extrabold text-amber-400">${formatCurrency(m.unsettledOutOfPocket)}</div>
            <div class="text-[11px] text-slate-400">Pending reimbursement (Total: ${formatCurrency(m.outOfPocketTotal)})</div>
        </div>
    `;
}

function renderExpenses() {
    const listEl = document.getElementById('expenses-list');
    if (!listEl) return;
    const trip = getActiveTrip();
    if (!trip) {
        listEl.innerHTML = '<div class="glass-card rounded-2xl border border-slate-800 p-8 text-center text-xs text-slate-400">No trip selected.</div>';
        return;
    }

    const query = (document.getElementById('expense-search')?.value || '').toLowerCase();
    const cat = document.getElementById('expense-filter-cat')?.value || 'ALL';

    const filtered = (trip.expenses || []).filter(exp => {
        const matchesQuery = (exp.title || '').toLowerCase().includes(query) || (exp.note || '').toLowerCase().includes(query);
        const matchesCat = cat === 'ALL' || exp.category === cat;
        return matchesQuery && matchesCat;
    });

    if (filtered.length === 0) {
        listEl.innerHTML = '<div class="glass-card rounded-2xl border border-slate-800 p-8 text-center text-xs text-slate-400">No expenses recorded matching your filter.</div>';
        return;
    }

    listEl.innerHTML = filtered.map(exp => {
        const isPool = !exp.paidBy || exp.paidBy === 'pool';
        const payerName = isPool ? 'Collected Pool' : getMemberInfo(exp.paidBy).name;
        return `
            <div class="glass-card rounded-2xl border border-slate-800/80 p-3.5 sm:p-4 flex items-center justify-between gap-3 hover:border-slate-700 transition-all">
                <div class="min-w-0 space-y-1">
                    <div class="flex flex-wrap items-center gap-2">
                        <span class="font-semibold text-white text-xs sm:text-sm">${exp.title}</span>
                        <span class="px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-800 text-slate-300 border border-slate-700">${exp.category || 'Other'}</span>
                        <span class="px-2 py-0.5 rounded-full text-[10px] font-semibold ${isPool ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/25' : 'bg-amber-500/15 text-amber-300 border border-amber-500/25'}">
                            Paid by: ${payerName}
                        </span>
                    </div>
                    ${exp.note ? `<p class="text-[11px] text-slate-400 truncate">${exp.note}</p>` : ''}
                </div>
                <div class="flex items-center gap-2 shrink-0">
                    <span class="font-display font-bold text-white text-xs sm:text-sm">${formatCurrency(exp.amount)}</span>
                    <div class="admin-only ${isAdminRole() ? '' : 'hidden'} flex items-center gap-1">
                        <button onclick="openEditExpenseModal('${exp.id}')" class="p-1.5 rounded-lg text-slate-400 hover:text-teal-300 hover:bg-teal-500/15 transition-colors" title="Edit Expense"><i data-lucide="pencil" class="w-4 h-4"></i></button>
                        <button onclick="deleteExpense('${exp.id}')" class="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/15 transition-colors" title="Delete Expense"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

function toggleRosterSection() {
    state.rosterCollapsed = !state.rosterCollapsed;
    const wrapper = document.getElementById('trip-roster-wrapper');
    const chevron = document.getElementById('roster-collapse-chevron');
    if (wrapper) wrapper.classList.toggle('hidden', state.rosterCollapsed);
    if (chevron) chevron.classList.toggle('-rotate-90', state.rosterCollapsed);
}

function renderCrewAndCollections() {
    const trip = getActiveTrip();
    const rosterList = document.getElementById('trip-roster-list');
    const colList = document.getElementById('collections-list');
    const badge = document.getElementById('roster-count-badge');

    if (!trip || !rosterList || !colList) return;

    const metrics = calculateTripMetrics(trip);
    if (badge) badge.textContent = `${metrics.memberStats.length} Members`;

    if (metrics.memberStats.length === 0) {
        rosterList.innerHTML = '<div class="col-span-full glass-card rounded-2xl border border-slate-800 p-6 text-center text-xs text-slate-400">No members added to this trip yet.</div>';
    } else {
        rosterList.innerHTML = metrics.memberStats.map(m => {
            const initials = (m.name || 'M').slice(0, 2).toUpperCase();
            return `
                <div class="glass-card rounded-2xl border ${m.absent ? 'border-slate-800/50 opacity-60' : 'border-slate-800/80'} p-3.5 space-y-3">
                    <div class="flex items-center justify-between gap-2">
                        <div class="flex items-center gap-2.5 min-w-0">
                            <div class="w-9 h-9 rounded-xl bg-gradient-to-br ${m.color || 'from-teal-500 to-cyan-600'} text-white font-display font-bold text-xs flex items-center justify-center shrink-0">${initials}</div>
                            <div class="min-w-0">
                                <div class="text-xs sm:text-sm font-bold text-white truncate">${m.name}</div>
                                <div class="text-[10px] font-semibold ${m.absent ? 'text-rose-400' : 'text-emerald-400'}">${m.absent ? 'Absent' : 'Attending'}</div>
                            </div>
                        </div>
                        <div class="admin-only ${isAdminRole() ? '' : 'hidden'} flex items-center gap-1">
                            <button onclick="toggleMemberAbsent('${m.memberId}')" class="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[10px] font-semibold text-slate-300">${m.absent ? 'Present' : 'Absent'}</button>
                            <button onclick="removeMemberFromRoster('${m.memberId}')" class="p-1 rounded-lg text-slate-500 hover:text-rose-400"><i data-lucide="x" class="w-3.5 h-3.5"></i></button>
                        </div>
                    </div>
                    <div class="grid grid-cols-3 gap-1 pt-2 border-t border-slate-800/80 text-[10px]">
                        <div><span class="text-slate-400 block">Collected</span><span class="font-bold text-white">${formatCurrency(m.poolContrib)}</span></div>
                        <div><span class="text-slate-400 block">Direct Paid</span><span class="font-bold text-amber-300">${formatCurrency(m.directContrib)}</span></div>
                        <div class="text-right"><span class="text-slate-400 block">Net Balance</span><span class="font-bold ${m.netBalance >= 0 ? 'text-emerald-400' : 'text-rose-400'}">${m.netBalance >= 0 ? '+' : ''}${formatCurrency(m.netBalance)}</span></div>
                    </div>
                    <button onclick="openRecordCollectionModal('${m.memberId}')" class="admin-only ${isAdminRole() ? '' : 'hidden'} w-full py-1.5 rounded-xl bg-teal-500/15 hover:bg-teal-500/25 text-teal-300 border border-teal-500/25 text-[11px] font-semibold transition-all">+ Collect Money</button>
                </div>
            `;
        }).join('');
    }

    const cols = [...(trip.collections || [])].reverse();
    if (cols.length === 0) {
        colList.innerHTML = '<div class="glass-card rounded-2xl border border-slate-800 p-6 text-center text-xs text-slate-400">No funds collected yet.</div>';
    } else {
        colList.innerHTML = cols.map(c => {
            const info = getMemberInfo(c.memberId);
            const amt = Number(c.amount) || 0;
            const deduct = Number(c.deduct) || 0;
            return `
                <div class="glass-card rounded-2xl border border-slate-800/80 p-3.5 flex items-center justify-between gap-3">
                    <div class="min-w-0">
                        <div class="flex flex-wrap items-center gap-2">
                            <span class="text-xs sm:text-sm font-semibold text-white">${info.name}</span>
                            <span class="px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-800 text-slate-300">${c.method || 'Cash'}</span>
                            ${deduct > 0 ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-500/15 text-amber-300">+${formatCurrency(deduct)} credit</span>` : ''}
                        </div>
                        <div class="text-[11px] text-slate-400 mt-0.5">${c.date || ''}${c.note ? ` • ${c.note}` : ''}</div>
                    </div>
                    <div class="flex items-center gap-2 shrink-0">
                        <span class="font-display font-bold text-xs sm:text-sm ${amt < 0 ? 'text-amber-400' : 'text-emerald-400'}">${formatCurrency(amt)}</span>
                        <div class="admin-only ${isAdminRole() ? '' : 'hidden'} flex items-center gap-1">
                            <button onclick="openEditCollectionModal('${c.id}')" class="p-1.5 rounded-lg text-slate-400 hover:text-teal-300 hover:bg-teal-500/15" title="Edit Entry"><i data-lucide="pencil" class="w-4 h-4"></i></button>
                            <button onclick="deleteCollection('${c.id}')" class="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/15" title="Delete Entry"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    }
}

function renderSettlements() {
    const tableBody = document.getElementById('settlement-table-body');
    const directList = document.getElementById('direct-settlements-list');
    const trip = getActiveTrip();
    if (!tableBody || !directList || !trip) return;

    const metrics = calculateTripMetrics(trip);
    tableBody.innerHTML = metrics.memberStats.map(m => {
        let statusHtml = '<span class="text-slate-300 font-semibold">Settled ✓</span>';
        if (m.absent) statusHtml = '<span class="text-slate-500">Absent</span>';
        else if (m.netBalance > 0.05) statusHtml = `<span class="text-emerald-400 font-bold">Gets ${formatCurrency(m.netBalance)}</span>`;
        else if (m.netBalance < -0.05) statusHtml = `<span class="text-rose-400 font-bold">Pays ${formatCurrency(Math.abs(m.netBalance))}</span>`;
        return `
            <tr class="border-b border-slate-800/60 hover:bg-slate-900/40 text-xs sm:text-sm">
                <td class="py-3 px-3 font-medium text-white">${m.name}</td>
                <td class="py-3 px-3 text-right text-slate-300">${formatCurrency(m.totalPaid)}</td>
                <td class="py-3 px-3 text-right text-slate-400">${formatCurrency(m.fairShare)}</td>
                <td class="py-3 px-3 text-right">${statusHtml}</td>
            </tr>
        `;
    }).join('');

    if (metrics.settlements.length === 0) {
        directList.innerHTML = `<div class="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 text-center text-xs sm:text-sm font-semibold text-emerald-300">All accounts are balanced! No pending transfers.</div>`;
    } else {
        directList.innerHTML = metrics.settlements.map((s, idx) => `
            <div class="glass-card rounded-2xl border border-slate-800/80 p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div class="flex items-center gap-2 text-xs sm:text-sm">
                    <span class="font-bold text-rose-300">${s.fromName}</span>
                    <i data-lucide="arrow-right" class="w-4 h-4 text-slate-500"></i>
                    <span class="font-bold text-emerald-300">${s.toName}</span>
                </div>
                <div class="flex items-center gap-2.5">
                    <span class="font-display font-bold text-white text-xs sm:text-sm">${formatCurrency(s.amount)}</span>
                    <button onclick="markSettlementPaid(${idx})" class="admin-only ${isAdminRole() ? '' : 'hidden'} px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold">
                        ${s.type === 'pool_reimburse' ? 'Pay from Pool' : 'Mark Paid'}
                    </button>
                </div>
            </div>
        `).join('');
    }
}

function renderDirectory() {
    const grid = document.getElementById('directory-grid');
    if (!grid) return;
    const query = (document.getElementById('directory-search')?.value || '').toLowerCase();
    const filtered = state.directory.filter(m =>
        (m.name || '').toLowerCase().includes(query) ||
        (m.nickname || '').toLowerCase().includes(query) ||
        (m.nic || '').toLowerCase().includes(query) ||
        (m.phone || '').toLowerCase().includes(query)
    );

    if (filtered.length === 0) {
        grid.innerHTML = '<div class="col-span-full glass-card rounded-2xl border border-slate-800 p-8 text-center text-xs text-slate-400">No friends match your search.</div>';
        return;
    }

    grid.innerHTML = filtered.map(m => {
        const initials = (m.name || 'M').slice(0, 2).toUpperCase();
        return `
            <div class="glass-card rounded-2xl border border-slate-800/80 p-4 flex items-center justify-between gap-3">
                <div class="flex items-center gap-3 min-w-0">
                    <div class="w-10 h-10 rounded-xl bg-gradient-to-br ${m.color || 'from-teal-500 to-cyan-600'} text-white font-display font-bold text-xs flex items-center justify-center shrink-0">${initials}</div>
                    <div class="min-w-0">
                        <div class="text-xs sm:text-sm font-bold text-white truncate">${m.name}</div>
                        <div class="text-[11px] text-slate-400 truncate">${m.nickname ? `@${m.nickname}` : ''} ${m.nic || m.phone ? `• ${m.nic || m.phone}` : ''}</div>
                    </div>
                </div>
                <div class="admin-only ${isAdminRole() ? '' : 'hidden'} flex items-center gap-1 shrink-0">
                    <button onclick="openDirectoryMemberModal('${m.id}')" class="p-1.5 rounded-lg text-slate-400 hover:text-teal-300 hover:bg-teal-500/15"><i data-lucide="pencil" class="w-4 h-4"></i></button>
                    <button onclick="deleteDirectoryMember('${m.id}')" class="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/15"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
                </div>
            </div>
        `;
    }).join('');
}

// ==========================================
// MODAL & CRUD HANDLERS
// ==========================================
function origOpenModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove('hidden');
    el.classList.add('flex');
    lucide.createIcons();
}

function openModal(id) {
    if (id === 'new-trip-modal') initCalendarRange('new');
    origOpenModal(id);
}

function closeModal(id) {
    if (id) {
        const el = document.getElementById(id);
        if (el) {
            el.classList.add('hidden');
            el.classList.remove('flex');
        }
        return;
    }
    document.querySelectorAll('[id$="-modal"]').forEach(el => {
        el.classList.add('hidden');
        el.classList.remove('flex');
    });
}

document.addEventListener('click', (e) => {
    const modalBackdrop = e.target.closest('[id$="-modal"]');
    if (modalBackdrop && e.target === modalBackdrop) {
        closeModal(modalBackdrop.id);
    }
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        closeModal();
    }
});

function openAddExpenseModal() {
    if (!isAdminRole()) return;
    const trip = getActiveTrip();
    if (!trip) return;
    document.getElementById('expense-modal-title').textContent = 'Add Trip Expense';
    document.getElementById('expense-submit-btn').textContent = 'Save Expense';
    document.getElementById('edit-expense-id').value = '';
    document.getElementById('exp-title').value = '';
    document.getElementById('exp-amount').value = '';
    document.getElementById('exp-category').value = 'Drinks & Liquor';
    document.getElementById('exp-note').value = '';

    const paidBySel = document.getElementById('exp-paid-by');
    paidBySel.innerHTML = `<option value="pool">Collected Pool (එකතු කළ මුදලින්)</option>` +
        (trip.roster || []).map(r => `<option value="${r.memberId}">${getMemberInfo(r.memberId).name} (Out-of-Pocket)</option>`).join('');
    paidBySel.value = 'pool';
    origOpenModal('add-expense-modal');
}

function openEditExpenseModal(expId) {
    if (!isAdminRole()) return;
    const trip = getActiveTrip();
    if (!trip) return;
    const exp = (trip.expenses || []).find(x => x.id === expId);
    if (!exp) return;

    document.getElementById('expense-modal-title').textContent = 'Edit Trip Expense';
    document.getElementById('expense-submit-btn').textContent = 'Update Expense';
    document.getElementById('edit-expense-id').value = exp.id;
    document.getElementById('exp-title').value = exp.title || '';
    document.getElementById('exp-amount').value = exp.amount || '';
    document.getElementById('exp-category').value = exp.category || 'Other';
    document.getElementById('exp-note').value = exp.note || '';

    const paidBySel = document.getElementById('exp-paid-by');
    paidBySel.innerHTML = `<option value="pool">Collected Pool (එකතු කළ මුදලින්)</option>` +
        (trip.roster || []).map(r => `<option value="${r.memberId}">${getMemberInfo(r.memberId).name} (Out-of-Pocket)</option>`).join('');
    paidBySel.value = exp.paidBy || 'pool';
    origOpenModal('add-expense-modal');
}

async function handleSaveExpense(e) {
    e.preventDefault();
    if (!isAdminRole()) return;
    const trip = getActiveTrip();
    if (!trip) return;

    const editId = document.getElementById('edit-expense-id').value;
    const payload = {
        id: editId || 'exp_' + Date.now(),
        title: document.getElementById('exp-title').value.trim(),
        amount: parseFloat(document.getElementById('exp-amount').value) || 0,
        category: document.getElementById('exp-category').value,
        paidBy: document.getElementById('exp-paid-by').value || 'pool',
        note: document.getElementById('exp-note').value.trim()
    };

    if (!trip.expenses) trip.expenses = [];
    if (editId) {
        const idx = trip.expenses.findIndex(x => x.id === editId);
        if (idx !== -1) trip.expenses[idx] = payload;
    } else {
        trip.expenses.push(payload);
    }

    await saveTripDoc(trip);
    closeModal('add-expense-modal');
    renderAll();
    showToast(editId ? 'Expense updated!' : 'Expense added!');
}

async function deleteExpense(expId) {
    if (!isAdminRole()) return;
    const trip = getActiveTrip();
    if (!trip) return;
    trip.expenses = (trip.expenses || []).filter(x => x.id !== expId);
    await saveTripDoc(trip);
    renderAll();
    showToast('Expense deleted');
}

function openSelectRosterModal() {
    if (!isAdminRole()) return;
    const trip = getActiveTrip();
    if (!trip) return;
    const existingIds = new Set((trip.roster || []).map(r => r.memberId));
    const listEl = document.getElementById('roster-checklist');
    listEl.innerHTML = state.directory.map(m => `
        <label class="flex items-center justify-between p-2.5 rounded-xl bg-slate-900 border border-slate-800 cursor-pointer hover:border-teal-500/40">
            <span class="text-xs sm:text-sm font-medium text-white">${m.name}</span>
            <input type="checkbox" value="${m.id}" ${existingIds.has(m.id) ? 'checked' : ''} class="roster-checkbox w-4 h-4 accent-teal-500">
        </label>
    `).join('');
    origOpenModal('select-roster-modal');
}

async function handleQuickAddMemberToRoster(e) {
    e.preventDefault();
    if (!isAdminRole()) return;
    const input = document.getElementById('quick-member-name');
    const name = input.value.trim();
    if (!name) return;

    const newMember = {
        id: 'mem_' + Date.now(), name, nickname: name.split(' ')[0], phone: '', color: 'from-teal-500 to-cyan-600'
    };
    state.directory.push(newMember);
    await saveMemberDoc(newMember, state.directory);
    input.value = '';
    openSelectRosterModal();
    showToast(`${name} added to directory!`);
}

async function saveTripRosterSelection() {
    if (!isAdminRole()) return;
    const trip = getActiveTrip();
    if (!trip) return;
    const checkedIds = Array.from(document.querySelectorAll('.roster-checkbox:checked')).map(cb => cb.value);
    const oldMap = new Map((trip.roster || []).map(r => [r.memberId, r]));
    trip.roster = checkedIds.map(id => oldMap.get(id) || { memberId: id, absent: false });

    await saveTripDoc(trip);
    closeModal('select-roster-modal');
    renderAll();
    showToast('Trip crew updated!');
}

async function toggleMemberAbsent(memberId) {
    if (!isAdminRole()) return;
    const trip = getActiveTrip();
    if (!trip) return;
    const item = (trip.roster || []).find(r => r.memberId === memberId);
    if (item) item.absent = !item.absent;
    await saveTripDoc(trip);
    renderAll();
    showToast('Member status updated!');
}

async function removeMemberFromRoster(memberId) {
    if (!isAdminRole()) return;
    const trip = getActiveTrip();
    if (!trip) return;
    trip.roster = (trip.roster || []).filter(r => r.memberId !== memberId);
    await saveTripDoc(trip);
    renderAll();
    showToast('Member removed from trip');
}

function openRecordCollectionModal(preselectMemberId = '') {
    if (!isAdminRole()) return;
    const trip = getActiveTrip();
    if (!trip) return;
    document.getElementById('collection-modal-title').textContent = 'Record Money Collection';
    document.getElementById('edit-collection-id').value = '';
    document.getElementById('col-amount').value = '';
    document.getElementById('col-deduct').value = '0';
    document.getElementById('col-method').value = 'Cash';
    document.getElementById('col-date').value = new Date().toISOString().slice(0, 10);
    document.getElementById('col-note').value = '';

    const sel = document.getElementById('col-member-id');
    sel.innerHTML = (trip.roster || []).map(r => `<option value="${r.memberId}">${getMemberInfo(r.memberId).name}</option>`).join('');
    if (preselectMemberId) sel.value = preselectMemberId;
    origOpenModal('collection-modal');
}

function openEditCollectionModal(colId) {
    if (!isAdminRole()) return;
    const trip = getActiveTrip();
    if (!trip) return;
    const col = (trip.collections || []).find(c => c.id === colId);
    if (!col) return;

    document.getElementById('collection-modal-title').textContent = 'Edit Collection Entry';
    document.getElementById('edit-collection-id').value = col.id;
    document.getElementById('col-amount').value = col.amount;
    document.getElementById('col-deduct').value = col.deduct || 0;
    document.getElementById('col-method').value = col.method || 'Cash';
    document.getElementById('col-date').value = col.date || new Date().toISOString().slice(0, 10);
    document.getElementById('col-note').value = col.note || '';

    const sel = document.getElementById('col-member-id');
    const options = (trip.roster || []).map(r => `<option value="${r.memberId}">${getMemberInfo(r.memberId).name}</option>`);
    if (col.memberId === 'pool_transfer' || col.memberId === 'pool') {
        options.unshift(`<option value="${col.memberId}">Trip Pool (Carry Forward)</option>`);
    }
    sel.innerHTML = options.join('');
    sel.value = col.memberId;
    origOpenModal('collection-modal');
}

async function handleSaveCollection(e) {
    e.preventDefault();
    if (!isAdminRole()) return;
    const trip = getActiveTrip();
    if (!trip) return;

    const editId = document.getElementById('edit-collection-id').value;
    const payload = {
        id: editId || 'col_' + Date.now(),
        memberId: document.getElementById('col-member-id').value,
        amount: parseFloat(document.getElementById('col-amount').value) || 0,
        deduct: parseFloat(document.getElementById('col-deduct').value) || 0,
        method: document.getElementById('col-method').value,
        date: document.getElementById('col-date').value,
        note: document.getElementById('col-note').value.trim()
    };

    if (!trip.collections) trip.collections = [];
    if (editId) {
        const idx = trip.collections.findIndex(x => x.id === editId);
        if (idx !== -1) {
            payload.transferId = trip.collections[idx].transferId;
            trip.collections[idx] = payload;
        }
    } else {
        trip.collections.push(payload);
    }

    await saveTripDoc(trip);
    closeModal('collection-modal');
    renderAll();
    showToast(editId ? 'Collection updated!' : 'Payment recorded!');
}

async function deleteCollection(colId) {
    if (!isAdminRole()) return;
    const trip = getActiveTrip();
    if (!trip) return;
    const target = (trip.collections || []).find(c => c.id === colId);
    if (!target) return;

    if (target.transferId) {
        for (const t of state.trips) {
            const beforeLen = (t.collections || []).length;
            t.collections = (t.collections || []).filter(c => c.transferId !== target.transferId);
            if (t.collections.length !== beforeLen) await saveTripDoc(t);
        }
    } else {
        trip.collections = (trip.collections || []).filter(c => c.id !== colId);
        await saveTripDoc(trip);
    }
    renderAll();
    showToast('Entry deleted');
}

function markSettlementPaid(idx) {
    if (!isAdminRole()) return;
    const trip = getActiveTrip();
    if (!trip) return;
    const metrics = calculateTripMetrics(trip);
    const s = metrics.settlements[idx];
    if (!s) return;

    document.getElementById('settle-idx').value = idx;
    document.getElementById('settle-modal-title').textContent = s.type === 'pool_reimburse' ? 'Pay from Pool' : 'Record Settlement Payment';
    document.getElementById('settle-from-name').textContent = s.fromName;
    document.getElementById('settle-to-name').textContent = s.toName;
    document.getElementById('settle-amount').value = Number(s.amount.toFixed(2));
    document.getElementById('settle-full-hint').textContent = `Full balance due: ${formatCurrency(s.amount)}`;

    if (s.type === 'pool_reimburse') {
        document.getElementById('settle-note').value = 'Reimbursed out-of-pocket from Pool cash';
    } else if (s.type === 'pool_collect') {
        document.getElementById('settle-note').value = 'Balance paid into Pool';
    } else {
        document.getElementById('settle-note').value = '';
    }

    origOpenModal('settle-payment-modal');
}

async function handleConfirmSettlementPayment(e) {
    e.preventDefault();
    if (!isAdminRole()) return;
    const trip = getActiveTrip();
    if (!trip) return;

    const idx = parseInt(document.getElementById('settle-idx').value, 10);
    const metrics = calculateTripMetrics(trip);
    const s = metrics.settlements[idx];
    if (!s) return;

    const payAmount = parseFloat(document.getElementById('settle-amount').value) || 0;
    const customNote = document.getElementById('settle-note').value.trim();
    if (payAmount <= 0) {
        showToast('Please enter a valid amount.');
        return;
    }

    const today = new Date().toISOString().slice(0, 10);
    if (!trip.collections) trip.collections = [];

    if (s.type === 'pool_reimburse') {
        trip.collections.push({
            id: 'col_reimb_' + Date.now(), memberId: s.toId,
            amount: -Number(payAmount.toFixed(2)), deduct: 0,
            method: 'Pool Reimbursement', date: today,
            note: customNote || 'Reimbursed out-of-pocket from Pool cash'
        });
    } else if (s.type === 'pool_collect') {
        trip.collections.push({
            id: 'col_settle_' + Date.now(), memberId: s.fromId,
            amount: Number(payAmount.toFixed(2)), deduct: 0,
            method: 'Settlement', date: today,
            note: customNote || 'Final balance paid into Pool'
        });
    } else {
        trip.collections.push(
            {
                id: 'col_p2p_from_' + Date.now(), memberId: s.fromId,
                amount: 0, deduct: Number(payAmount.toFixed(2)),
                method: 'Direct Settlement', date: today,
                note: customNote || `Paid directly to ${s.toName}`
            },
            {
                id: 'col_p2p_to_' + (Date.now() + 1), memberId: s.toId,
                amount: 0, deduct: -Number(payAmount.toFixed(2)),
                method: 'Direct Settlement', date: today,
                note: customNote || `Received directly from ${s.fromName}`
            }
        );
    }

    await saveTripDoc(trip);
    closeModal('settle-payment-modal');
    renderAll();
    showToast(`Recorded ${formatCurrency(payAmount)} payment!`);
}

function openTransferSurplusModal() {
    if (!isAdminRole()) return;
    const targetTrip = getActiveTrip();
    if (!targetTrip) return;

    document.getElementById('transfer-target-trip-name').textContent = targetTrip.title;
    const sourceSelect = document.getElementById('transfer-source-trip');

    const sources = state.trips
        .filter(t => t.id !== targetTrip.id)
        .map(t => ({ trip: t, leftover: calculateTripMetrics(t).poolCashLeft }))
        .filter(item => item.leftover > 0.05);

    if (sources.length === 0) {
        sourceSelect.innerHTML = '<option value="">No previous trips have leftover pool cash</option>';
        document.getElementById('transfer-amount').value = '';
        document.getElementById('transfer-available-hint').textContent = 'Available pool cash: LKR 0.00';
    } else {
        sourceSelect.innerHTML = sources.map(s => `<option value="${s.trip.id}">${s.trip.title} (Leftover: ${formatCurrency(s.leftover)})</option>`).join('');
        updateTransferSourceInfo();
    }
    origOpenModal('transfer-surplus-modal');
}

function updateTransferSourceInfo() {
    const sourceId = document.getElementById('transfer-source-trip').value;
    const sourceTrip = state.trips.find(t => t.id === sourceId);
    if (!sourceTrip) return;
    const leftover = calculateTripMetrics(sourceTrip).poolCashLeft;
    document.getElementById('transfer-amount').value = leftover.toFixed(2);
    document.getElementById('transfer-available-hint').textContent = `Available pool cash in selected trip: ${formatCurrency(leftover)}`;
}

async function handleTransferSurplus(e) {
    e.preventDefault();
    if (!isAdminRole()) return;
    const targetTrip = getActiveTrip();
    const sourceId = document.getElementById('transfer-source-trip').value;
    const sourceTrip = state.trips.find(t => t.id === sourceId);
    const amount = parseFloat(document.getElementById('transfer-amount').value) || 0;
    const creditMode = document.getElementById('transfer-credit-target').value;

    if (!targetTrip || !sourceTrip || amount <= 0) {
        showToast('Please enter a valid transfer amount.');
        return;
    }

    const transferId = 'trf_' + Date.now();
    const today = new Date().toISOString().slice(0, 10);

    if (!sourceTrip.collections) sourceTrip.collections = [];
    if (!targetTrip.collections) targetTrip.collections = [];

    sourceTrip.collections.push({
        id: 'col_out_' + Date.now(), transferId, memberId: 'pool_transfer',
        amount: -Number(amount.toFixed(2)), deduct: 0,
        method: 'Carry Forward Out', date: today, note: `Transferred to ${targetTrip.title}`
    });

    if (creditMode === 'POOL_ONLY') {
        targetTrip.collections.push({
            id: 'col_in_' + Date.now(), transferId, memberId: 'pool_transfer',
            amount: Number(amount.toFixed(2)), deduct: 0,
            method: 'Carry Forward In', date: today, note: `Surplus from ${sourceTrip.title}`
        });
    } else {
        const activeCrew = (targetTrip.roster || []).filter(r => !r.absent);
        if (activeCrew.length === 0) {
            targetTrip.collections.push({
                id: 'col_in_' + Date.now(), transferId, memberId: 'pool_transfer',
                amount: Number(amount.toFixed(2)), deduct: 0,
                method: 'Carry Forward In', date: today, note: `Surplus from ${sourceTrip.title}`
            });
        } else {
            const share = Number((amount / activeCrew.length).toFixed(2));
            let distributed = 0;
            activeCrew.forEach((r, i) => {
                const val = i === activeCrew.length - 1 ? Number((amount - distributed).toFixed(2)) : share;
                distributed += val;
                targetTrip.collections.push({
                    id: `col_in_${Date.now()}_${i}`, transferId, memberId: r.memberId,
                    amount: val, deduct: 0, method: 'Carry Forward In',
                    date: today, note: `Surplus share from ${sourceTrip.title}`
                });
            });
        }
    }

    await saveTripDoc(sourceTrip);
    await saveTripDoc(targetTrip);
    closeModal('transfer-surplus-modal');
    renderAll();
    showToast(`Transferred ${formatCurrency(amount)} to ${targetTrip.title}!`);
}

function openDirectoryMemberModal(memberId = '') {
    if (!isAdminRole()) return;
    const existing = state.directory.find(m => m.id === memberId);
    document.getElementById('dir-modal-title').textContent = existing ? 'Edit Crew Member' : 'Add Crew Member';
    document.getElementById('edit-dir-member-id').value = existing ? existing.id : '';
    document.getElementById('dir-name').value = existing ? existing.name : '';
    document.getElementById('dir-nickname').value = existing ? (existing.nickname || '') : '';
    document.getElementById('dir-nic').value = existing ? (existing.nic || '') : '';
    document.getElementById('dir-phone').value = existing ? (existing.phone || '') : '';
    origOpenModal('directory-member-modal');
}

async function handleSaveDirectoryMember(e) {
    e.preventDefault();
    if (!isAdminRole()) return;
    const editId = document.getElementById('edit-dir-member-id').value;
    const colorRadio = document.querySelector('input[name="dir-color"]:checked');
    const member = {
        id: editId || 'mem_' + Date.now(),
        name: document.getElementById('dir-name').value.trim(),
        nickname: document.getElementById('dir-nickname').value.trim(),
        nic: document.getElementById('dir-nic').value.trim(),
        phone: document.getElementById('dir-phone').value.trim(),
        color: colorRadio ? colorRadio.value : 'from-teal-500 to-cyan-600'
    };

    if (editId) {
        const idx = state.directory.findIndex(m => m.id === editId);
        if (idx !== -1) state.directory[idx] = member;
    } else {
        state.directory.push(member);
    }

    await saveMemberDoc(member, state.directory);
    closeModal('directory-member-modal');
    renderAll();
    showToast(editId ? 'Member updated!' : 'Member added!');
}

async function deleteDirectoryMember(memberId) {
    if (!isAdminRole()) return;
    state.directory = state.directory.filter(m => m.id !== memberId);
    await deleteMemberDoc(memberId, state.directory);
    renderAll();
    showToast('Member deleted');
}

function confirmResetData() {
    if (!isAdminRole()) return;
    document.getElementById('confirm-modal-title').textContent = 'Sync Sheet Defaults?';
    document.getElementById('confirm-modal-desc').textContent = 'This will restore default trips and members if missing.';
    document.getElementById('confirm-yes-btn').onclick = async () => {
        isInitialSeedDone = false;
        await checkAndSeedIfNeeded(state.trips.length === 0);
        closeModal('confirm-modal');
        showToast('Defaults synced!');
    };
    origOpenModal('confirm-modal');
}

function copyWhatsAppSummary() {
    const trip = getActiveTrip();
    if (!trip) return;
    const m = calculateTripMetrics(trip);
    let text = `*🏕️ ${trip.title} (${(trip.date || '').replace('_', ' to ')})*\n`;
    if (trip.location) text += `📍 *Location:* ${trip.location}\n`;
    if (trip.mapUrl) text += `🗺️ *Map:* ${trip.mapUrl}\n`;
    text += `━━━━━━━━━━━━━━━━━━━━\n`;
    text += `💰 *Total Expenses:* ${formatCurrency(m.totalExpenses)}\n`;
    text += `📥 *Funds Collected:* ${formatCurrency(m.totalCollected)}\n`;
    text += `👤 *Per Head Share:* ${formatCurrency(m.perHeadShare)} (${m.activeCount} crew)\n`;
    text += `💵 *Pool Cash Left:* ${formatCurrency(m.poolCashLeft)}\n\n`;
    text += `*📊 Member Status:*\n`;
    m.memberStats.forEach(mem => {
        if (mem.absent) text += `• ${mem.name}: Absent\n`;
        else if (mem.netBalance > 0.05) text += `• ${mem.name}: Gets ${formatCurrency(mem.netBalance)} ✅\n`;
        else if (mem.netBalance < -0.05) text += `• ${mem.name}: Pays ${formatCurrency(Math.abs(mem.netBalance))} ❗\n`;
        else text += `• ${mem.name}: Settled ✓\n`;
    });
    copyTextToClipboard(text.trim(), 'Trip summary copied for WhatsApp!');
}

function copyAllMembersWhatsApp() {
    let text = `*📋 Campus සෙට් එක — Crew Directory*\n━━━━━━━━━━━━━━━━━━━━\n`;
    state.directory.forEach((m, i) => {
        text += `${i + 1}. *${m.name}*${m.nickname ? ` (${m.nickname})` : ''}${m.nic ? ` — NIC: ${m.nic}` : ''}${m.phone ? ` — ${m.phone}` : ''}\n`;
    });
    copyTextToClipboard(text.trim(), 'Directory copied for WhatsApp!');
}

// ==========================================
// INTERACTIVE CALENDAR RANGE & TRIP CRUD
// ==========================================
let activeCalendarMode = 'new';

function initCalendarRange(mode, startStr = '', endStr = '') {
    activeCalendarMode = mode;
    const today = new Date().toISOString().slice(0, 10);
    state.calStart = startStr || today;
    state.calEnd = endStr || state.calStart;
    state.calSelectingEnd = false;
    const parts = state.calStart.split('-');
    state.calYear = parseInt(parts[0], 10) || 2026;
    state.calMonth = (parseInt(parts[1], 10) || 1) - 1;
    renderCalendarWidget();
}

function shiftCalendarMonth(delta) {
    state.calMonth += delta;
    if (state.calMonth < 0) { state.calMonth = 11; state.calYear--; }
    else if (state.calMonth > 11) { state.calMonth = 0; state.calYear++; }
    renderCalendarWidget();
}

function selectCalendarDay(dateStr) {
    if (!state.calSelectingEnd || dateStr < state.calStart) {
        state.calStart = dateStr;
        state.calEnd = dateStr;
        state.calSelectingEnd = true;
    } else {
        state.calEnd = dateStr;
        state.calSelectingEnd = false;
    }
    renderCalendarWidget();
}

function renderCalendarWidget() {
    const prefix = activeCalendarMode === 'edit' ? 'edit-' : '';
    const monthLabel = document.getElementById(`${prefix}cal-month-label`);
    const daysGrid = document.getElementById(`${prefix}cal-days-grid`);
    const startDisp = document.getElementById(`${prefix}range-start-display`);
    const endDisp = document.getElementById(`${prefix}range-end-display`);
    const nightsBadge = document.getElementById(`${prefix}range-nights-badge`);
    const startInput = document.getElementById(`${prefix}trip-start-date`);
    const endInput = document.getElementById(`${prefix}trip-end-date`);

    if (!daysGrid || !monthLabel) return;

    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    monthLabel.textContent = `${monthNames[state.calMonth]} ${state.calYear}`;

    if (startDisp) startDisp.textContent = state.calStart;
    if (endDisp) endDisp.textContent = state.calEnd;
    if (startInput) startInput.value = state.calStart;
    if (endInput) endInput.value = state.calEnd;

    const d1 = new Date(state.calStart);
    const d2 = new Date(state.calEnd);
    const diffDays = Math.max(1, Math.round((d2 - d1) / (1000 * 60 * 60 * 24)) + 1);
    if (nightsBadge) nightsBadge.textContent = `${diffDays} Day${diffDays > 1 ? 's' : ''}`;

    const firstDay = new Date(state.calYear, state.calMonth, 1).getDay();
    const startOffset = (firstDay + 6) % 7;
    const daysInMonth = new Date(state.calYear, state.calMonth + 1, 0).getDate();

    let cells = '';
    for (let i = 0; i < startOffset; i++) cells += '<div></div>';

    for (let day = 1; day <= daysInMonth; day++) {
        const mStr = String(state.calMonth + 1).padStart(2, '0');
        const dStr = String(day).padStart(2, '0');
        const fullDate = `${state.calYear}-${mStr}-${dStr}`;
        const isEdge = fullDate === state.calStart || fullDate === state.calEnd;
        const isInRange = fullDate > state.calStart && fullDate < state.calEnd;

        let cls = 'py-1.5 rounded-lg text-xs font-medium transition-colors ';
        if (isEdge) cls += 'bg-teal-600 text-white font-bold shadow-md shadow-teal-500/30';
        else if (isInRange) cls += 'bg-teal-500/20 text-teal-200';
        else cls += 'text-slate-300 hover:bg-slate-800';

        cells += `<button type="button" onclick="selectCalendarDay('${fullDate}')" class="${cls}">${day}</button>`;
    }
    daysGrid.innerHTML = cells;
}

function openEditTripModal() {
    if (!isAdminRole()) return;
    const trip = getActiveTrip();
    if (!trip) return;
    document.getElementById('edit-trip-title').value = trip.title || '';
    document.getElementById('edit-trip-location').value = trip.location || '';
    document.getElementById('edit-trip-map-url').value = trip.mapUrl || '';
    const parts = (trip.date || '').split('_');
    const s = parts[0] || new Date().toISOString().slice(0, 10);
    const e = parts[1] || s;
    initCalendarRange('edit', s, e);
    origOpenModal('edit-trip-modal');
}

async function handleCreateTrip(e) {
    e.preventDefault();
    if (!isAdminRole()) return;
    const title = document.getElementById('trip-title').value.trim();
    const location = document.getElementById('trip-location').value.trim();
    const mapUrl = document.getElementById('trip-map-url').value.trim();
    const start = document.getElementById('trip-start-date').value || state.calStart;
    const end = document.getElementById('trip-end-date').value || state.calEnd;
    const dateStr = start === end ? start : `${start}_${end}`;

    const newTrip = {
        id: 'trip_' + Date.now(), title, location, mapUrl, date: dateStr, order: 0,
        roster: [], collections: [], expenses: []
    };

    state.trips.forEach((t, idx) => { t.order = idx + 1; });
    state.trips.unshift(newTrip);
    sortTripsLatestFirst(state.trips);
    state.activeTripId = newTrip.id;
    localStorage.setItem('campus_ledger_active_trip', newTrip.id);

    await saveTripDoc(newTrip);
    document.getElementById('trip-title').value = '';
    document.getElementById('trip-location').value = '';
    document.getElementById('trip-map-url').value = '';
    closeModal('new-trip-modal');
    renderAll();
    showToast(`Created "${title}"!`);
}

async function handleUpdateTrip(e) {
    e.preventDefault();
    if (!isAdminRole()) return;
    const trip = getActiveTrip();
    if (!trip) return;
    trip.title = document.getElementById('edit-trip-title').value.trim();
    trip.location = document.getElementById('edit-trip-location').value.trim();
    trip.mapUrl = document.getElementById('edit-trip-map-url').value.trim();
    const start = document.getElementById('edit-trip-start-date').value || state.calStart;
    const end = document.getElementById('edit-trip-end-date').value || state.calEnd;
    trip.date = start === end ? start : `${start}_${end}`;
    sortTripsLatestFirst(state.trips);

    await saveTripDoc(trip);
    closeModal('edit-trip-modal');
    renderAll();
    showToast('Trip details updated!');
}

function confirmDeleteTrip() {
    if (!isAdminRole()) return;
    const trip = getActiveTrip();
    if (!trip) return;
    document.getElementById('confirm-modal-title').textContent = `Delete "${trip.title}"?`;
    document.getElementById('confirm-modal-desc').textContent = 'This will permanently delete this trip and all its expenses and collections.';
    document.getElementById('confirm-yes-btn').onclick = async () => {
        const delId = trip.id;
        state.trips = state.trips.filter(t => t.id !== delId);
        state.activeTripId = state.trips[0]?.id || '';
        localStorage.setItem('campus_ledger_active_trip', state.activeTripId);
        await deleteTripDoc(delId);
        closeModal('confirm-modal');
        renderAll();
        showToast('Trip deleted!');
    };
    origOpenModal('confirm-modal');
}

// ==========================================
// DEPOSIT / BANK ACCOUNT DETAILS MODAL
// ==========================================
function openDepositInfoModal() {
    const info = state.depositInfo || {};
    document.getElementById('disp-bank-name').textContent = info.bankName || '—';
    document.getElementById('disp-acc-name').textContent = info.accountName || '—';
    document.getElementById('disp-acc-number').textContent = info.accountNumber || '—';

    const noteWrap = document.getElementById('disp-deposit-note-wrap');
    const noteEl = document.getElementById('disp-deposit-note');
    if (info.note && info.note.trim()) {
        noteEl.textContent = info.note.trim();
        noteWrap.classList.remove('hidden');
    } else {
        noteWrap.classList.add('hidden');
    }

    document.getElementById('deposit-info-display').classList.remove('hidden');
    document.getElementById('deposit-info-form').classList.add('hidden');
    applyRoleUI();
    origOpenModal('deposit-info-modal');
}

function toggleDepositEditForm() {
    if (!isAdminRole()) return;
    const displayEl = document.getElementById('deposit-info-display');
    const formEl = document.getElementById('deposit-info-form');
    const isEditing = !formEl.classList.contains('hidden');

    if (isEditing) {
        formEl.classList.add('hidden');
        displayEl.classList.remove('hidden');
    } else {
        const info = state.depositInfo || {};
        document.getElementById('edit-dep-bank').value = info.bankName || '';
        document.getElementById('edit-dep-name').value = info.accountName || '';
        document.getElementById('edit-dep-number').value = info.accountNumber || '';
        document.getElementById('edit-dep-note').value = info.note || '';
        const waGroupInput = document.getElementById('edit-dep-wa-group');
        if (waGroupInput) waGroupInput.value = info.waGroupUrl || '';
        displayEl.classList.add('hidden');
        formEl.classList.remove('hidden');
    }
}

async function handleSaveDepositInfo(e) {
    e.preventDefault();
    if (!isAdminRole()) return;
    state.depositInfo = {
        bankName: document.getElementById('edit-dep-bank').value.trim(),
        accountName: document.getElementById('edit-dep-name').value.trim(),
        accountNumber: document.getElementById('edit-dep-number').value.trim(),
        note: document.getElementById('edit-dep-note').value.trim(),
        waGroupUrl: (document.getElementById('edit-dep-wa-group')?.value || '').trim()
    };
    await saveDepositInfoDoc(state.depositInfo);
    openDepositInfoModal();
    showToast('Deposit bank details updated!');
}

function copyAccountNumberOnly() {
    const num = (state.depositInfo?.accountNumber || '').trim();
    if (!num) return;
    copyTextToClipboard(num, 'Account number copied!');
}

function getFormattedDepositMessage() {
    const info = state.depositInfo || {};
    const trip = getActiveTrip();
    let text = `*🏦 ${trip ? trip.title : 'Trip'} — Deposit Details*\n`;
    text += `• *Bank:* ${info.bankName || ''}\n`;
    text += `• *Account Name:* ${info.accountName || ''}\n`;
    text += `• *Account Number:* ${info.accountNumber || ''}\n`;
    if (info.note) text += `• *Note:* ${info.note}\n`;
    return text.trim();
}

function copyDepositInfoText() {
    const info = state.depositInfo || {};
    const trip = getActiveTrip();
    let text = `*🏦 ${trip ? trip.title : 'Trip'} — Deposit Details*\n`;
    text += `• *Bank:* ${info.bankName || ''}\n`;
    text += `• *Account Name:* ${info.accountName || ''}\n`;
    text += `• *Account Number:* ${info.accountNumber || ''}\n`;
    if (info.note) text += `• *Note:* ${info.note}\n`;
    copyTextToClipboard(text.trim(), 'Deposit details copied!');
}

function togglePaymentDoneForm() {
    const formEl = document.getElementById('wa-payment-done-form');
    if (!formEl) return;
    formEl.classList.toggle('hidden');
    if (!formEl.classList.contains('hidden')) {
        const trip = getActiveTrip();
        const sel = document.getElementById('wa-payer-name');
        if (sel && trip) {
            sel.innerHTML = `<option value="">-- Select Your Name --</option>` +
                (trip.roster || []).map(r => `<option value="${getMemberInfo(r.memberId).name}">${getMemberInfo(r.memberId).name}</option>`).join('');
        }
        const m = calculateTripMetrics(trip);
        const amtInput = document.getElementById('wa-paid-amount');
        if (amtInput && !amtInput.value && m.perHeadShare > 0) {
            amtInput.value = Math.ceil(m.perHeadShare);
        }
    }
}

function sendPaymentCompletedWhatsApp(e) {
    if (e) e.preventDefault();
    const trip = getActiveTrip();
    const info = state.depositInfo || {};
    const payerName = (document.getElementById('wa-payer-name')?.value || '').trim() || 'Crew Member';
    const paidAmt = parseFloat(document.getElementById('wa-paid-amount')?.value) || 0;
    const refNote = (document.getElementById('wa-payment-ref')?.value || '').trim();

    let text = `*✅ Payment Completed — ${trip ? trip.title : 'Trip'}*\n`;
    text += `👤 *Member:* ${payerName}\n`;
    if (paidAmt > 0) text += `💰 *Amount Paid:* ${formatCurrency(paidAmt)}\n`;
    text += `🏦 *Deposited To:* ${info.bankName || ''} (${info.accountName || ''})\n`;
    if (refNote) text += `📝 *Ref / Note:* ${refNote}\n`;
    text += `\n_Slip attached below 👇_`;

    const groupUrl = (info.waGroupUrl || '').trim();
    if (groupUrl) {
        copyTextToClipboard(text, 'Message copied! Paste it in the WhatsApp Group.');
        window.open(groupUrl, '_blank', 'noopener,noreferrer');
    } else {
        const waUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;
        window.open(waUrl, '_blank', 'noopener,noreferrer');
    }
}

// ==========================================
// EXPOSE GLOBAL WINDOW HANDLERS
// ==========================================
Object.assign(window, {
    openModal, closeModal,
    openAddExpenseModal, openEditExpenseModal, handleSaveExpense, deleteExpense,
    toggleRosterSection,
    loginAsUser, handleAdminLogin, logoutSession, toggleRecoveryBox,
    handleRecoverSuperPin, openPinManagerModal, handleCreateAdminPin,
    deleteAdminPin, handleUpdateSuperSecurity, openDepositModal: openDepositInfoModal,
    toggleTripDropdown, selectTrip, switchTab, renderExpenses, renderDirectory,
    openSelectRosterModal,
    handleQuickAddMemberToRoster, saveTripRosterSelection, toggleMemberAbsent,
    removeMemberFromRoster, openRecordCollectionModal, openEditCollectionModal,
    handleSaveCollection, deleteCollection, markSettlementPaid,
    handleConfirmSettlementPayment,
    openTransferSurplusModal, updateTransferSourceInfo, handleTransferSurplus,
    openDirectoryMemberModal, handleSaveDirectoryMember, deleteDirectoryMember,
    confirmResetData, copyAllMembersWhatsApp, copyWhatsAppSummary,
    shiftCalendarMonth, selectCalendarDay, openEditTripModal,
    handleCreateTrip, handleUpdateTrip, confirmDeleteTrip,
    openDepositInfoModal, toggleDepositEditForm, handleSaveDepositInfo,
    copyAccountNumberOnly, copyDepositInfoText,
    shareDepositInfoWhatsApp: togglePaymentDoneForm,
    togglePaymentDoneForm, sendPaymentCompletedWhatsApp
});

// Initialize app
window.onload = function () {
    applyRoleUI();
    renderAll();
    initFirebaseSync();
};
