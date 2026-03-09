import {
    collection,
    query,
    where,
    getDocs,
    writeBatch,
    Timestamp,
    doc
} from 'firebase/firestore';
import { db } from './firebase';

/**
 * Nettoie les données plus vieilles de 15 jours.
 * Supprime les conversations et les tâches complétées/annulées par lots.
 */
export const runDatabaseCleanup = async () => {
    try {
        const fifteenDaysAgo = new Timestamp(
            Math.floor((Date.now() - 15 * 24 * 60 * 60 * 1000) / 1000),
            0
        );

        let totalDeleted = 0;

        // 1. Nettoyer les conversations
        const convQ = query(
            collection(db, "conversations"),
            where("lastMessageAt", "<", fifteenDaysAgo)
        );
        const convSnap = await getDocs(convQ);

        if (!convSnap.empty) {
            const batch = writeBatch(db);
            convSnap.docs.forEach((d) => {
                batch.delete(d.ref);
                totalDeleted++;
            });
            await batch.commit();
        }

        // 2. Nettoyer les tâches (fermées ou annulées)
        const taskQ = query(
            collection(db, "tasks"),
            where("status", "in", ["completed", "cancelled"]),
            where("updatedAt", "<", fifteenDaysAgo)
        );
        const taskSnap = await getDocs(taskQ);

        if (!taskSnap.empty) {
            const batch = writeBatch(db);
            taskSnap.docs.forEach((d) => {
                batch.delete(d.ref);
                totalDeleted++;
            });
            await batch.commit();
        }

        return { success: true, count: totalDeleted };
    } catch (error) {
        console.error("Cleanup error:", error);
        return { success: false, error: error.message };
    }
};
