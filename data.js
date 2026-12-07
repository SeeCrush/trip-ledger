// ==========================================
// INITIAL DIRECTORY & DEFAULT TRIP SEED DATA
// ==========================================

export const INITIAL_DIRECTORY = [
    { id: 'mem_kodagoda', name: 'KD.T.N.Kodagoda', nickname: 'Koda', phone: '', color: 'from-indigo-500 to-violet-600' },
    { id: 'mem_sachintha', name: 'Sachintha Lahiru', nickname: 'Sachi', phone: '', color: 'from-emerald-500 to-teal-600' },
    { id: 'mem_shiran', name: 'Shiran Vimukthi', nickname: 'Shiran', phone: '', color: 'from-sky-500 to-blue-600' },
    { id: 'mem_tharaka', name: 'P. M. Tharaka Dulanjana', nickname: 'Tharaka', phone: '', color: 'from-amber-500 to-orange-600' },
    { id: 'mem_lahiru_w', name: 'Lahiru Wanniarachchi', nickname: 'Lahiru', phone: '', color: 'from-rose-500 to-pink-600' },
    { id: 'mem_nimesh', name: 'C. Nimesh Masushanka', nickname: 'Nimesh', phone: '', color: 'from-indigo-500 to-violet-600' },
    { id: 'mem_nalaka', name: 'K.B. Nalaka Sampath', nickname: 'Nalaka', phone: '', color: 'from-emerald-500 to-teal-600' },
    { id: 'mem_iresh', name: 'Iresh', nickname: 'Iresh', phone: '', color: 'from-sky-500 to-blue-600' },
    { id: 'mem_gihan', name: 'Gihan', nickname: 'Gihan', phone: '', color: 'from-amber-500 to-orange-600' },
    { id: 'mem_maiya', name: 'Maiya', nickname: 'Maiya', phone: '', color: 'from-rose-500 to-pink-600' },
    { id: 'mem_gonaa', name: 'Gonaa', nickname: 'Gonaa', phone: '', color: 'from-indigo-500 to-violet-600' },
    { id: 'mem_gg', name: 'GG', nickname: 'GG', phone: '', color: 'from-emerald-500 to-teal-600' },
    { id: 'mem_sataya', name: 'Sataya', nickname: 'Sataya', phone: '', color: 'from-sky-500 to-blue-600' },
    { id: 'mem_paniya', name: 'Paniya', nickname: 'Paniya', phone: '', color: 'from-amber-500 to-orange-600' },
    { id: 'mem_gaandi', name: 'Gaandi', nickname: 'Gaandi', phone: '', color: 'from-rose-500 to-pink-600' },
    { id: 'mem_chuka', name: 'Chuka', nickname: 'Chuka', phone: '', color: 'from-indigo-500 to-violet-600' },
    { id: 'mem_chisa', name: 'Chisa', nickname: 'Chisa', phone: '', color: 'from-emerald-500 to-teal-600' },
    { id: 'mem_jora', name: 'Jora', nickname: 'Jora', phone: '', color: 'from-sky-500 to-blue-600' },
    { id: 'mem_dayananda', name: 'S.P.S.G. Dayananda', nickname: 'Dayananda', phone: '', color: 'from-amber-500 to-orange-600' },
    { id: 'mem_dilhari', name: 'H.A.S. Dilhari', nickname: 'Dilhari', phone: '', color: 'from-rose-500 to-pink-600' },
    { id: 'mem_guliya', name: 'Guliya', nickname: 'Guliya', phone: '', color: 'from-indigo-500 to-violet-600' },
    { id: 'mem_crew_pool', name: 'Additional Crew Pool', nickname: 'Group Pool', phone: '', color: 'from-emerald-500 to-teal-600' }
];

export const INITIAL_TRIPS = [
    {
        id: 'ambewela-2026',
        title: 'Ambewela Trip',
        date: '2026-12-11',
        order: 1,
        roster: [
            { memberId: 'mem_kodagoda', absent: false },
            { memberId: 'mem_sachintha', absent: false },
            { memberId: 'mem_shiran', absent: false }
        ],
        collections: [
            { id: 'col_a1', memberId: 'mem_kodagoda', amount: 5000, deduct: 0, method: 'Advance', date: '2026-12-01', note: 'Initial Advance' },
            { id: 'col_a2', memberId: 'mem_sachintha', amount: 5000, deduct: 0, method: 'Advance', date: '2026-12-01', note: 'Initial Advance' },
            { id: 'col_a3', memberId: 'mem_shiran', amount: 5000, deduct: 0, method: 'Advance', date: '2026-12-01', note: 'Initial Advance' }
        ],
        expenses: [
            { id: 'ae1', title: 'Villa Advance Booking', amount: 10000, category: 'Accommodation', paidBy: 'pool', note: 'Paid from advance' }
        ]
    },
    {
        id: 'kanthale-2026',
        title: 'Kanthale Trip',
        date: '2026-07-10_11',
        order: 2,
        roster: [
            { memberId: 'mem_kodagoda', absent: false },
            { memberId: 'mem_sachintha', absent: false },
            { memberId: 'mem_shiran', absent: false },
            { memberId: 'mem_crew_pool', absent: false }
        ],
        collections: [
            { id: 'col_k1', memberId: 'mem_kodagoda', amount: 9900, deduct: 0, method: 'Full Payment', date: '2026-07-09', note: '' },
            { id: 'col_k2', memberId: 'mem_sachintha', amount: 9900, deduct: 0, method: 'Full Payment', date: '2026-07-09', note: '' },
            { id: 'col_k3', memberId: 'mem_shiran', amount: 9900, deduct: 0, method: 'Full Payment', date: '2026-07-09', note: '' },
            { id: 'col_k4', memberId: 'mem_crew_pool', amount: 31058.50, deduct: 0, method: 'Cash', date: '2026-07-10', note: 'Combined Group Contributions' }
        ],
        expenses: [
            { id: 'ke1', title: 'Kanthale Irrigation VILLA', amount: 4000, category: 'Accommodation', paidBy: 'pool', note: 'Villa Booking' },
            { id: 'ke2', title: 'Cigarette (Batch 1)', amount: 8400, category: 'Drinks & Liquor', paidBy: 'pool', note: '' },
            { id: 'ke3', title: 'Cigarettes (Batch 2)', amount: 5600, category: 'Drinks & Liquor', paidBy: 'pool', note: '' },
            { id: 'ke4', title: 'Liquor & Beverages', amount: 22450, category: 'Drinks & Liquor', paidBy: 'pool', note: '' },
            { id: 'ke5', title: 'BBQ, Meals & Groceries', amount: 14808.50, category: 'Food & Dining', paidBy: 'pool', note: '' },
            { id: 'ke6', title: 'Fuel & Local Transport', amount: 5500, category: 'Transport', paidBy: 'pool', note: '' }
        ]
    },
    {
        id: 'maiya-wedding-2025',
        title: "Maiya's Wedding",
        date: '2025-12-04_05',
        order: 3,
        roster: [
            { memberId: 'mem_kodagoda', absent: false },
            { memberId: 'mem_tharaka', absent: false },
            { memberId: 'mem_lahiru_w', absent: false },
            { memberId: 'mem_iresh', absent: false },
            { memberId: 'mem_gihan', absent: false },
            { memberId: 'mem_crew_pool', absent: false }
        ],
        collections: [
            { id: 'col_mw1', memberId: 'mem_kodagoda', amount: 5000, deduct: 0, method: 'Cash', date: '2025-12-04', note: '' },
            { id: 'col_mw2', memberId: 'mem_tharaka', amount: 5000, deduct: 0, method: 'Cash', date: '2025-12-04', note: '' },
            { id: 'col_mw3', memberId: 'mem_lahiru_w', amount: 4000, deduct: 0, method: 'Cash', date: '2025-12-04', note: '' },
            { id: 'col_mw6', memberId: 'mem_crew_pool', amount: 4388.50, deduct: 0, method: 'Cash', date: '2025-12-05', note: 'Other Group Members' }
        ],
        expenses: [
            { id: 'mwe1', title: 'December 4 Night Bungalow', amount: 10300, category: 'Accommodation', paidBy: 'mem_iresh', note: 'Paid by Iresh' },
            { id: 'mwe2', title: 'December 5 Night Bungalow', amount: 7600, category: 'Accommodation', paidBy: 'mem_gihan', note: 'Paid by Gihan' },
            { id: 'mwe3', title: 'Drinks & Party Supplies', amount: 12500, category: 'Drinks & Liquor', paidBy: 'pool', note: '' },
            { id: 'mwe4', title: 'Meals & Short Eats', amount: 5888.50, category: 'Food & Dining', paidBy: 'pool', note: '' }
        ]
    },
    {
        id: 'matara-2025',
        title: 'Matara Trip',
        date: '2025-06-28_29',
        order: 4,
        roster: [
            { memberId: 'mem_kodagoda', absent: false },
            { memberId: 'mem_tharaka', absent: false },
            { memberId: 'mem_lahiru_w', absent: false },
            { memberId: 'mem_shiran', absent: false },
            { memberId: 'mem_nimesh', absent: false },
            { memberId: 'mem_nalaka', absent: false }
        ],
        collections: [
            { id: 'col_mt1', memberId: 'mem_kodagoda', amount: 6000, deduct: 0, method: 'Full Payment', date: '2025-06-28', note: '' },
            { id: 'col_mt2', memberId: 'mem_tharaka', amount: 5500, deduct: 500, method: 'Cash', date: '2025-06-28', note: '+500 Deduct for Lunch' },
            { id: 'col_mt3', memberId: 'mem_lahiru_w', amount: 6000, deduct: 0, method: 'Full Payment', date: '2025-06-28', note: '' },
            { id: 'col_mt4', memberId: 'mem_shiran', amount: 6000, deduct: 0, method: 'Full Payment', date: '2025-06-28', note: '' },
            { id: 'col_mt5', memberId: 'mem_nimesh', amount: 6000, deduct: 0, method: 'Full Payment', date: '2025-06-28', note: '' },
            { id: 'col_mt6', memberId: 'mem_nalaka', amount: 6000, deduct: 0, method: 'Full Payment', date: '2025-06-28', note: '' }
        ],
        expenses: [
            { id: 'mte1', title: 'Liquor - Teachers 3L', amount: 24600, category: 'Drinks & Liquor', paidBy: 'pool', note: '' },
            { id: 'mte2', title: 'Cigarette 4 Pack', amount: 11200, category: 'Drinks & Liquor', paidBy: 'pool', note: '' },
            { id: 'mte3', title: 'Ude Kama Service Area', amount: 3780, category: 'Food & Dining', paidBy: 'pool', note: 'Highway Breakfast' },
            { id: 'mte4', title: 'Water Bottle', amount: 350, category: 'Food & Dining', paidBy: 'pool', note: '' },
            { id: 'mte5', title: 'Chicken and Eggs', amount: 3900, category: 'Food & Dining', paidBy: 'pool', note: 'Night BBQ' },
            { id: 'mte6', title: 'Villa, Highway & Misc Bills', amount: 28427, category: 'Accommodation', paidBy: 'pool', note: 'Remaining Trip Costs' }
        ]
    },
    {
        id: 'deniyaya-slbc',
        title: 'Deniyaya SLBC',
        date: '2025-04-18',
        order: 5,
        roster: [
            { memberId: 'mem_maiya', absent: false },
            { memberId: 'mem_gonaa', absent: false },
            { memberId: 'mem_gg', absent: false },
            { memberId: 'mem_sataya', absent: false },
            { memberId: 'mem_paniya', absent: false },
            { memberId: 'mem_gaandi', absent: false },
            { memberId: 'mem_chuka', absent: false }
        ],
        collections: [
            { id: 'col_d1', memberId: 'mem_maiya', amount: 5000, deduct: 0, method: 'Full Payment', date: '2025-04-18', note: '' },
            { id: 'col_d2', memberId: 'mem_gonaa', amount: 5000, deduct: 0, method: 'Full Payment', date: '2025-04-18', note: '' },
            { id: 'col_d3', memberId: 'mem_gg', amount: 3500, deduct: 0, method: 'Cash', date: '2025-04-18', note: '' },
            { id: 'col_d4', memberId: 'mem_sataya', amount: 5000, deduct: 0, method: 'Full Payment', date: '2025-04-18', note: '' },
            { id: 'col_d5', memberId: 'mem_paniya', amount: 5000, deduct: 0, method: 'Full Payment', date: '2025-04-18', note: '' },
            { id: 'col_d6', memberId: 'mem_gaandi', amount: 5000, deduct: 0, method: 'Full Payment', date: '2025-04-18', note: '' },
            { id: 'col_d7', memberId: 'mem_chuka', amount: 3500, deduct: 0, method: 'Cash', date: '2025-04-18', note: '' }
        ],
        expenses: [
            { id: 'de1', title: '1L Teachers', amount: 8500, category: 'Drinks & Liquor', paidBy: 'pool', note: '' },
            { id: 'de2', title: 'Bike Petrol (Bottle Transport)', amount: 700, category: 'Transport', paidBy: 'pool', note: '' },
            { id: 'de3', title: 'Cigarette (From CAB Driver)', amount: 3000, category: 'Drinks & Liquor', paidBy: 'pool', note: '' },
            { id: 'de4', title: 'Gold Leaf (10 on the way)', amount: 1500, category: 'Drinks & Liquor', paidBy: 'pool', note: '' },
            { id: 'de5', title: 'Maiya Genapu Badu', amount: 4000, category: 'Food & Dining', paidBy: 'pool', note: '' },
            { id: 'de6', title: 'Villa, Meals & Extra Supplies', amount: 32950, category: 'Accommodation', paidBy: 'pool', note: '' }
        ]
    },
    {
        id: 'maiyas-place',
        title: "Maiya's Place",
        date: '2025-03-10',
        order: 6,
        roster: [
            { memberId: 'mem_maiya', absent: false },
            { memberId: 'mem_gonaa', absent: false },
            { memberId: 'mem_chisa', absent: false },
            { memberId: 'mem_gaandi', absent: true },
            { memberId: 'mem_sataya', absent: false },
            { memberId: 'mem_paniya', absent: false }
        ],
        collections: [
            { id: 'col_mp1', memberId: 'mem_maiya', amount: 4000, deduct: 1400, method: 'Cash', date: '2025-03-10', note: '' },
            { id: 'col_mp2', memberId: 'mem_gonaa', amount: 4000, deduct: 0, method: 'Cash', date: '2025-03-10', note: '' },
            { id: 'col_mp3', memberId: 'mem_chisa', amount: 4000, deduct: 0, method: 'Cash', date: '2025-03-10', note: '' },
            { id: 'col_mp4', memberId: 'mem_sataya', amount: 4000, deduct: 0, method: 'Cash', date: '2025-03-10', note: '' },
            { id: 'col_mp5', memberId: 'mem_paniya', amount: 4000, deduct: 0, method: 'Cash', date: '2025-03-10', note: '' }
        ],
        expenses: [
            { id: 'mpe1', title: 'Liquor', amount: 22500, category: 'Drinks & Liquor', paidBy: 'pool', note: '' },
            { id: 'mpe2', title: 'Maiyage Gedara Badu', amount: 2765, category: 'Food & Dining', paidBy: 'pool', note: '' },
            { id: 'mpe3', title: 'Food City Groceries', amount: 10216, category: 'Food & Dining', paidBy: 'pool', note: '' },
            { id: 'mpe4', title: 'Food City Cigarette', amount: 3812, category: 'Drinks & Liquor', paidBy: 'pool', note: '' },
            { id: 'mpe5', title: 'Maiya Chicken', amount: 3640, category: 'Food & Dining', paidBy: 'pool', note: '' },
            { id: 'mpe6', title: 'Extra Party Supplies', amount: 17455, category: 'Other', paidBy: 'pool', note: '' }
        ]
    },
    {
        id: 'guliyas-place',
        title: "Guliya's Place",
        date: '2025-02-15',
        order: 7,
        roster: [
            { memberId: 'mem_maiya', absent: false },
            { memberId: 'mem_gonaa', absent: false },
            { memberId: 'mem_gg', absent: false },
            { memberId: 'mem_sataya', absent: false },
            { memberId: 'mem_paniya', absent: false },
            { memberId: 'mem_jora', absent: false }
        ],
        collections: [
            { id: 'col_gp1', memberId: 'mem_maiya', amount: 5000, deduct: 0, method: 'Cash', date: '2025-02-15', note: '' },
            { id: 'col_gp2', memberId: 'mem_gonaa', amount: 5000, deduct: 0, method: 'Cash', date: '2025-02-15', note: '' },
            { id: 'col_gp3', memberId: 'mem_gg', amount: 5000, deduct: 0, method: 'Cash', date: '2025-02-15', note: '' },
            { id: 'col_gp4', memberId: 'mem_sataya', amount: 5000, deduct: 0, method: 'Cash', date: '2025-02-15', note: '' },
            { id: 'col_gp5', memberId: 'mem_paniya', amount: 5000, deduct: 0, method: 'Cash', date: '2025-02-15', note: '' },
            { id: 'col_gp6', memberId: 'mem_jora', amount: 5000, deduct: 0, method: 'Cash', date: '2025-02-15', note: '' }
        ],
        expenses: [
            { id: 'gpe1', title: 'Liquor (Local)', amount: 13400, category: 'Drinks & Liquor', paidBy: 'pool', note: '' },
            { id: 'gpe2', title: 'Cigarette', amount: 4500, category: 'Drinks & Liquor', paidBy: 'pool', note: '' },
            { id: 'gpe3', title: 'Pepol and Komadu', amount: 1000, category: 'Food & Dining', paidBy: 'pool', note: '' },
            { id: 'gpe4', title: 'Sausage, Sandy, Mini, Bites & Cheese', amount: 15050, category: 'Food & Dining', paidBy: 'pool', note: '' },
            { id: 'gpe5', title: 'Dinner & Extras', amount: 9513, category: 'Food & Dining', paidBy: 'pool', note: '' }
        ]
    }
];
