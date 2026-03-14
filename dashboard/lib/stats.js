import { collection, query, where, getCountFromServer, getDocs, orderBy, limit } from 'firebase/firestore';
import { db } from './firebase';

// Helper: exécute une requête ou retourne un fallback en cas d'erreur
const safeCount = async (ref) => {
    try {
        const snap = await getCountFromServer(ref);
        return snap.data().count;
    } catch (e) {
        console.warn("Count query failed:", e.message);
        return 0;
    }
};

const safeDocs = async (q) => {
    try {
        return (await getDocs(q)).docs;
    } catch (e) {
        console.warn("Docs query failed:", e.message);
        return [];
    }
};

export const getDashboardStats = async () => {
    try {
        const usersRef = collection(db, 'users');
        const tasksRef = collection(db, 'tasks');
        const escrowRef = collection(db, 'escrows');
        const reportsRef = collection(db, 'reports');
        const withdrawalsRef = collection(db, 'withdrawals');
        const transactionsRef = collection(db, 'transactions');
        const pendingRef = query(usersRef, where('verificationStatus', '==', 'pending'));
        const pendingWithdrawalsRef = query(withdrawalsRef, where('status', '==', 'pending'));
        const pendingPaymentsRef = query(transactionsRef, where('method', '==', 'manual'), where('status', '==', 'pending'));

        const [
            totalUsers,
            totalTasks,
            pendingVerifications,
            totalReports,
            pendingWithdrawals,
            pendingPayments,
            escrowDocs,
            withdrawalDocs,
            heldEscrowDocs
        ] = await Promise.all([
            safeCount(usersRef),
            safeCount(tasksRef),
            safeCount(pendingRef),
            safeCount(reportsRef),
            safeCount(pendingWithdrawalsRef),
            safeCount(pendingPaymentsRef),
            safeDocs(query(escrowRef, where('status', '==', 'released'))),
            safeDocs(query(withdrawalsRef, where('status', '==', 'completed'))),
            safeDocs(query(escrowRef, where('status', '==', 'held')))
        ]);

        // Calcul du revenu réel (5% de commission) et volume total
        let totalRevenue = 0;
        let totalVolume = 0;
        escrowDocs.forEach(doc => {
            const amount = doc.data().amount || 0;
            totalVolume += amount;
            totalRevenue += (amount * 0.05);
        });

        // Calcul total des retraits payés
        let totalWithdrawalsAmount = 0;
        withdrawalDocs.forEach(doc => {
            totalWithdrawalsAmount += (doc.data().amount || 0);
        });

        // Calcul des paiements en attente (bloqués en escrow)
        let pendingPaymentsAmount = 0;
        heldEscrowDocs.forEach(doc => {
            pendingPaymentsAmount += (doc.data().amount || 0);
        });

        return {
            totalUsers,
            totalTasks,
            pendingVerifications,
            pendingWithdrawals,
            pendingPayments,
            totalReports,
            totalRevenue: Math.round(totalRevenue),
            totalVolume: Math.round(totalVolume),
            totalWithdrawalsAmount: Math.round(totalWithdrawalsAmount),
            pendingPaymentsAmount: Math.round(pendingPaymentsAmount),
            growth: "+5%"
        };
    } catch (error) {
        console.error("Error fetching dashboard stats:", error);
        return {
            totalUsers: 0,
            totalTasks: 0,
            pendingVerifications: 0,
            pendingWithdrawals: 0,
            totalRevenue: 0,
            growth: "0%"
        };
    }
};

export const getRegionStats = async () => {
    try {
        const usersSnap = await getDocs(collection(db, 'users'));
        const regions = {};
        usersSnap.docs.forEach(doc => {
            const region = doc.data().region || "Inconnue";
            regions[region] = (regions[region] || 0) + 1;
        });

        const total = usersSnap.size || 1;
        return Object.entries(regions)
            .map(([name, count]) => ({
                name,
                count,
                percentage: Math.round((count / total) * 100)
            }))
            .sort((a, b) => b.count - a.count);
    } catch (error) {
        return [];
    }
};

export const getRecentActivities = async (limitCount = 5) => {
    try {
        const [usersSnap, tasksSnap, reportsSnap, withdrawalsSnap, paymentsSnap] = await Promise.all([
            safeDocs(query(collection(db, 'users'), orderBy('createdAt', 'desc'), limit(limitCount))),
            safeDocs(query(collection(db, 'tasks'), orderBy('createdAt', 'desc'), limit(limitCount))),
            safeDocs(query(collection(db, 'reports'), orderBy('createdAt', 'desc'), limit(limitCount))),
            safeDocs(query(collection(db, 'withdrawals'), orderBy('createdAt', 'desc'), limit(limitCount))),
            safeDocs(query(collection(db, 'transactions'), where('method', '==', 'manual'), orderBy('createdAt', 'desc'), limit(limitCount)))
        ]);

        const activities = [
            ...usersSnap.map(doc => ({
                id: doc.id,
                type: 'user',
                title: 'Nouvel utilisateur',
                user: `${doc.data().prenom || ''} ${doc.data().nom || ''}`,
                time: doc.data().createdAt?.toDate() || new Date()
            })),
            ...tasksSnap.map(doc => ({
                id: doc.id,
                type: 'task',
                title: 'Nouvelle tâche',
                user: doc.data().title || 'Tâche sans titre',
                time: doc.data().createdAt?.toDate() || new Date()
            })),
            ...reportsSnap.map(doc => ({
                id: doc.id,
                type: 'report',
                title: 'Signalement reçu',
                user: doc.data().reason || 'Signalement',
                time: doc.data().createdAt?.toDate() || new Date()
            })),
            ...withdrawalsSnap.map(doc => ({
                id: doc.id,
                type: 'withdrawal',
                title: 'Demande de retrait',
                user: `${doc.data().amount?.toLocaleString()} F (${doc.data().method})`,
                time: doc.data().createdAt?.toDate() || new Date()
            })),
            ...paymentsSnap.map(doc => ({
                id: doc.id,
                type: 'payment',
                title: 'Demande de paiement',
                user: `${doc.data().amount?.toLocaleString()} F (${doc.data().method})`,
                time: doc.data().createdAt?.toDate() || new Date()
            }))
        ];

        return activities
            .sort((a, b) => b.time - a.time)
            .slice(0, limitCount);
    } catch (error) {
        console.error("Error fetching recent activities:", error);
        return [];
    }
};
