import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Avatar from '../ui/Avatar';
import Badge from '../ui/Badge';
import i18n from '../../i18n';
import { useTheme } from '../../contexts/ThemeContext';

const TaskApplications = ({
    isOwner,
    task,
    applications,
    applicants,
    loadingApps,
    onAccept,
    onReject,
    onNavigateToProfile
}) => {
    const { colors } = useTheme();

    if (!isOwner) return null;

    // Filtrer les candidatures selon le statut de la tâche
    const pendingApps = applications.filter(a => a.status === 'pending');
    const acceptedApps = applications.filter(a => a.status === 'accepted');

    return (
        <View style={styles.container}>
            {/* Candidatures en attente (seulement si tâche ouverte) */}
            {task.status === 'open' && (
                <>
                    <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
                        {i18n.t('tasks.applicants')} ({pendingApps.length})
                    </Text>
                    {loadingApps ? (
                        <ActivityIndicator color={colors.primary} style={{ paddingVertical: 16 }} />
                    ) : pendingApps.length === 0 ? (
                        <View style={[styles.emptyApplicants, { backgroundColor: colors.white }]}>
                            <MaterialCommunityIcons name="account-search-outline" size={36} color={colors.textLight} />
                            <Text style={[styles.emptyApplicantsText, { color: colors.textLight }]}>
                                {i18n.t('tasks.noApplicants')}
                            </Text>
                        </View>
                    ) : (
                        pendingApps.map((app) => {
                            const profile = applicants[app.applicantId];
                            return (
                                <View key={app.id} style={[styles.applicantCard, { backgroundColor: colors.white, borderColor: colors.divider }]}>
                                    <TouchableOpacity
                                        style={styles.applicantHeader}
                                        onPress={() => onNavigateToProfile(app.applicantId)}
                                    >
                                        <Avatar
                                            photoURL={profile?.photoURL}
                                            firstName={profile?.prenom}
                                            lastName={profile?.nom}
                                            size={44}
                                        />
                                        <View style={styles.applicantInfo}>
                                            <Text style={[styles.applicantName, { color: colors.textPrimary }]}>
                                                {profile?.prenom || ''} {profile?.nom || ''}
                                            </Text>
                                            <View style={styles.applicantMeta}>
                                                <MaterialCommunityIcons name="star" size={13} color={colors.accent} />
                                                <Text style={[styles.applicantRating, { color: colors.accent }]}>
                                                    {(profile?.rating || 0).toFixed(1)}
                                                </Text>
                                                <Text style={[styles.applicantLocation, { color: colors.textLight }]}>
                                                    • {profile?.ville || profile?.region || 'Sénégal'}
                                                </Text>
                                            </View>
                                        </View>
                                        {profile?.isVerified && (
                                            <MaterialCommunityIcons name="check-decagram" size={18} color={colors.verified} />
                                        )}
                                    </TouchableOpacity>
                                    {app.message ? (
                                        <Text style={[styles.applicantMessage, { color: colors.textSecondary }]}>"{app.message}"</Text>
                                    ) : null}
                                    <View style={[styles.applicantActions, { borderTopColor: colors.divider }]}>
                                        <TouchableOpacity
                                            style={[styles.rejectBtn, { borderColor: colors.error + '40' }]}
                                            onPress={() => onReject(app)}
                                        >
                                            <MaterialCommunityIcons name="close" size={18} color={colors.error} />
                                            <Text style={[styles.rejectBtnText, { color: colors.error }]}>Refuser</Text>
                                        </TouchableOpacity>
                                        <TouchableOpacity
                                            style={[styles.acceptBtn, { backgroundColor: colors.success }]}
                                            onPress={() => onAccept(app)}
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

            {/* Prestataires acceptés */}
            {task.status !== 'open' && acceptedApps.length > 0 && (
                <>
                    <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
                        {task.isMultiUser ? 'Prestataires assignés' : 'Candidat assigné'}
                    </Text>
                    {acceptedApps.map((app) => {
                        const profile = applicants[app.applicantId];
                        return (
                            <View key={app.id} style={[styles.applicantCard, { backgroundColor: colors.white, borderColor: colors.success + '30' }]}>
                                <TouchableOpacity
                                    style={styles.applicantHeader}
                                    onPress={() => onNavigateToProfile(app.applicantId)}
                                >
                                    <Avatar
                                        photoURL={profile?.photoURL}
                                        firstName={profile?.prenom}
                                        lastName={profile?.nom}
                                        size={44}
                                    />
                                    <View style={styles.applicantInfo}>
                                        <Text style={[styles.applicantName, { color: colors.textPrimary }]}>
                                            {profile?.prenom || ''} {profile?.nom || ''}
                                        </Text>
                                        <View style={{ flexDirection: 'row', gap: 6, marginTop: 4 }}>
                                            <Badge label="Accepté" variant="success" size="sm" />
                                            {app.providerStatus === 'done' && (
                                                <Badge label="Fait ✅" variant="info" size="sm" />
                                            )}
                                        </View>
                                    </View>
                                </TouchableOpacity>
                            </View>
                        );
                    })}
                </>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        marginTop: 4,
    },
    sectionLabel: {
        fontSize: 13,
        fontWeight: '700',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        marginBottom: 8,
        marginTop: 16,
    },
    emptyApplicants: {
        alignItems: 'center',
        paddingVertical: 24,
        gap: 8,
        borderRadius: 12,
    },
    emptyApplicantsText: {
        fontSize: 14,
    },
    applicantCard: {
        borderRadius: 14,
        padding: 16,
        marginBottom: 10,
        borderWidth: 1,
    },
    applicantHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    applicantInfo: {
        flex: 1,
    },
    applicantName: {
        fontSize: 15,
        fontWeight: '700',
    },
    applicantMeta: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        marginTop: 3,
    },
    applicantRating: {
        fontSize: 12,
        fontWeight: '600',
    },
    applicantLocation: {
        fontSize: 12,
    },
    applicantMessage: {
        fontSize: 13,
        fontStyle: 'italic',
        lineHeight: 20,
        marginTop: 10,
        marginLeft: 56,
    },
    applicantActions: {
        flexDirection: 'row',
        gap: 10,
        marginTop: 14,
        paddingTop: 12,
        borderTopWidth: 1,
    },
    rejectBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingVertical: 10,
        borderRadius: 10,
        borderWidth: 1.5,
        backgroundColor: '#FEE2E2',
    },
    rejectBtnText: {
        fontSize: 13,
        fontWeight: '600',
    },
    acceptBtn: {
        flex: 2,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingVertical: 10,
        borderRadius: 10,
    },
    acceptBtnText: {
        fontSize: 13,
        fontWeight: '700',
        color: '#FFFFFF',
    },
});

export default TaskApplications;
