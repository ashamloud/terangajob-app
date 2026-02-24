// ===========================================
// taskService.js — TerangaJob
// CRUD des tâches + recherche sur Firestore
// ===========================================

import {
    collection,
    doc,
    addDoc,
    getDoc,
    getDocs,
    updateDoc,
    deleteDoc,
    query,
    where,
    orderBy,
    limit,
    onSnapshot,
    serverTimestamp,
    increment,
} from 'firebase/firestore';
import { db } from '../../firebaseConfig';

const TASKS_COLLECTION = 'tasks';
const APPLICATIONS_COLLECTION = 'applications';

// ===========================================
// CRÉER UNE TÂCHE
// ===========================================
export const createTask = async (uid, taskData) => {
    try {
        const task = {
            clientId: uid,
            title: taskData.title,
            description: taskData.description,
            category: taskData.category,
            subCategory: taskData.subCategory || '',
            budget: taskData.budget || 0,
            budgetType: taskData.budgetType || 'fixed', // fixed | hourly | negotiable
            region: taskData.region,
            ville: taskData.ville || '',
            isUrgent: taskData.isUrgent || false,
            photos: taskData.photos || [],
            status: 'open', // open | assigned | in_progress | completed | cancelled
            assignedTo: null,
            applicantsCount: 0,
            viewsCount: 0,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
        };

        const docRef = await addDoc(collection(db, TASKS_COLLECTION), task);
        return { success: true, taskId: docRef.id, task };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

// ===========================================
// RÉCUPÉRER UNE TÂCHE PAR ID
// ===========================================
export const getTaskById = async (taskId) => {
    try {
        const docSnap = await getDoc(doc(db, TASKS_COLLECTION, taskId));
        if (docSnap.exists()) {
            return { success: true, task: { id: docSnap.id, ...docSnap.data() } };
        }
        return { success: false, error: 'Tâche non trouvée' };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

// ===========================================
// LISTE DES TÂCHES DISPONIBLES (avec filtres)
// ===========================================
export const getAvailableTasks = async (filters = {}) => {
    try {
        let q = query(
            collection(db, TASKS_COLLECTION),
            // where('status', '==', 'open'),
            // orderBy('createdAt', 'desc'),
            limit(filters.limit || 30)
        );

        if (filters.category) {
            q = query(
                collection(db, TASKS_COLLECTION),
                // where('status', '==', 'open'),
                where('category', '==', filters.category),
                // orderBy('createdAt', 'desc'),
                limit(filters.limit || 30)
            );
        }

        if (filters.region) {
            q = query(
                collection(db, TASKS_COLLECTION),
                // where('status', '==', 'open'),
                where('region', '==', filters.region),
                // orderBy('createdAt', 'desc'),
                limit(filters.limit || 30)
            );
        }

        const snapshot = await getDocs(q);
        const tasks = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        return { success: true, tasks };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

// ===========================================
// MES TÂCHES (créées par moi)
// ===========================================
export const getMyTasks = async (uid) => {
    try {
        const q = query(
            collection(db, TASKS_COLLECTION),
            where('clientId', '==', uid),
            // orderBy('createdAt', 'desc')
        );
        const snapshot = await getDocs(q);
        const tasks = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        return { success: true, tasks };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

// ===========================================
// TÂCHES ACCEPTÉES (assignées à moi)
// ===========================================
export const getAssignedTasks = async (uid) => {
    try {
        const q = query(
            collection(db, TASKS_COLLECTION),
            where('assignedTo', '==', uid),
            // orderBy('createdAt', 'desc')
        );
        const snapshot = await getDocs(q);
        const tasks = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        return { success: true, tasks };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

// ===========================================
// METTRE À JOUR UNE TÂCHE
// ===========================================
export const updateTask = async (taskId, data) => {
    try {
        await updateDoc(doc(db, TASKS_COLLECTION, taskId), {
            ...data,
            updatedAt: serverTimestamp(),
        });
        return { success: true };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

// ===========================================
// CHANGER LE STATUT D'UNE TÂCHE
// ===========================================
export const updateTaskStatus = async (taskId, status, assignedTo = null) => {
    try {
        const updateData = { status, updatedAt: serverTimestamp() };
        if (assignedTo) updateData.assignedTo = assignedTo;
        await updateDoc(doc(db, TASKS_COLLECTION, taskId), updateData);
        return { success: true };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

// ===========================================
// SUPPRIMER UNE TÂCHE
// ===========================================
export const deleteTask = async (taskId) => {
    try {
        await deleteDoc(doc(db, TASKS_COLLECTION, taskId));
        return { success: true };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

// ===========================================
// POSTULER À UNE TÂCHE
// ===========================================
export const applyToTask = async (taskId, applicantId, message = '') => {
    try {
        // Vérifier si déjà postulé
        const existingQ = query(
            collection(db, APPLICATIONS_COLLECTION),
            where('taskId', '==', taskId),
            where('applicantId', '==', applicantId)
        );
        const existing = await getDocs(existingQ);
        if (!existing.empty) {
            return { success: false, error: 'Vous avez déjà postulé à cette tâche.' };
        }

        // Créer la candidature
        await addDoc(collection(db, APPLICATIONS_COLLECTION), {
            taskId,
            applicantId,
            message,
            status: 'pending', // pending | accepted | rejected
            createdAt: serverTimestamp(),
        });

        // Incrémenter le compteur
        await updateDoc(doc(db, TASKS_COLLECTION, taskId), {
            applicantsCount: increment(1),
        });

        return { success: true };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

// ===========================================
// RÉCUPÉRER LES CANDIDATURES D'UNE TÂCHE
// ===========================================
export const getTaskApplications = async (taskId) => {
    try {
        const q = query(
            collection(db, APPLICATIONS_COLLECTION),
            where('taskId', '==', taskId),
            // orderBy('createdAt', 'asc')
        );
        const snapshot = await getDocs(q);
        const applications = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        return { success: true, applications };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

// ===========================================
// ÉCOUTER LES TÂCHES EN TEMPS RÉEL
// ===========================================
export const subscribeToTasks = (filters = {}, onUpdate, onError) => {
    let q = query(
        collection(db, TASKS_COLLECTION),
        // where('status', '==', 'open'),
        // orderBy('createdAt', 'desc'),
        limit(30)
    );

    return onSnapshot(q, (snapshot) => {
        const tasks = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        onUpdate(tasks);
    }, onError);
};

// ===========================================
// INCRÉMENTER LES VUES
// ===========================================
export const incrementTaskViews = async (taskId) => {
    try {
        await updateDoc(doc(db, TASKS_COLLECTION, taskId), {
            viewsCount: increment(1),
        });
    } catch (_) { }
};

// ===========================================
// ACCEPTER UNE CANDIDATURE
// ===========================================
export const acceptApplication = async (taskId, applicationId, applicantId) => {
    try {
        // Mettre à jour la candidature
        await updateDoc(doc(db, APPLICATIONS_COLLECTION, applicationId), {
            status: 'accepted',
            updatedAt: serverTimestamp(),
        });

        // Assigner la tâche au candidat
        await updateDoc(doc(db, TASKS_COLLECTION, taskId), {
            status: 'assigned',
            assignedTo: applicantId,
            updatedAt: serverTimestamp(),
        });

        // Rejeter les autres candidatures
        const q = query(
            collection(db, APPLICATIONS_COLLECTION),
            where('taskId', '==', taskId),
            where('applicantId', '!=', applicantId)
        );
        const snapshot = await getDocs(q);
        const rejectPromises = snapshot.docs.map((d) =>
            updateDoc(doc(db, APPLICATIONS_COLLECTION, d.id), {
                status: 'rejected',
                updatedAt: serverTimestamp(),
            })
        );
        await Promise.all(rejectPromises);

        return { success: true };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

// ===========================================
// REFUSER UNE CANDIDATURE
// ===========================================
export const rejectApplication = async (applicationId) => {
    try {
        await updateDoc(doc(db, APPLICATIONS_COLLECTION, applicationId), {
            status: 'rejected',
            updatedAt: serverTimestamp(),
        });
        return { success: true };
    } catch (error) {
        return { success: false, error: error.message };
    }
};
