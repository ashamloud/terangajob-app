// ===========================================
// taskService.js — TerangaJob
// CRUD des tâches + workflow métier complet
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
    writeBatch,
    Timestamp,
    arrayUnion,
} from 'firebase/firestore';
import { db, auth, supabaseConfig } from '../../firebaseConfig';
import { createEscrow, releaseEscrow, refundEscrow, createMultiEscrow, releaseMultiEscrows } from './paymentService';
import { notifyUser } from './notificationService';
import { getAppConfig } from './appConfigService';

const SECURE_FUNCTIONS_URL = `${supabaseConfig.url}/functions/v1`;

// Notify workers in the same region about a new task (fire & forget)
const notifyWorkersInRegion = async (region, taskTitle, taskId) => {
    try {
        const q = query(
            collection(db, 'users'),
            where('region', '==', region),
        );
        const snapshot = await getDocs(q);
        const tokens = snapshot.docs
            .map(d => d.data().pushToken)
            .filter(t => t && t.startsWith('ExponentPushToken['));

        if (tokens.length === 0) return;

        await fetch(`${SECURE_FUNCTIONS_URL}/send-push`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'apikey': supabaseConfig.anonKey },
            body: JSON.stringify({
                tokens,
                title: '🆕 Nouvelle tâche disponible !',
                body: taskTitle,
                data: { taskId, screen: 'TaskDetail' }
            })
        });
    } catch (e) {
        console.warn('[Push] Erreur notification région:', e.message);
    }
};

const TASKS_COLLECTION = 'tasks';
const APPLICATIONS_COLLECTION = 'applications';

// ===========================================
// NETTOYAGE DES ANCIENNES TÂCHES (15 JOURS)
// ===========================================
export const cleanupOldTasks = async () => {
    try {
        const fifteenDaysAgo = new Timestamp(
            Math.floor((Date.now() - 15 * 24 * 60 * 60 * 1000) / 1000),
            0
        );

        const q = query(
            collection(db, TASKS_COLLECTION),
            where('status', 'in', ['completed', 'cancelled']),
            where('updatedAt', '<', fifteenDaysAgo)
        );

        const snapshot = await getDocs(q);
        if (snapshot.empty) return { success: true, count: 0 };

        const batch = writeBatch(db);
        snapshot.docs.forEach((d) => {
            batch.delete(d.ref);
        });

        await batch.commit();
        return { success: true, count: snapshot.size };
    } catch (error) {
        console.error('Erreur cleanup tâches:', error);
        return { success: false, error: error.message };
    }
};

// ===========================================
// VÉRIFIER LIMITE TÂCHES UTILISATEURS NON-VÉRIFIÉS
// ===========================================
export const checkUnverifiedLimit = async (uid) => {
    try {
        const userSnap = await getDoc(doc(db, 'users', uid));
        if (!userSnap.exists()) return { allowed: false, error: 'Utilisateur non trouvé' };

        const userData = userSnap.data();
        if (userData.isVerified) return { allowed: true };

        // Compter les tâches terminées par l'utilisateur (en tant que prestataire)
        const q = query(
            collection(db, APPLICATIONS_COLLECTION),
            where('applicantId', '==', uid),
            where('status', '==', 'accepted')
        );
        const snapshot = await getDocs(q);
        const completedCount = snapshot.size;

        if (completedCount >= 5) {
            return {
                allowed: false,
                error: 'Les utilisateurs non-vérifiés ne peuvent pas réaliser plus de 5 tâches. Veuillez vérifier votre identité pour continuer.'
            };
        }
        return { allowed: true, remaining: 5 - completedCount };
    } catch (error) {
        return { allowed: true }; // On ne bloque pas en cas d'erreur technique
    }
};

// ===========================================
// CRÉER UNE TÂCHE
// ===========================================
export const createTask = async (uid, taskData) => {
    try {
        // 1. Récupérer les infos fraîches du client pour la dénormalisation
        const userSnap = await getDoc(doc(db, 'users', uid));
        const userData = userSnap.exists() ? userSnap.data() : {};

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
            isMultiUser: taskData.isMultiUser || false,
            maxProviders: taskData.isMultiUser ? (taskData.maxProviders || 2) : 1,
            photos: taskData.photos || [],

            // Dénormalisation des infos client
            clientName: `${userData.prenom || ''} ${userData.nom || ''}`.trim() || 'Utilisateur',
            clientPhotoURL: userData.photoURL || '',
            clientVerified: userData.isVerified || false,

            status: 'open', // open | assigned | in_progress | done | completed | cancelled
            assignedTo: null,
            assignedProviders: [], // Pour tâches multi-user
            applicantsCount: 0,
            viewsCount: 0,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
        };

        const docRef = await addDoc(collection(db, TASKS_COLLECTION), task);

        // Notifier les travailleurs de la même région (en arrière-plan)
        notifyWorkersInRegion(taskData.region, task.title, docRef.id).catch(() => { });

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
        let q = collection(db, TASKS_COLLECTION);
        const constraints = [where('status', '==', 'open')];

        if (filters.category) {
            constraints.push(where('category', '==', filters.category));
        }

        if (filters.region) {
            constraints.push(where('region', '==', filters.region));
        }

        if (filters.ville) {
            constraints.push(where('ville', '==', filters.ville));
        }

        constraints.push(limit(filters.limit || 30));

        q = query(q, ...constraints);

        const snapshot = await getDocs(q);
        const tasks = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));

        return { success: true, tasks };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

// ===========================================
// MES TÂCHES (créées par moi) - Non archivées
// ===========================================
export const getMyTasks = async (uid) => {
    try {
        const q = query(
            collection(db, TASKS_COLLECTION),
            where('clientId', '==', uid),
        );
        const snapshot = await getDocs(q);
        // Filtrage côté client car not-in sur array n'est pas supporté par simple index
        const tasks = snapshot.docs
            .map((d) => ({ id: d.id, ...d.data() }))
            .filter(t => !(t.archivedBy || []).includes(uid));

        return { success: true, tasks };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

export const subscribeToMyTasks = (uid, onUpdate, onError) => {
    const q = query(
        collection(db, TASKS_COLLECTION),
        where('clientId', '==', uid)
    );

    return onSnapshot(q, (snapshot) => {
        const tasks = snapshot.docs
            .map((d) => ({ id: d.id, ...d.data() }))
            .filter(t => !(t.archivedBy || []).includes(uid));
        onUpdate(tasks);
    }, onError);
};

// ===========================================
// TÂCHES ACCEPTÉES (assignées à moi) - Non archivées
// ===========================================
export const getAssignedTasks = async (uid) => {
    try {
        // Tâches assignées directement (single provider)
        const q1 = query(
            collection(db, TASKS_COLLECTION),
            where('assignedTo', '==', uid),
        );
        const snapshot1 = await getDocs(q1);
        const tasks1 = snapshot1.docs.map((d) => ({ id: d.id, ...d.data() }));

        // Tâches multi-user où l'utilisateur est dans assignedProviders
        const q2 = query(
            collection(db, TASKS_COLLECTION),
            where('assignedProviders', 'array-contains', uid),
        );
        const snapshot2 = await getDocs(q2);
        const tasks2 = snapshot2.docs.map((d) => ({ id: d.id, ...d.data() }));

        // Dédupliquer et filtrer les archivées
        const taskMap = {};
        [...tasks1, ...tasks2].forEach(t => {
            if (!(t.archivedBy || []).includes(uid)) {
                taskMap[t.id] = t;
            }
        });
        const tasks = Object.values(taskMap);

        return { success: true, tasks };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

export const subscribeToAssignedTasks = (uid, onUpdate, onError) => {
    const q1 = query(collection(db, TASKS_COLLECTION), where('assignedTo', '==', uid));
    const q2 = query(collection(db, TASKS_COLLECTION), where('assignedProviders', 'array-contains', uid));

    let tasks1 = [];
    let tasks2 = [];

    const handleUpdate = () => {
        const taskMap = {};
        [...tasks1, ...tasks2].forEach(t => {
            if (!(t.archivedBy || []).includes(uid)) {
                taskMap[t.id] = t;
            }
        });
        onUpdate(Object.values(taskMap));
    };

    const unsub1 = onSnapshot(q1, (sn) => {
        tasks1 = sn.docs.map(d => ({ id: d.id, ...d.data() }));
        handleUpdate();
    }, onError);

    const unsub2 = onSnapshot(q2, (sn) => {
        tasks2 = sn.docs.map(d => ({ id: d.id, ...d.data() }));
        handleUpdate();
    }, onError);

    return () => {
        unsub1();
        unsub2();
    };
};

// ===========================================
// ARCHIVER UNE TÂCHE
// ===========================================
export const archiveTask = async (taskId, uid) => {
    try {
        await updateDoc(doc(db, TASKS_COLLECTION, taskId), {
            archivedBy: arrayUnion(uid),
            updatedAt: serverTimestamp(),
        });
        return { success: true };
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
// CHANGER LE STATUT D'UNE TÂCHE (OWNER ONLY)
// Le propriétaire ne peut que annuler ou terminer
// ===========================================
export const updateTaskStatus = async (taskId, status, isAdmin = false) => {
    try {
        const taskSnap = await getDoc(doc(db, TASKS_COLLECTION, taskId));
        if (!taskSnap.exists()) return { success: false, error: 'Tâche non trouvée' };

        const taskData = taskSnap.data();
        const user = auth.currentUser; // On récupère l'utilisateur actuel pour vérifier l'identité

        // Vérifier que le statut par défaut est final (seul owner peut annuler ou terminer)
        if (status !== 'cancelled' && status !== 'completed') {
            return { success: false, error: 'Vous ne pouvez que annuler ou terminer une tâche.' };
        }

        // --- SÉCURITÉ ---
        // Seul le client ou l'admin peut passer à 'completed' (validation paiement)
        if (status === 'completed' && taskData.clientId !== user?.uid && !isAdmin) {
            return { success: false, error: 'Seul l\'auteur de la tâche peut valider le travail et libérer le paiement.' };
        }

        // Restriction d'annulation si "done" (sauf pour l'admin)
        if (status === 'cancelled' && taskData.status === 'done' && !isAdmin) {
            return { success: false, error: 'Une tâche marquée comme "faite" ne peut plus être annulée. Veuillez contacter le support en cas de litige.' };
        }

        // Si la tâche est déjà terminée ou annulée, seul l'admin peut la modifier (pour annuler)
        if ((taskData.status === 'completed' || taskData.status === 'cancelled') && !isAdmin) {
            return { success: false, error: 'Cette tâche ne peut plus être modifiée.' };
        }

        const updateData = { status, updatedAt: serverTimestamp() };

        // Charger la config dynamique pour les taux de commission
        const appConfig = await getAppConfig();
        const commissionRate = (appConfig.commissionRate || 5) / 100;
        const commissionCap = appConfig.withdrawalFeeCap || 10000;

        // --- LIBÉRATION / REMBOURSEMENT PAIEMENT ---
        if (status === 'completed') {
            if (taskData.isMultiUser && taskData.escrowIds && taskData.escrowIds.length > 0) {
                // Multi-user: libérer tous les escrows
                const releaseResult = await releaseMultiEscrows(taskData.escrowIds);
                if (!releaseResult.success) {
                    console.error('Erreur libération multi-escrow:', releaseResult.error);
                }
                // Notifier tous les prestataires
                for (const providerId of (taskData.assignedProviders || [])) {
                    const share = taskData.budget / (taskData.assignedProviders?.length || 1);
                    let commission = share * commissionRate;
                    if (commission > commissionCap) commission = commissionCap;
                    const net = share - commission;
                    notifyUser(providerId, 'payment', 'Paiement reçu ! 💰',
                        `Vous avez reçu ${Math.round(net).toLocaleString()} FCFA pour la tâche "${taskData.title}".`,
                        { taskId }
                    ).catch(() => { });
                }
            } else if (taskData.escrowId) {
                // Single user: libérer l'escrow
                const releaseResult = await releaseEscrow(taskData.escrowId);
                if (!releaseResult.success) {
                    console.error('Erreur libération escrow:', releaseResult.error);
                }
                // Notifier le prestataire
                if (taskData.assignedTo) {
                    let commission = taskData.budget * commissionRate;
                    if (commission > commissionCap) commission = commissionCap;
                    const net = taskData.budget - commission;
                    notifyUser(taskData.assignedTo, 'payment', 'Paiement reçu ! 💰',
                        `Vous avez reçu ${Math.round(net).toLocaleString()} FCFA pour la tâche "${taskData.title}".`,
                        { taskId }
                    ).catch(() => { });
                }
            }
        }

        if (status === 'cancelled') {
            // Rembourser les escrows
            if (taskData.isMultiUser && taskData.escrowIds && taskData.escrowIds.length > 0) {
                for (const eid of taskData.escrowIds) {
                    await refundEscrow(eid).catch(e => console.error('Erreur remboursement:', e));
                }
            } else if (taskData.escrowId) {
                await refundEscrow(taskData.escrowId).catch(e => console.error('Erreur remboursement:', e));
            }
            // Notifier les prestataires concernés
            const providers = taskData.isMultiUser
                ? (taskData.assignedProviders || [])
                : (taskData.assignedTo ? [taskData.assignedTo] : []);
            for (const pid of providers) {
                notifyUser(pid, 'task', 'Tâche annulée ❌',
                    `La tâche "${taskData.title}" a été annulée. Le paiement sera remboursé.`,
                    { taskId }
                ).catch(() => { });
            }
        }

        await updateDoc(doc(db, TASKS_COLLECTION, taskId), updateData);
        return { success: true };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

// ===========================================
// PRESTATAIRE MARQUE UNE TÂCHE COMME "FAIT"
// ===========================================
export const markTaskAsDone = async (taskId, providerId) => {
    try {
        const taskSnap = await getDoc(doc(db, TASKS_COLLECTION, taskId));
        if (!taskSnap.exists()) return { success: false, error: 'Tâche non trouvée' };

        const taskData = taskSnap.data();

        // Vérifier que la tâche est en cours
        if (taskData.status !== 'in_progress' && taskData.status !== 'assigned') {
            return { success: false, error: 'Cette tâche n\'est pas en cours.' };
        }

        // Vérifier que le prestataire est bien assigné
        const isAssigned = taskData.assignedTo === providerId ||
            (taskData.assignedProviders || []).includes(providerId);
        if (!isAssigned) {
            return { success: false, error: 'Vous n\'êtes pas assigné à cette tâche.' };
        }

        // Mettre à jour le statut de l'application du prestataire
        const appsQ = query(
            collection(db, APPLICATIONS_COLLECTION),
            where('taskId', '==', taskId),
            where('applicantId', '==', providerId),
            where('status', '==', 'accepted')
        );
        const appsSnap = await getDocs(appsQ);
        if (!appsSnap.empty) {
            await updateDoc(doc(db, APPLICATIONS_COLLECTION, appsSnap.docs[0].id), {
                providerStatus: 'done',
                doneAt: serverTimestamp(),
            });
        }

        // Le prestataire a terminé, on marque la tâche comme "done" en attente de validation
        // et non pas "completed" pour ne pas déclencher le paiement
        await updateDoc(doc(db, TASKS_COLLECTION, taskId), {
            status: 'done',
            updatedAt: serverTimestamp(),
        });

        // Notifier le propriétaire que le prestataire a terminé
        notifyUser(taskData.clientId, 'task', 'Travail terminé par le prestataire ✅',
            `Le prestataire a marqué la tâche "${taskData.title}" comme terminée. Veuillez vérifier son travail et valider le paiement.`,
            { taskId }
        ).catch(() => { });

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
        // Vérifier la limite pour les non-vérifiés
        const limitCheck = await checkUnverifiedLimit(applicantId);
        if (!limitCheck.allowed) {
            return { success: false, error: limitCheck.error };
        }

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

        // 3. Récupérer les infos fraîches de l'habitué (applicant) et de la tâche (author)
        const userSnap = await getDoc(doc(db, 'users', applicantId));
        const userData = userSnap.exists() ? userSnap.data() : {};

        const taskSnap = await getDoc(doc(db, TASKS_COLLECTION, taskId));
        if (!taskSnap.exists()) return { success: false, error: 'Tâche non trouvée' };
        const taskData = taskSnap.data();

        // 4. Créer la candidature
        await addDoc(collection(db, APPLICATIONS_COLLECTION), {
            taskId,
            applicantId,
            message,

            // Dénormalisation des infos candidat
            applicantName: `${userData.prenom || ''} ${userData.nom || ''}`.trim() || 'Utilisateur',
            applicantPhotoURL: userData.photoURL || '',
            applicantVerified: userData.isVerified || false,
            applicantRating: userData.rating || 0,

            status: 'pending', // pending | accepted | rejected
            providerStatus: null, // null | done
            createdAt: serverTimestamp(),
        });

        // 5. Mettre à jour la tâche (compteur)
        await updateDoc(doc(db, TASKS_COLLECTION, taskId), {
            applicantsCount: (taskData.applicantsCount || 0) + 1,
        });

        // 6. Notifier l'auteur de la tâche
        if (taskData.clientId) {
            notifyUser(
                taskData.clientId,
                'task',
                'Nouveau candidat ! 👤',
                `Quelqu'un a postulé à votre tâche : "${taskData.title}"`,
                { taskId }
            ).catch(err => console.error('[Task Application Notification Error]:', err));
        }

        return { success: true };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

// ===========================================
// ÉCOUTER LES CANDIDATURES D'UNE TÂCHE EN TEMPS RÉEL
// ===========================================
export const subscribeToApplications = (taskId, onUpdate, onError) => {
    const q = query(
        collection(db, APPLICATIONS_COLLECTION),
        where('taskId', '==', taskId),
        orderBy('createdAt', 'desc')
    );

    return onSnapshot(q, (snapshot) => {
        const applications = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        onUpdate(applications);
    }, (error) => {
        console.warn('[Applications] onSnapshot with orderBy failed, trying fallback:', error.message);
        const qFallback = query(
            collection(db, APPLICATIONS_COLLECTION),
            where('taskId', '==', taskId)
        );
        return onSnapshot(qFallback, (snapshot2) => {
            const applications = snapshot2.docs.map((d) => ({ id: d.id, ...d.data() }));
            applications.sort((a, b) => {
                const dateA = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(0);
                const dateB = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(0);
                return dateB - dateA;
            });
            onUpdate(applications);
        }, onError);
    });
};

// ===========================================
// RÉCUPÉRER LES CANDIDATURES D'UNE TÂCHE
// ===========================================
export const getTaskApplications = async (taskId) => {
    try {
        const q = query(
            collection(db, APPLICATIONS_COLLECTION),
            where('taskId', '==', taskId),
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
        where('status', '==', 'open'),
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
export const acceptApplication = async (taskId, applicationId, applicantId, finalBudget = null) => {
    try {
        const taskRef = doc(db, TASKS_COLLECTION, taskId);
        const taskSnap = await getDoc(taskRef);
        if (!taskSnap.exists()) throw new Error('Tâche non trouvée');

        const taskData = taskSnap.data();
        const budgetToLock = finalBudget !== null ? parseFloat(finalBudget) : (taskData.budget || 0);

        if (taskData.budgetType === 'negotiable' && (finalBudget === null || finalBudget === 0)) {
            return { success: false, error: 'Le prix doit être défini pour les tâches à négocier.' };
        }

        // 1. Créer le paiement bloqué (escrow)
        const escrowResult = await createEscrow(taskData.clientId, applicantId, taskId, budgetToLock);
        if (!escrowResult.success) return escrowResult;

        // 2. Mettre à jour le statut de la candidature
        await updateDoc(doc(db, APPLICATIONS_COLLECTION, applicationId), {
            status: 'accepted',
            updatedAt: serverTimestamp(),
        });

        // 3. Mettre à jour la tâche
        const updateData = {
            status: 'assigned',
            assignedTo: applicantId,
            updatedAt: serverTimestamp(),
            budget: budgetToLock,
            budgetType: 'fixed',
            escrowId: escrowResult.escrowId || null
        };

        await updateDoc(taskRef, updateData);

        // 4. Rejeter les autres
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

        // 5. Notifier le prestataire
        notifyUser(applicantId, 'task', 'Candidature acceptée ! 🎉',
            `Bonne nouvelle ! Votre candidature pour une tâche a été acceptée.`,
            { taskId }
        ).catch(() => { });

        return { success: true };
    } catch (error) {
        console.error('Erreur acceptApplication:', error);
        return { success: false, error: error.message };
    }
};

// ===========================================
// METTRE À JOUR LES INFOS CLIENT DANS TOUTES SES TÂCHES (Propagation)
// ===========================================
export const updateClientInTasks = async (uid, userData) => {
    try {
        const q = query(
            collection(db, TASKS_COLLECTION),
            where('clientId', '==', uid),
            where('status', 'in', ['open', 'assigned', 'in_progress'])
        );
        const snapshot = await getDocs(q);
        if (snapshot.empty) return { success: true };

        const batch = writeBatch(db);
        const name = `${userData.prenom || ''} ${userData.nom || ''}`.trim();

        snapshot.docs.forEach((d) => {
            const updateData = {};
            if (name) updateData.clientName = name;
            if (userData.photoURL !== undefined) updateData.clientPhotoURL = userData.photoURL;
            if (userData.isVerified !== undefined) updateData.clientVerified = userData.isVerified;

            if (Object.keys(updateData).length > 0) {
                batch.update(d.ref, updateData);
            }
        });

        await batch.commit();
        return { success: true };
    } catch (error) {
        console.error('Erreur propagation profil vers tâches:', error);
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
// ===========================================
// METTRE À JOUR LES INFOS CANDIDAT DANS TOUTES SES CANDIDATURES (Propagation)
// ===========================================
export const updateApplicantInApplications = async (uid, userData) => {
    try {
        const q = query(
            collection(db, APPLICATIONS_COLLECTION),
            where('applicantId', '==', uid),
            where('status', '==', 'pending')
        );
        const snapshot = await getDocs(q);
        if (snapshot.empty) return { success: true };

        const batch = writeBatch(db);
        const name = `${userData.prenom || ''} ${userData.nom || ''}`.trim();

        snapshot.docs.forEach((d) => {
            const updateData = {};
            if (name) updateData.applicantName = name;
            if (userData.photoURL !== undefined) updateData.applicantPhotoURL = userData.photoURL;
            if (userData.isVerified !== undefined) updateData.applicantVerified = userData.isVerified;
            if (userData.rating !== undefined) updateData.applicantRating = userData.rating;

            if (Object.keys(updateData).length > 0) {
                batch.update(d.ref, updateData);
            }
        });

        await batch.commit();
        return { success: true };
    } catch (error) {
        console.error('Erreur propagation profil vers candidatures:', error);
        return { success: false, error: error.message };
    }
};
