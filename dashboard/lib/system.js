import {
    collection,
    query,
    where,
    getDocs,
    writeBatch,
    Timestamp,
    orderBy,
    limit,
} from 'firebase/firestore';
import { db } from './firebase';

/**
 * Supprime des documents par lots de 400 max (limite Firestore = 500).
 */
const deleteBatched = async (docs) => {
    let count = 0;
    const BATCH_SIZE = 400;

    for (let i = 0; i < docs.length; i += BATCH_SIZE) {
        const batch = writeBatch(db);
        const chunk = docs.slice(i, i + BATCH_SIZE);
        chunk.forEach((d) => batch.delete(d.ref));
        await batch.commit();
        count += chunk.length;
    }

    return count;
};

/**
 * Nettoie les données plus vieilles de 15 jours.
 * - Conversations sans message depuis 15j
 * - Tâches complétées ou annulées depuis 15j
 */
export const runDatabaseCleanup = async () => {
    try {
        const fifteenDaysAgo = new Timestamp(
            Math.floor((Date.now() - 15 * 24 * 60 * 60 * 1000) / 1000),
            0
        );

        let totalDeleted = 0;

        // 1. Nettoyer les conversations anciennes
        try {
            const convQ = query(
                collection(db, "conversations"),
                where("lastMessageAt", "<", fifteenDaysAgo)
            );
            const convSnap = await getDocs(convQ);
            if (!convSnap.empty) {
                totalDeleted += await deleteBatched(convSnap.docs);
            }
        } catch (convError) {
            console.warn("Erreur nettoyage conversations:", convError.message);
            // On continue avec les tâches même si les conversations échouent
        }

        // 2. Nettoyer les tâches complétées anciennes
        try {
            const completedQ = query(
                collection(db, "tasks"),
                where("status", "==", "completed"),
                where("updatedAt", "<", fifteenDaysAgo)
            );
            const completedSnap = await getDocs(completedQ);
            if (!completedSnap.empty) {
                totalDeleted += await deleteBatched(completedSnap.docs);
            }
        } catch (taskError) {
            console.warn("Erreur nettoyage tâches complétées:", taskError.message);
        }

        // 3. Nettoyer les tâches annulées anciennes
        try {
            const cancelledQ = query(
                collection(db, "tasks"),
                where("status", "==", "cancelled"),
                where("updatedAt", "<", fifteenDaysAgo)
            );
            const cancelledSnap = await getDocs(cancelledQ);
            if (!cancelledSnap.empty) {
                totalDeleted += await deleteBatched(cancelledSnap.docs);
            }
        } catch (taskError) {
            console.warn("Erreur nettoyage tâches annulées:", taskError.message);
        }

        return { success: true, count: totalDeleted };
    } catch (error) {
        console.error("Cleanup error:", error);
        return { success: false, error: error.message };
    }
};
