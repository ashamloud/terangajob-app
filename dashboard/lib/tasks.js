import { collection, query, orderBy, limit, getDocs, doc, getDoc, updateDoc, deleteDoc, serverTimestamp, where } from 'firebase/firestore';
import { db } from './firebase';

export const getAllTasks = async (limitCount = 50) => {
    try {
        const q = query(collection(db, 'tasks'), orderBy('createdAt', 'desc'), limit(limitCount));
        const snapshot = await getDocs(q);
        const tasks = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

        // Enrich tasks with user details
        const enrichedTasks = await Promise.all(tasks.map(async (task) => {
            if (!task.clientId) return task;

            try {
                const userRef = doc(db, 'users', task.clientId);
                const userSnap = await getDoc(userRef);

                if (userSnap.exists()) {
                    const userData = userSnap.data();
                    return {
                        ...task,
                        clientName: `${userData.prenom || ''} ${userData.nom || ''}`.trim() || 'Utilisateur',
                        clientPhotoURL: userData.photoURL || ''
                    };
                }
            } catch (err) {
                console.error(`Error fetching user ${task.clientId}:`, err);
            }
            return task;
        }));

        return enrichedTasks;
    } catch (error) {
        console.error("Error fetching tasks:", error);
        throw error;
    }
};

export const updateTaskStatus = async (taskId, status) => {
    try {
        const taskRef = doc(db, 'tasks', taskId);
        await updateDoc(taskRef, {
            status: status,
            updatedAt: serverTimestamp()
        });
        return { success: true };
    } catch (error) {
        console.error("Error updating task status:", error);
        return { success: false, error: error.message };
    }
};

export const deleteTask = async (taskId) => {
    try {
        await deleteDoc(doc(db, 'tasks', taskId));
        return { success: true };
    } catch (error) {
        console.error("Error deleting task:", error);
        return { success: false, error: error.message };
    }
};

// ===========================================
// ADMIN: Récupérer les escrows d'une tâche
// ===========================================
export const getTaskEscrows = async (taskId) => {
    try {
        const q = query(
            collection(db, 'escrows'),
            where('taskId', '==', taskId)
        );
        const snapshot = await getDocs(q);
        return snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
    } catch (error) {
        console.error("Error fetching escrows:", error);
        return [];
    }
};

// ===========================================
// ADMIN: Récupérer les candidatures d'une tâche
// ===========================================
export const getTaskApplications = async (taskId) => {
    try {
        const q = query(
            collection(db, 'applications'),
            where('taskId', '==', taskId)
        );
        const snapshot = await getDocs(q);
        const applications = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));

        // Enrichir avec les données utilisateurs
        const enriched = await Promise.all(applications.map(async (app) => {
            try {
                const userRef = doc(db, 'users', app.applicantId);
                const userSnap = await getDoc(userRef);
                if (userSnap.exists()) {
                    const u = userSnap.data();
                    return {
                        ...app,
                        applicantName: `${u.prenom || ''} ${u.nom || ''}`.trim(),
                        applicantPhotoURL: u.photoURL || '',
                    };
                }
            } catch (e) { }
            return app;
        }));

        return enriched;
    } catch (error) {
        console.error("Error fetching applications:", error);
        return [];
    }
};

// ===========================================
// ADMIN: Override status (admin peut forcer)
// ===========================================
export const adminUpdateTaskStatus = async (taskId, status) => {
    try {
        const taskRef = doc(db, 'tasks', taskId);
        await updateDoc(taskRef, {
            status: status,
            updatedAt: serverTimestamp(),
            adminOverride: true,
        });
        return { success: true };
    } catch (error) {
        console.error("Error admin updating task:", error);
        return { success: false, error: error.message };
    }
};
