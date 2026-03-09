import { collection, query, orderBy, limit, getDocs, doc, getDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';

export const getAllReports = async (limitCount = 50) => {
    try {
        const q = query(collection(db, 'reports'), orderBy('createdAt', 'desc'), limit(limitCount));
        const snapshot = await getDocs(q);
        const reports = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

        // Enrich reports with user details
        const enrichedReports = await Promise.all(reports.map(async (report) => {
            const enriched = { ...report };

            // Fetch reporter name
            if (report.reporterId) {
                try {
                    const userSnap = await getDoc(doc(db, 'users', report.reporterId));
                    if (userSnap.exists()) {
                        const data = userSnap.data();
                        enriched.reporterName = `${data.prenom || ''} ${data.nom || ''}`.trim() || 'Utilisateur';
                    }
                } catch (e) {
                    console.error(`Error fetching reporter ${report.reporterId}:`, e);
                }
            }

            // Fetch target name
            if (report.targetId) {
                try {
                    if (report.targetType === 'task') {
                        const taskSnap = await getDoc(doc(db, 'tasks', report.targetId));
                        if (taskSnap.exists()) {
                            enriched.targetName = `Tâche: ${taskSnap.data().title}`;
                        } else {
                            enriched.targetName = `Tâche supprimée`;
                        }
                    } else {
                        const userSnap = await getDoc(doc(db, 'users', report.targetId));
                        if (userSnap.exists()) {
                            const data = userSnap.data();
                            enriched.targetName = `${data.prenom || ''} ${data.nom || ''}`.trim() || 'Utilisateur';
                        }
                    }
                } catch (e) {
                    console.error(`Error fetching target ${report.targetId}:`, e);
                }
            }

            return enriched;
        }));

        return enrichedReports;
    } catch (error) {
        console.error("Error fetching reports:", error);
        throw error;
    }
};

export const updateReportStatus = async (reportId, status) => {
    try {
        const reportRef = doc(db, 'reports', reportId);
        await updateDoc(reportRef, {
            status: status, // pending | resolved | dismissed
            resolvedAt: serverTimestamp()
        });
        return { success: true };
    } catch (error) {
        console.error("Error updating report status:", error);
        return { success: false, error: error.message };
    }
};
