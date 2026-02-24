// ===========================================
// TaskDetailScreen.js — TerangaJob
// Détail d'une tâche + candidature + gestion candidats
// ===========================================

import React, { useState, useEffect } from 'react';
import {
    View, Text, StyleSheet, ScrollView, TouchableOpacity,
    Alert, ActivityIndicator, Modal, TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import colors from '../../constants/colors';
import { useAuth } from '../../contexts/AuthContext';
import {
    getTaskById, applyToTask, updateTaskStatus,
    incrementTaskViews, getTaskApplications,
    acceptApplication, rejectApplication,
} from '../../services/taskService';
import { getOrCreateConversation } from '../../services/messageService';
import { getUserProfile } from '../../services/authService';
import { notifyUser } from '../../services/notificationService';
import categories from '../../constants/categories';
import Avatar from '../../components/ui/Avatar';
import Badge from '../../components/ui/Badge';
import ReviewModal from '../../components/ReviewModal';
import i18n from '../../i18n';

import { useTheme } from '../../contexts/ThemeContext';

const TaskDetailScreen = ({ route, navigation }) => {
    const { taskId, task: initialTask } = route.params || {};
    const { userData, user } = useAuth();
    const { colors } = useTheme(); // On récupère les couleurs du thème actuel
    const [task, setTask] = useState(initialTask || null);
    const [client, setClient] = useState(null);
    const [loading, setLoading] = useState(!initialTask);
    const [applying, setApplying] = useState(false);
    const [applyModalVisible, setApplyModalVisible] = useState(false);
    const [applyMessage, setApplyMessage] = useState('');
    const [reviewModalVisible, setReviewModalVisible] = useState(false);
    const [statusModalVisible, setStatusModalVisible] = useState(false);

    // Candidatures
    const [applications, setApplications] = useState([]);
    const [applicants, setApplicants] = useState({});
    const [loadingApps, setLoadingApps] = useState(false);

    // On génère les styles dynamiquement
    const styles = getStyles(colors);

    const category = categories.find((c) => c.id === task?.category);
    const isOwner = user?.uid === task?.clientId;
    const isAssigned = task?.assignedTo === user?.uid;

    useEffect(() => {
        if (!initialTask && taskId) {
            loadTask();
        }
        if (taskId) incrementTaskViews(taskId);
        if (task?.clientId) loadClient(task.clientId);
    }, []);

    // Charger les candidatures quand le propriétaire ouvre la tâche
    useEffect(() => {
        if (isOwner && task?.id) loadApplications();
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
        const result = await getUserProfile(uid);
        if (result.success) setClient(result.user);
    };

    const loadApplications = async () => {
        setLoadingApps(true);
        const result = await getTaskApplications(task?.id || taskId);
        if (result.success) {
            setApplications(result.applications);
            // Charger les profils des candidats
            const profiles = {};
            for (const app of result.applications) {
                if (!profiles[app.applicantId]) {
                    const profileResult = await getUserProfile(app.applicantId);
                    if (profileResult.success) {
                        profiles[app.applicantId] = profileResult.user;
                    }
                }
            }
            setApplicants(profiles);
        }
        setLoadingApps(false);
    };

    const handleApply = async () => {
        setApplying(true);
        const result = await applyToTask(task.id, user.uid, applyMessage);
        setApplying(false);
        setApplyModalVisible(false);
        if (result.success) {
            Alert.alert('Candidature envoyée !', 'Le client sera notifié de votre candidature.');
            // Notifier le propriétaire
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
        Alert.alert(
            'Accepter ce candidat ?',
            `Voulez-vous assigner "${task.title}" à ${applicants[application.applicantId]?.prenom || 'ce candidat'} ?`,
            [
                { text: 'Annuler', style: 'cancel' },
                {
                    text: 'Accepter',
                    onPress: async () => {
                        const result = await acceptApplication(task.id, application.id, application.applicantId);
                        if (result.success) {
                            setTask((prev) => ({ ...prev, status: 'assigned', assignedTo: application.applicantId }));
                            loadApplications();
                            // Notifier le candidat accepté
                            notifyUser(application.applicantId, 'task', 'Candidature acceptée ! 🎉',
                                `Votre candidature pour "${task.title}" a été acceptée.`,
                                { taskId: task.id }
                            );
                            Alert.alert('Candidat accepté !', 'La tâche a été assignée.');
                        }
                    },
                },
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
                            loadApplications();
                            // Notifier le candidat refusé
                            notifyUser(application.applicantId, 'task', 'Candidature non retenue',
                                `Votre candidature pour "${task.title}" n'a pas été retenue.`,
                                { taskId: task.id }
                            );
                        }
                    },
                },
            ]
        );
    };

    const handleStatusChange = async (newStatus) => {
        Alert.alert(
            'Confirmer',
            `Marquer cette tâche comme "${newStatus}" ?`,
            [
                { text: 'Annuler', style: 'cancel' },
                {
                    text: 'Confirmer',
                    onPress: async () => {
                        await updateTaskStatus(task.id, newStatus);
                        setTask((prev) => ({ ...prev, status: newStatus }));
                        if (newStatus === 'completed') {
                            setReviewModalVisible(true);
                            // Notifier le prestataire
                            if (task.assignedTo) {
                                notifyUser(task.assignedTo, 'task', 'Tâche terminée ✅',
                                    `La tâche "${task.title}" a été marquée comme terminée.`,
                                    { taskId: task.id }
                                );
                            }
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

    const formatBudget = (amount, type) => {
        if (!amount) return 'À négocier';
        const formatted = new Intl.NumberFormat('fr-SN').format(amount);
        if (type === 'hourly') return `${formatted} F/h`;
        if (type === 'negotiable') return 'Négociable';
        return `${formatted} FCFA`;
    };

    const DetailRow = ({ icon, label, value, highlight }) => (
        <View style={styles.detailRow}>
            <MaterialCommunityIcons name={icon} size={18} color={highlight ? colors.primary : colors.textSecondary} />
            <Text style={styles.detailLabel}>{label}</Text>
            <Text style={[styles.detailValue, highlight && { color: colors.primary, fontWeight: '700' }]}>{value}</Text>
        </View>
    );

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            {/* Barre de navigation */}
            <View style={styles.navbar}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <MaterialCommunityIcons name="arrow-left" size={24} color={colors.textPrimary} />
                </TouchableOpacity>
                <Text style={styles.navTitle}>Détail de la tâche</Text>
                {isOwner ? (
                    <TouchableOpacity
                        onPress={() => setStatusModalVisible(true)}
                        style={styles.backBtn}
                    >
                        <MaterialCommunityIcons name="cog-outline" size={22} color={colors.primary} />
                    </TouchableOpacity>
                ) : (
                    <TouchableOpacity onPress={handleReport} style={styles.backBtn}>
                        <MaterialCommunityIcons name="flag-outline" size={22} color={colors.error} />
                    </TouchableOpacity>
                )}
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
                {/* Catégorie + Urgence */}
                <View style={styles.tagsRow}>
                    {category && (
                        <View style={[styles.categoryTag, { backgroundColor: category.color + '18' }]}>
                            <MaterialCommunityIcons name={category.icon} size={14} color={category.color} />
                            <Text style={[styles.categoryTagText, { color: category.color }]}>
                                {category.labelFr}
                            </Text>
                        </View>
                    )}
                    {task.isUrgent && (
                        <View style={styles.urgentTag}>
                            <MaterialCommunityIcons name="lightning-bolt" size={13} color={colors.urgent} />
                            <Text style={styles.urgentText}>Urgent</Text>
                        </View>
                    )}
                    <Badge
                        label={
                            task.status === 'open' ? 'Disponible' :
                                task.status === 'in_progress' || task.status === 'assigned' ? 'En cours' :
                                    task.status === 'completed' ? 'Terminée' :
                                        task.status === 'cancelled' ? 'Annulée' : task.status
                        }
                        variant={
                            task.status === 'open' ? 'success' :
                                task.status === 'completed' ? 'info' :
                                    task.status === 'cancelled' ? 'error' : 'warning'
                        }
                        size="sm"
                    />
                </View>

                {/* Titre */}
                <Text style={styles.taskTitle}>{task.title}</Text>

                {/* Description */}
                <Text style={styles.sectionLabel}>Description</Text>
                <Text style={styles.description}>{task.description || 'Aucune description.'}</Text>

                {/* Détails */}
                <Text style={styles.sectionLabel}>Détails</Text>
                <View style={styles.detailsCard}>
                    <DetailRow icon="map-marker" label="Localisation" value={`${task.ville || ''} ${task.region || ''}`.trim() || 'Non spécifié'} />
                    <DetailRow icon="cash" label="Budget" value={formatBudget(task.budget, task.budgetType)} highlight />
                    <DetailRow icon="account-multiple" label="Candidats" value={`${task.applicantsCount || 0} candidature(s)`} />
                    <DetailRow icon="eye" label="Vues" value={`${task.viewsCount || 0} vue(s)`} />
                </View>

                {/* Client */}
                {client && (
                    <>
                        <Text style={styles.sectionLabel}>Publié par</Text>
                        <TouchableOpacity
                            style={styles.clientCard}
                            onPress={() => navigation.navigate('PublicProfile', { userId: client.uid })}
                        >
                            <Avatar photoURL={client.photoURL} firstName={client.prenom} lastName={client.nom} size={48} isOnline={client.isOnline} showStatus />
                            <View style={styles.clientInfo}>
                                <Text style={styles.clientName}>{client.prenom} {client.nom}</Text>
                                <Text style={styles.clientRegion}>{client.ville || client.region}</Text>
                            </View>
                            {client.isVerified && (
                                <MaterialCommunityIcons name="check-decagram" size={20} color={colors.verified} />
                            )}
                        </TouchableOpacity>
                    </>
                )}

                {/* ===== SECTION CANDIDATURES (propriétaire uniquement) ===== */}
                {isOwner && task.status === 'open' && (
                    <>
                        <Text style={styles.sectionLabel}>
                            {i18n.t('tasks.applicants')} ({applications.length})
                        </Text>
                        {loadingApps ? (
                            <ActivityIndicator color={colors.primary} style={{ paddingVertical: 16 }} />
                        ) : applications.length === 0 ? (
                            <View style={styles.emptyApplicants}>
                                <MaterialCommunityIcons name="account-search-outline" size={36} color={colors.textLight} />
                                <Text style={styles.emptyApplicantsText}>{i18n.t('tasks.noApplicants')}</Text>
                            </View>
                        ) : (
                            applications.filter(a => a.status === 'pending').map((app) => {
                                const profile = applicants[app.applicantId];
                                return (
                                    <View key={app.id} style={styles.applicantCard}>
                                        <View style={styles.applicantHeader}>
                                            <Avatar
                                                photoURL={profile?.photoURL}
                                                firstName={profile?.prenom}
                                                lastName={profile?.nom}
                                                size={44}
                                            />
                                            <View style={styles.applicantInfo}>
                                                <Text style={styles.applicantName}>
                                                    {profile?.prenom || ''} {profile?.nom || ''}
                                                </Text>
                                                <View style={styles.applicantMeta}>
                                                    <MaterialCommunityIcons name="star" size={13} color={colors.accent} />
                                                    <Text style={styles.applicantRating}>
                                                        {(profile?.rating || 0).toFixed(1)}
                                                    </Text>
                                                    <Text style={styles.applicantLocation}>
                                                        • {profile?.ville || profile?.region || 'Sénégal'}
                                                    </Text>
                                                </View>
                                            </View>
                                            {profile?.isVerified && (
                                                <MaterialCommunityIcons name="check-decagram" size={18} color={colors.verified} />
                                            )}
                                        </View>
                                        {app.message ? (
                                            <Text style={styles.applicantMessage}>"{app.message}"</Text>
                                        ) : null}
                                        <View style={styles.applicantActions}>
                                            <TouchableOpacity
                                                style={styles.rejectBtn}
                                                onPress={() => handleRejectCandidate(app)}
                                            >
                                                <MaterialCommunityIcons name="close" size={18} color={colors.error} />
                                                <Text style={styles.rejectBtnText}>Refuser</Text>
                                            </TouchableOpacity>
                                            <TouchableOpacity
                                                style={styles.acceptBtn}
                                                onPress={() => handleAcceptCandidate(app)}
                                            >
                                                <MaterialCommunityIcons name="check" size={18} color="#FFFFFF" />
                                                <Text style={styles.acceptBtnText}>{i18n.t('tasks.selectWorker')}</Text>
                                            </TouchableOpacity>
                                        </View>
                                    </View>
                                );
                            })
                        )}
                    </>
                )}

                {/* Candidatures historiques (assignée/terminée) */}
                {isOwner && task.status !== 'open' && applications.length > 0 && (
                    <>
                        <Text style={styles.sectionLabel}>
                            Candidat assigné
                        </Text>
                        {applications.filter(a => a.status === 'accepted').map((app) => {
                            const profile = applicants[app.applicantId];
                            return (
                                <View key={app.id} style={[styles.applicantCard, { borderColor: colors.success + '30' }]}>
                                    <View style={styles.applicantHeader}>
                                        <Avatar
                                            photoURL={profile?.photoURL}
                                            firstName={profile?.prenom}
                                            lastName={profile?.nom}
                                            size={44}
                                        />
                                        <View style={styles.applicantInfo}>
                                            <Text style={styles.applicantName}>
                                                {profile?.prenom || ''} {profile?.nom || ''}
                                            </Text>
                                            <Badge label="Accepté" variant="success" size="sm" />
                                        </View>
                                    </View>
                                </View>
                            );
                        })}
                    </>
                )}
            </ScrollView>

            {/* Actions */}
            {!isOwner && task.status === 'open' && (
                <View style={styles.actions}>
                    <TouchableOpacity style={styles.contactBtn} onPress={handleContact}>
                        <MaterialCommunityIcons name="message-text" size={20} color={colors.primary} />
                        <Text style={styles.contactBtnText}>Contacter</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={styles.applyBtn}
                        onPress={() => setApplyModalVisible(true)}
                    >
                        <Text style={styles.applyBtnText}>{i18n.t('tasks.apply')}</Text>
                    </TouchableOpacity>
                </View>
            )}

            {isOwner && (
                <View style={styles.actions}>
                    {(task.status === 'in_progress' || task.status === 'assigned') && (
                        <TouchableOpacity
                            style={[styles.applyBtn, { flex: 1.5 }]}
                            onPress={() => handleStatusChange('completed')}
                        >
                            <MaterialCommunityIcons name="check-circle" size={20} color="#FFFFFF" />
                            <Text style={styles.applyBtnText}>Marquer terminée</Text>
                        </TouchableOpacity>
                    )}
                    <TouchableOpacity
                        style={[styles.statusChangeBtn, { flex: 1 }]}
                        onPress={() => setStatusModalVisible(true)}
                    >
                        <MaterialCommunityIcons name="pencil" size={18} color="#FFFFFF" />
                        <Text style={[styles.applyBtnText, { fontSize: 13 }]}>Modifier le statut</Text>
                    </TouchableOpacity>
                </View>
            )}

            {/* Modal candidature */}
            <Modal visible={applyModalVisible} transparent animationType="slide">
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>Envoyer une candidature</Text>
                        <TextInput
                            style={styles.modalInput}
                            placeholder="Présentez-vous et expliquez pourquoi vous êtes le bon choix..."
                            placeholderTextColor={colors.textLight}
                            multiline
                            numberOfLines={5}
                            value={applyMessage}
                            onChangeText={setApplyMessage}
                            textAlignVertical="top"
                        />
                        <View style={styles.modalButtons}>
                            <TouchableOpacity
                                style={styles.cancelBtn}
                                onPress={() => setApplyModalVisible(false)}
                            >
                                <Text style={styles.cancelBtnText}>Annuler</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.submitBtn} onPress={handleApply} disabled={applying}>
                                {applying
                                    ? <ActivityIndicator size="small" color="#FFFFFF" />
                                    : <Text style={styles.submitBtnText}>Envoyer</Text>
                                }
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>

            {/* Modal changement de statut */}
            <Modal visible={statusModalVisible} transparent animationType="slide">
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>Changer le statut de la tâche</Text>

                        <View style={styles.statusOptions}>
                            <TouchableOpacity
                                style={[styles.statusOption, task.status === 'open' && styles.statusOptionActive]}
                                onPress={() => { handleStatusChange('open'); setStatusModalVisible(false); }}
                            >
                                <MaterialCommunityIcons name="clock-outline" size={24} color={task.status === 'open' ? colors.white : colors.success} />
                                <Text style={[styles.statusOptionText, task.status === 'open' && styles.statusOptionTextActive]}>Disponible (Ouverte)</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={[styles.statusOption, (task.status === 'in_progress' || task.status === 'assigned') && styles.statusOptionActive]}
                                onPress={() => { handleStatusChange('in_progress'); setStatusModalVisible(false); }}
                            >
                                <MaterialCommunityIcons name="progress-clock" size={24} color={task.status === 'in_progress' ? colors.white : colors.warning} />
                                <Text style={[styles.statusOptionText, task.status === 'in_progress' && styles.statusOptionTextActive]}>En cours</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={[styles.statusOption, task.status === 'completed' && styles.statusOptionActive]}
                                onPress={() => { handleStatusChange('completed'); setStatusModalVisible(false); }}
                            >
                                <MaterialCommunityIcons name="check-circle-outline" size={24} color={task.status === 'completed' ? colors.white : colors.primary} />
                                <Text style={[styles.statusOptionText, task.status === 'completed' && styles.statusOptionTextActive]}>Terminée</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={[styles.statusOption, task.status === 'cancelled' && styles.statusOptionActive]}
                                onPress={() => { handleStatusChange('cancelled'); setStatusModalVisible(false); }}
                            >
                                <MaterialCommunityIcons name="close-circle-outline" size={24} color={task.status === 'cancelled' ? colors.white : colors.error} />
                                <Text style={[styles.statusOptionText, task.status === 'cancelled' && styles.statusOptionTextActive]}>Annulée</Text>
                            </TouchableOpacity>
                        </View>

                        <TouchableOpacity
                            style={styles.modalCloseBtn}
                            onPress={() => setStatusModalVisible(false)}
                        >
                            <Text style={styles.cancelBtnText}>Fermer</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>

            {/* Modal avis */}
            <ReviewModal
                visible={reviewModalVisible}
                onClose={() => setReviewModalVisible(false)}
                taskId={task?.id}
                reviewedUserId={task?.assignedTo || task?.clientId}
                reviewerName={`${userData?.prenom || ''} ${userData?.nom || ''}`}
            />
        </SafeAreaView>
    );
};

const getStyles = (colors) => StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    navbar: {
        flexDirection: 'row', alignItems: 'center',
        justifyContent: 'space-between', paddingHorizontal: 16,
        paddingVertical: 12, backgroundColor: colors.white,
        borderBottomWidth: 1, borderBottomColor: colors.divider,
    },
    backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
    navTitle: { fontSize: 16, fontWeight: '700', color: colors.textPrimary },
    content: { padding: 16, paddingBottom: 120 },
    tagsRow: { flexDirection: 'row', gap: 8, marginBottom: 12, flexWrap: 'wrap' },
    categoryTag: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
    categoryTagText: { fontSize: 12, fontWeight: '600' },
    urgentTag: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: colors.urgentBackground, paddingHorizontal: 8, paddingVertical: 5, borderRadius: 20 },
    urgentText: { fontSize: 11, fontWeight: '700', color: colors.urgent },
    taskTitle: { fontSize: 20, fontWeight: '800', color: colors.textPrimary, lineHeight: 28, marginBottom: 20 },
    sectionLabel: { fontSize: 13, fontWeight: '700', color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8, marginTop: 16 },
    description: { fontSize: 15, color: colors.textPrimary, lineHeight: 24 },
    detailsCard: { backgroundColor: colors.white, borderRadius: 12, overflow: 'hidden' },
    detailRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderBottomWidth: 1, borderBottomColor: colors.divider },
    detailLabel: { flex: 1, fontSize: 14, color: colors.textSecondary },
    detailValue: { fontSize: 14, color: colors.textPrimary, fontWeight: '600' },
    clientCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.white, borderRadius: 12, padding: 14 },
    clientInfo: { flex: 1 },
    clientName: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
    clientRegion: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },

    // Candidatures
    emptyApplicants: {
        alignItems: 'center', paddingVertical: 24, gap: 8,
        backgroundColor: colors.white, borderRadius: 12,
    },
    emptyApplicantsText: { fontSize: 14, color: colors.textLight },
    applicantCard: {
        backgroundColor: colors.white, borderRadius: 14, padding: 16,
        marginBottom: 10, borderWidth: 1, borderColor: colors.divider,
    },
    applicantHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    applicantInfo: { flex: 1 },
    applicantName: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
    applicantMeta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 },
    applicantRating: { fontSize: 12, fontWeight: '600', color: colors.accent },
    applicantLocation: { fontSize: 12, color: colors.textLight },
    applicantMessage: {
        fontSize: 13, color: colors.textSecondary, fontStyle: 'italic',
        lineHeight: 20, marginTop: 10, marginLeft: 56,
    },
    applicantActions: {
        flexDirection: 'row', gap: 10, marginTop: 14, paddingTop: 12,
        borderTopWidth: 1, borderTopColor: colors.divider,
    },
    rejectBtn: {
        flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        gap: 6, paddingVertical: 10, borderRadius: 10,
        borderWidth: 1.5, borderColor: colors.error + '40', backgroundColor: colors.urgentBackground,
    },
    rejectBtnText: { fontSize: 13, fontWeight: '600', color: colors.error },
    acceptBtn: {
        flex: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        gap: 6, paddingVertical: 10, borderRadius: 10, backgroundColor: colors.success,
    },
    acceptBtnText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },

    // Actions
    actions: {
        position: 'absolute', bottom: 0, left: 0, right: 0,
        flexDirection: 'row', gap: 12, padding: 16,
        backgroundColor: colors.white, borderTopWidth: 1, borderTopColor: colors.divider,
    },
    contactBtn: {
        flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        gap: 6, paddingVertical: 14, borderRadius: 12,
        borderWidth: 2, borderColor: colors.primary, backgroundColor: colors.primarySurface,
    },
    contactBtnText: { fontSize: 14, fontWeight: '700', color: colors.primary },
    applyBtn: {
        flex: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        gap: 6, paddingVertical: 14, borderRadius: 12, backgroundColor: colors.primary,
    },
    applyBtnText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
    modalOverlay: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end' },
    modalContent: { backgroundColor: colors.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24 },
    modalTitle: { fontSize: 18, fontWeight: '800', color: colors.textPrimary, marginBottom: 16 },
    modalInput: {
        backgroundColor: colors.background, borderRadius: 12, padding: 14,
        fontSize: 14, color: colors.textPrimary, minHeight: 100, marginBottom: 16,
    },
    modalButtons: { flexDirection: 'row', gap: 12 },
    cancelBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, borderWidth: 1.5, borderColor: colors.border, alignItems: 'center' },
    cancelBtnText: { fontSize: 14, fontWeight: '600', color: colors.textSecondary },
    submitBtn: { flex: 2, paddingVertical: 14, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center' },
    submitBtnText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
    statusChangeBtn: {
        flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        gap: 6, paddingVertical: 14, borderRadius: 12, backgroundColor: colors.warning,
    },
    statusOptions: {
        gap: 12,
        marginBottom: 20,
    },
    statusOption: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 15,
        padding: 16,
        borderRadius: 12,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.divider,
    },
    statusOptionActive: {
        backgroundColor: colors.primary,
        borderColor: colors.primary,
    },
    statusOptionText: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.textPrimary,
    },
    statusOptionTextActive: {
        color: colors.white,
    },
    modalCloseBtn: {
        paddingVertical: 14,
        borderRadius: 12,
        borderWidth: 1.5,
        borderColor: colors.border,
        alignItems: 'center',
    },
});

export default TaskDetailScreen;
