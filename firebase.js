// ==========================================
// FIREBASE CONFIGURATION & CLOUD SYNC
// ==========================================
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getAuth, signInAnonymously, signInWithCustomToken } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { getFirestore, doc, setDoc, onSnapshot, collection, deleteDoc } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

const defaultFirebaseConfig = {
    apiKey: "AIzaSyAgVAIb5kfbsdH4URqSKO-OCYHJsMuT2CQ",
    authDomain: "trip-budget-app-36265.firebaseapp.com",
    projectId: "trip-budget-app-36265",
    storageBucket: "trip-budget-app-36265.firebasestorage.app",
    messagingSenderId: "110669329898",
    appId: "1:110669329898:web:8f7fc75e39d192381dee93",
    measurementId: "G-K60SQRJNXS"
};

const firebaseConfig = typeof __firebase_config !== 'undefined' ? JSON.parse(__firebase_config) : defaultFirebaseConfig;
export const appId = typeof __app_id !== 'undefined' ? __app_id : 'trip-budget-app-36265';

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

export function updateSyncBadge(status) {
    const badge = document.getElementById('cloud-sync-badge');
    if (!badge) return;
    if (status === 'live') {
        badge.className = 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/25';
        badge.innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>Live Cloud Sync';
    } else if (status === 'saving') {
        badge.className = 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-sky-500/15 text-sky-300 border border-sky-500/25';
        badge.innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-sky-400 animate-ping"></span>Syncing...';
    } else if (status === 'error') {
        badge.className = 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-rose-500/15 text-rose-300 border border-rose-500/25';
        badge.innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-rose-400"></span>Offline / Error';
    }
}

export async function saveTripDoc(trip) {
    if (!auth.currentUser || !trip) return;
    updateSyncBadge('saving');
    try {
        await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'trips', trip.id), trip);
        updateSyncBadge('live');
    } catch (err) {
        console.error('Error saving trip:', err);
        updateSyncBadge('error');
    }
}

export async function deleteTripDoc(tripId) {
    if (!auth.currentUser || !tripId) return;
    updateSyncBadge('saving');
    try {
        await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'trips', tripId));
        updateSyncBadge('live');
    } catch (err) {
        console.error('Error deleting trip:', err);
        updateSyncBadge('error');
    }
}

export async function saveMemberDoc(member, fullDirectory) {
    if (!auth.currentUser || !member) return;
    updateSyncBadge('saving');
    try {
        await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'directory', member.id), member);
        await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'directory'), { members: fullDirectory });
        updateSyncBadge('live');
    } catch (err) {
        console.error('Error saving member:', err);
        updateSyncBadge('error');
    }
}

export async function deleteMemberDoc(memberId, fullDirectory) {
    if (!auth.currentUser || !memberId) return;
    updateSyncBadge('saving');
    try {
        await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'directory', memberId));
        await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'directory'), { members: fullDirectory });
        updateSyncBadge('live');
    } catch (err) {
        console.error('Error deleting member:', err);
        updateSyncBadge('error');
    }
}

export async function saveAuthConfigDoc(authSettings) {
    if (!auth.currentUser) return;
    updateSyncBadge('saving');
    try {
        await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'authConfig'), authSettings);
        updateSyncBadge('live');
    } catch (err) {
        console.error('Error saving auth settings:', err);
        updateSyncBadge('error');
    }
}

export async function saveDepositInfoDoc(depositInfo) {
    if (!auth.currentUser) return;
    updateSyncBadge('saving');
    try {
        await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'depositInfo'), depositInfo);
        updateSyncBadge('live');
    } catch (err) {
        console.error('Error saving deposit info:', err);
        updateSyncBadge('error');
    }
}

export { signInAnonymously, signInWithCustomToken, doc, setDoc, onSnapshot, collection };
