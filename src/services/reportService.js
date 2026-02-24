// ===========================================
// reportService.js — TerangaJob
// Gestion des signalements
// ===========================================

import {
    collection,
    doc,
    addDoc,
    getDocs,
    query,
    where,
    orderBy,
    serverTimestamp,
} from 'firebase/firestore';
import { db } from '../../firebaseConfig';

const REPORTS_COLLECTION = 'reports';

// ===========================================
// CRÉER UN SIGNALEMENT
// ===========================================
export const createReport = async (reporterId, targetId, targetType, reason, description) => {
    try {
        // Anti-doublon : un seul signalement par user/cible
        const existingQ = query(
            collection(db, REPORTS_COLLECTION),
            where('reporterId', '==', reporterId),
            where('targetId', '==', targetId)
        );
        const existing = await getDocs(existingQ);
        if (!existing.empty) {
            return { success: false, error: 'Vous avez déjà signalé cet élément.' };
        }

        await addDoc(collection(db, REPORTS_COLLECTION), {
            reporterId,
            targetId,
            targetType, // 'user' | 'task'
            reason,     // fraud | harassment | fakeProfile | inappropriate | other
            description,
            status: 'pending', // pending | reviewed | dismissed
            createdAt: serverTimestamp(),
        });

        return { success: true };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

// ===========================================
// MES SIGNALEMENTS
// ===========================================
export const getMyReports = async (uid) => {
    try {
        const q = query(
            collection(db, REPORTS_COLLECTION),
            where('reporterId', '==', uid),
            orderBy('createdAt', 'desc')
        );
        const snapshot = await getDocs(q);
        const reports = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        return { success: true, reports };
    } catch (error) {
        return { success: false, error: error.message };
    }
};
