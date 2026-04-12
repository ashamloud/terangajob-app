import React, { useState, useEffect } from 'react';
import {
    View, Text, StyleSheet, ScrollView, TouchableOpacity,
    Alert, ActivityIndicator, Platform, Share, Linking, TextInput
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import {
    getTaskById, applyToTask, updateTaskStatus,
    incrementTaskViews, getTaskApplications, subscribeToApplications,
    acceptApplication, rejectApplication, markTaskAsDone,
} from '../../services/taskService';
import { getOrCreateConversation } from '../../services/messageService';
import { getUserProfilePublic } from '../../services/authService';
import { notifyUser } from '../../services/notificationService';
import categories from '../../constants/categories';
import ReviewModal from '../../components/ReviewModal';

// Nouveaux composants extraits
import TaskHeader from '../../components/tasks/TaskHeader';
import TaskInfo from '../../components/tasks/TaskInfo';
import TaskAuthor from '../../components/tasks/TaskAuthor';
import TaskApplications from '../../components/tasks/TaskApplications';
import TaskApplyModal from '../../components/tasks/TaskApplyModal';
import TaskNegotiateModal from '../../components/tasks/TaskNegotiateModal';
import TaskFooter from '../../components/tasks/TaskFooter';

import { useTheme } from '../../contexts/ThemeContext';

const TaskDetailScreen = ({ route, navigation }) => {
    const { taskId, task: initialTask } = route.params || {};
    const { userData, user } = useAuth();
    const { colors } = useTheme();
    const insets = useSafeAreaInsets();

    const [task, setTask] = useState(initialTask || null);
    const [client, setClient] = useState(null);
    const [loading, setLoading] = useState(!initialTask);
    const [applying, setApplying] = useState(false);
    const [applyModalVisible, setApplyModalVisible] = useState(false);
    const [applyMessage, setApplyMessage] = useState('');
    const [reviewModalVisible, setReviewModalVisible] = useState(false);
    
    // Annulation
    const [cancelModalVisible, setCancelModalVisible] = useState(false);
    const [cancelReason, setCancelReason] = useState('');
    const [cancelling, setCancelling] = useState(false);

    // Candidatures
    const [applications, setApplications] = useState([]);
    const [loadingApps, setLoadingApps] = useState(false);
    const [negotiateModalVisible, setNegotiateModalVisible] = useState(false);
    const [selectedApplication, setSelectedApplication] = useState(null);
    const [accepting, setAccepting] = useState(false);

    const styles = getStyles(colors, insets);

    const category = categories.find((c) => c.id === task?.category);
    const isOwner = user?.uid === task?.clientId;
    const isAssigned = task?.assignedTo === user?.uid ||
        (task?.assignedProviders || []).includes(user?.uid);

    useEffect(() => {
        loadTask();
        if (taskId) incrementTaskViews(taskId);

        // Proactive prompt for owner if task is done
        if (isOwner && task?.status === 'done') {
            setTimeout(() => {
                Alert.alert(
                    'Travail terminé ! 🎊',
                    'Le prestataire a marqué la tâche comme terminée. Souhaitez-vous valider le travail et libérer le paiement maintenant ?',
                    [
                        { text: 'Plus tard', style: 'cancel' },
                        { text: 'Valider & Payer', onPress: () => handleStatusChange('completed') }
                    ]
                );
            }, 1000);
        }
    }, [isOwner, task?.status === 'done']);

    useEffect(() => {
        if (isOwner && task?.id) {
            setLoadingApps(true);
            const unsubscribe = subscribeToApplications(
                task.id,
                (newApps) => {
                    setApplications(newApps);
                    setLoadingApps(false);
                },
                (error) => {
                    console.error('[TaskDetail] Apps Error:', error);
                    setLoadingApps(false);
                }
            );
            return () => unsubscribe();
        }
    }, [isOwner, task?.id]);

    const loadTask = async () => {
        setLoading(true);
        const result = await getTaskById(taskId);
        if (result.success) {
            setTask(result.task);
            loadClient(result.task.clientId);
        }
        setLoading(false);
    };

    const loadClient = async (uid) => {
        const result = await getUserProfilePublic(uid);
        if (result.success) setClient(result.user);
    };


    const handleApply = async () => {
        setApplying(true);
        const result = await applyToTask(task.id, user.uid, applyMessage);
        setApplying(false);
        setApplyModalVisible(false);
        if (result.success) {
            Alert.alert('Candidature envoyée !', 'Le client sera notifié de votre candidature.');
            notifyUser(task.clientId, 'task', 'Nouvelle candidature',
                `${userData?.prenom || ''} a postulé à "${task.title}"`,
                { taskId: task.id }
            );
        } else {
            Alert.alert('Erreur', result.error);
        }
    };

    const handleContact = async () => {
        if (!task?.clientId) return;
        const result = await getOrCreateConversation(user.uid, task.clientId, task.id);
        if (result.success) {
            navigation.navigate('Chat', {
                conversationId: result.conversationId,
                otherUserId: task.clientId,
                otherUserName: `${client?.prenom} ${client?.nom}`,
            });
        }
    };

    const handleAcceptCandidate = async (application) => {
        const candidateName = application.applicantName || 'ce candidat';
        const isNegotiable = task.budgetType === 'negotiable';

        const performAccept = async (finalPrice = null) => {
            if (isNegotiable && (!finalPrice || finalPrice === 0)) {
                Alert.alert('Erreur', 'Le prix doit être défini pour les tâches à négocier.');
                return;
            }

            setAccepting(true);
            const result = await acceptApplication(task.id, application.id, application.applicantId, finalPrice);
            setAccepting(false);
            setNegotiateModalVisible(false);

            if (result.success) {
                const freshResult = await getTaskById(task.id);
                if (freshResult.success) setTask(freshResult.task);
                notifyUser(application.applicantId, 'task', 'Candidature acceptée ! 🎉',
                    `Votre candidature pour "${task.title}" a été acceptée.`,
                    { taskId: task.id }
                );
                Alert.alert('Candidat accepté !',
                    task.isMultiUser ? 'Le prestataire a été ajouté à la tâche.' : 'La tâche a été assignée.'
                );
            } else {
                Alert.alert('Erreur', result.error);
            }
        };

        if (isNegotiable) {
            setSelectedApplication(application);
            setNegotiateModalVisible(true);
            return;
        }

        Alert.alert(
            'Accepter ce candidat ?',
            `Voulez-vous assigner "${task.title}" à ${candidateName} ?`,
            [
                { text: 'Annuler', style: 'cancel' },
                { text: 'Accepter', onPress: () => performAccept() },
            ]
        );
    };

    const handleRejectCandidate = async (application) => {
        Alert.alert(
            'Refuser ce candidat ?',
            'Cette action est irréversible.',
            [
                { text: 'Annuler', style: 'cancel' },
                {
                    text: 'Refuser',
                    style: 'destructive',
                    onPress: async () => {
                        const result = await rejectApplication(application.id);
                        if (result.success) {
                            notifyUser(application.applicantId, 'task', 'Candidature non retenue',
                                `Votre candidature pour "${task.title}" n'a pas été retenue.`,
                                { taskId: task.id }
                            ).catch(() => { });
                        }
                    },
                },
            ]
        );
    };

    const handleStatusChange = async (newStatus) => {
        if (newStatus !== 'cancelled' && newStatus !== 'completed') {
            Alert.alert('Action impossible', 'Vous ne pouvez que annuler ou terminer une tâche.');
            return;
        }
        if (newStatus === 'cancelled' && task.status === 'done') {
            Alert.alert('Action impossible', 'Une tâche marquée comme "faite" ne peut plus être annulée.');
            return;
        }

        if (task.status === 'completed' || task.status === 'cancelled') {
            Alert.alert('Action impossible', 'Une tâche terminée ou annulée ne peut plus être modifiée.');
            return;
        }

        const statusLabels = { cancelled: 'annulée', completed: 'terminée' };
        
        // Si c'est une annulation d'une tâche DÉJÀ assignée par son propriétaire
        if (newStatus === 'cancelled' && isAssigned) {
            const isAdmin = userData?.role === 'admin' || userData?.isAdmin;
            if (!isAdmin) {
                // Forcer la justification
                setCancelReason('');
                setCancelModalVisible(true);
                return;
            }
        }

        Alert.alert(
            'Confirmer',
            `Marquer cette tâche comme "${statusLabels[newStatus]}" ?`,
            [
                { text: 'Annuler', style: 'cancel' },
                {
                    text: 'Confirmer',
                    onPress: async () => {
                        const isAdmin = userData?.role === 'admin' || userData?.isAdmin;
                        const result = await updateTaskStatus(task.id, newStatus, isAdmin);
                        if (result.success) {
                            const freshResult = await getTaskById(task.id);
                            if (freshResult.success) {
                                const freshTask = freshResult.task;
                                setTask(freshTask);
                                if (newStatus === 'completed') setReviewModalVisible(true);
                            }
                        } else {
                            Alert.alert('Erreur', result.error);
                        }
                    },
                },
            ]
        );
    };

    const submitCancelReason = async () => {
        if (!cancelReason || cancelReason.trim().length < 10) {
            Alert.alert('Erreur', 'Veuillez fournir une explication détaillée (minimum 10 caractères) pour protéger les droits du prestataire.');
            return;
        }

        setCancelling(true);
        const isAdmin = userData?.role === 'admin' || userData?.isAdmin;
        // The updateTaskStatus must be updated to accept cancelReason in taskService
        const result = await updateTaskStatus(task.id, 'cancelled', isAdmin, cancelReason.trim());
        setCancelling(false);
        setCancelModalVisible(false);

        if (result.success) {
            Alert.alert('Tâche annulée', 'L\'annulation et votre justification ont été enregistrées.');
            const freshResult = await getTaskById(task.id);
            if (freshResult.success) setTask(freshResult.task);
        } else {
            Alert.alert('Erreur', result.error);
        }
    };

    const handleMarkAsDone = async () => {
        Alert.alert(
            'Marquer comme fait ?',
            'Confirmez que vous avez terminé cette tâche. Le client sera notifié pour valider.',
            [
                { text: 'Annuler', style: 'cancel' },
                {
                    text: 'Confirmer',
                    onPress: async () => {
                        const result = await markTaskAsDone(task.id, user.uid);
                        if (result.success) {
                            const freshResult = await getTaskById(task.id);
                            if (freshResult.success) setTask(freshResult.task);
                            Alert.alert('Bravo ! ✅', 'Le client sera notifié pour valider et déclencher le paiement.');
                        } else {
                            Alert.alert('Erreur', result.error);
                        }
                    },
                },
            ]
        );
    };

    const handleReport = () => {
        navigation.navigate('Report', {
            targetId: task.id,
            targetType: 'task',
            targetName: task.title,
        });
    };

    const handleNavigateToProfile = (uid) => {
        navigation.navigate('PublicProfile', { userId: uid });
    };

    const handleShare = async () => {
        const shareUrl = `https://terangajob.netlify.app`;
        const budget = task.budget ? `${task.budget.toLocaleString()} FCFA` : 'Négociable';
        const shareMessage = `🔧 ${task.title}\n💰 ${budget}\n📍 ${task.region || 'Sénégal'}\n\nDécouvrez cette tâche sur TerangaJob :\n${shareUrl}`;

        if (Platform.OS === 'web') {
            // Web: copy to clipboard + WhatsApp option
            Alert.alert(
                'Partager cette tâche',
                '',
                [
                    {
                        text: '📋 Copier le lien',
                        onPress: () => {
                            if (navigator.clipboard) {
                                navigator.clipboard.writeText(shareMessage);
                                Alert.alert('Copié !', 'Le texte a été copié dans le presse-papier.');
                            }
                        },
                    },
                    {
                        text: 'WhatsApp',
                        onPress: () => {
                            Linking.openURL(`https://wa.me/?text=${encodeURIComponent(shareMessage)}`);
                        },
                    },
                    { text: 'Annuler', style: 'cancel' },
                ]
            );
        } else {
            // Mobile: native share sheet
            try {
                await Share.share({
                    message: shareMessage,
                    title: task.title,
                });
            } catch (e) {
                // User cancelled
            }
        }
    };

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={colors.primary} />
            </View>
        );
    }

    if (!task) {
        return (
            <View style={styles.loadingContainer}>
                <Text style={{ color: colors.textSecondary }}>Tâche introuvable</Text>
            </View>
        );
    }

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            {/* Barre de navigation */}
            <View style={styles.navbar}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <MaterialCommunityIcons name="arrow-left" size={24} color={colors.textPrimary} />
                </TouchableOpacity>
                <Text style={styles.navTitle}>Détail de la tâche</Text>
                <View style={{ flexDirection: 'row', gap: 4 }}>
                    <TouchableOpacity onPress={handleShare} style={styles.backBtn}>
                        <MaterialCommunityIcons name="share-variant-outline" size={20} color={colors.primary} />
                    </TouchableOpacity>
                    {!isOwner && (
                        <TouchableOpacity onPress={handleReport} style={styles.backBtn}>
                            <MaterialCommunityIcons name="flag-outline" size={20} color={colors.error} />
                        </TouchableOpacity>
                    )}
                </View>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
                <TaskHeader task={task} category={category} />
                <TaskInfo task={task} />
                <TaskAuthor client={client} onNavigateToProfile={handleNavigateToProfile} />

                <TaskApplications
                    isOwner={isOwner}
                    task={task}
                    applications={applications}
                    loadingApps={loadingApps}
                    onAccept={handleAcceptCandidate}
                    onReject={handleRejectCandidate}
                    onNavigateToProfile={handleNavigateToProfile}
                />

                {/* Info: tâche marquée "done" par le prestataire */}
                {isOwner && task.status === 'done' && (
                    <View style={styles.doneInfoBox}>
                        <MaterialCommunityIcons name="check-circle-outline" size={22} color="#8B5CF6" />
                        <View style={{ flex: 1 }}>
                            <Text style={styles.doneInfoTitle}>Le prestataire a terminé !</Text>
                            <Text style={styles.doneInfoText}>
                                Vérifiez le travail et confirmez pour libérer le paiement.
                            </Text>
                        </View>
                    </View>
                )}
            </ScrollView>

            <TaskFooter
                isOwner={isOwner}
                isAssigned={isAssigned}
                task={task}
                userData={userData}
                onContact={handleContact}
                onApply={() => setApplyModalVisible(true)}
                onMarkAsDone={handleMarkAsDone}
                onStatusChange={handleStatusChange}
                insets={insets}
            />

            <TaskApplyModal
                visible={applyModalVisible}
                onClose={() => setApplyModalVisible(false)}
                message={applyMessage}
                onMessageChange={setApplyMessage}
                onApply={handleApply}
                applying={applying}
                insets={insets}
            />

            <ReviewModal
                visible={reviewModalVisible}
                onClose={() => setReviewModalVisible(false)}
                taskId={task?.id || taskId}
                reviewerId={user?.uid}
                reviewerName={`${userData?.prenom || ''} ${userData?.nom || ''}`.trim()}
                reviewerPhotoURL={userData?.photoURL || ''}
                targetId={user?.uid === task?.clientId ? task?.assignedTo : task?.clientId}
                targetName={user?.uid === task?.clientId
                    ? (applications.find(a => a.applicantId === task?.assignedTo)?.applicantName || 'le prestataire')
                    : (client?.prenom || 'le client')}
            />

            <TaskNegotiateModal
                visible={negotiateModalVisible}
                onClose={() => setNegotiateModalVisible(false)}
                onConfirm={(price) => {
                    if (selectedApplication) {
                        const candidateName = selectedApplication.applicantName || 'ce candidat';
                        const isNegotiable = task.budgetType === 'negotiable';

                        const performAccept = async (finalPrice = null) => {
                            setAccepting(true);
                            const result = await acceptApplication(task.id, selectedApplication.id, selectedApplication.applicantId, finalPrice);
                            setAccepting(false);
                            setNegotiateModalVisible(false);

                            if (result.success) {
                                const freshResult = await getTaskById(task.id);
                                if (freshResult.success) setTask(freshResult.task);
                                notifyUser(selectedApplication.applicantId, 'task', 'Candidature acceptée ! 🎉',
                                    `Votre candidature pour "${task.title}" a été acceptée.`,
                                    { taskId: task.id }
                                );
                                Alert.alert('Candidat accepté !',
                                    task.isMultiUser ? 'Le prestataire a été ajouté à la tâche.' : 'La tâche a été assignée.'
                                );
                            } else {
                                Alert.alert('Erreur', result.error);
                            }
                        };
                        performAccept(price);
                    }
                }}
                candidateName={selectedApplication?.applicantName || 'le candidat'}
                isLoading={accepting}
                insets={insets}
            />

            {/* MODAL D'ANNULATION AVEC JUSTIFICATION */}
            {cancelModalVisible && (
                <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay, justifyContent: 'center', padding: 24, zIndex: 999 }]}>
                    <View style={{ backgroundColor: colors.card, borderRadius: 24, padding: 24 }}>
                        <Text style={{ fontSize: 18, fontWeight: '800', color: colors.error, marginBottom: 8 }}>Justification requise</Text>
                        <Text style={{ fontSize: 14, color: colors.textSecondary, marginBottom: 16 }}>
                            Cette tâche étant déjà assignée, son annulation bloque l'argent sécurisé pour le prestataire. Veuillez justifier cette annulation pour notre support.
                        </Text>
                        <TextInput
                            style={{ backgroundColor: colors.background, borderRadius: 12, padding: 16, minHeight: 100, textAlignVertical: 'top', color: colors.textPrimary, borderWidth: 1, borderColor: colors.divider }}
                            placeholder="Raison de l'annulation..."
                            placeholderTextColor={colors.textLight}
                            value={cancelReason}
                            onChangeText={setCancelReason}
                            multiline
                        />
                        <View style={{ flexDirection: 'row', gap: 12, marginTop: 24 }}>
                            <TouchableOpacity onPress={() => setCancelModalVisible(false)} style={{ flex: 1, padding: 14, borderRadius: 12, borderWidth: 1, borderColor: colors.divider, alignItems: 'center' }}>
                                <Text style={{ color: colors.textSecondary, fontWeight: '600' }}>Fermer</Text>
                            </TouchableOpacity>
                            <TouchableOpacity onPress={submitCancelReason} disabled={cancelling} style={{ flex: 1, padding: 14, borderRadius: 12, backgroundColor: colors.error, alignItems: 'center', opacity: cancelling ? 0.7 : 1 }}>
                                {cancelling ? <ActivityIndicator color="#fff" /> : <Text style={{ color: '#fff', fontWeight: '700' }}>Confirmer</Text>}
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            )}
        </SafeAreaView>
    );
};

const getStyles = (colors, insets = { bottom: 0 }) => StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    navbar: {
        flexDirection: 'row', alignItems: 'center',
        justifyContent: 'space-between', paddingHorizontal: 16,
        paddingVertical: 12, backgroundColor: colors.card,
        borderBottomWidth: 1, borderBottomColor: colors.divider,
    },
    backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
    navTitle: { fontSize: 16, fontWeight: '700', color: colors.textPrimary },
    content: { padding: 16, paddingBottom: 160 },

    // Done info box
    doneInfoBox: {
        flexDirection: 'row', alignItems: 'center', gap: 12,
        backgroundColor: '#8B5CF610', padding: 16, borderRadius: 14,
        marginTop: 16, borderWidth: 1, borderColor: '#8B5CF630',
    },
    doneInfoTitle: { fontSize: 14, fontWeight: '700', color: '#8B5CF6', marginBottom: 2 },
    doneInfoText: { fontSize: 13, color: colors.textSecondary, lineHeight: 18 },
});

export default TaskDetailScreen;

