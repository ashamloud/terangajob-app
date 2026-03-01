// ===========================================
// ReportScreen.js — TerangaJob
// Signaler un utilisateur ou une tâche
// ===========================================

import React, { useState } from 'react';
import {
    View, Text, StyleSheet, TouchableOpacity,
    TextInput, Alert, ActivityIndicator, ScrollView,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { useAuth } from '../../contexts/AuthContext';
import { createReport } from '../../services/reportService';
import i18n from '../../i18n';

const REASONS = [
    { id: 'fraud', icon: 'alert-octagon' },
    { id: 'harassment', icon: 'account-alert' },
    { id: 'fakeProfile', icon: 'account-cancel' },
    { id: 'inappropriate', icon: 'eye-off' },
    { id: 'other', icon: 'dots-horizontal-circle' },
];

import { useTheme } from '../../contexts/ThemeContext';

const ReportScreen = ({ route, navigation }) => {
    const { targetId, targetType, targetName } = route.params || {};
    const { user } = useAuth();
    const { colors } = useTheme(); // On récupère les couleurs du thème actuel
    const insets = useSafeAreaInsets();
    const [selectedReason, setSelectedReason] = useState(null);
    const [description, setDescription] = useState('');
    const [submitting, setSubmitting] = useState(false);

    // On génère les styles dynamiquement
    const styles = getStyles(colors, insets);

    const handleSubmit = async () => {
        if (!selectedReason) {
            Alert.alert(i18n.t('common.error'), i18n.t('validation.required'));
            return;
        }

        setSubmitting(true);
        const result = await createReport(
            user.uid,
            targetId,
            targetType,
            selectedReason,
            description
        );
        setSubmitting(false);

        if (result.success) {
            Alert.alert(
                i18n.t('common.success'),
                i18n.t('report.successMessage') || 'Signalement envoyé. Notre équipe va examiner votre rapport.',
                [{ text: 'OK', onPress: () => navigation.goBack() }]
            );
        } else {
            Alert.alert(i18n.t('common.error'), result.error);
        }
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            {/* Navbar */}
            <View style={styles.navbar}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <MaterialCommunityIcons name="arrow-left" size={24} color={colors.textPrimary} />
                </TouchableOpacity>
                <Text style={styles.navTitle}>{i18n.t('report.title')}</Text>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom, 20) + 40 }]}>
                {/* Cible */}
                <View style={styles.targetCard}>
                    <MaterialCommunityIcons
                        name={targetType === 'user' ? 'account' : 'clipboard-text'}
                        size={24}
                        color={colors.error}
                    />
                    <View style={styles.targetInfo}>
                        <Text style={styles.targetLabel}>
                            {targetType === 'user' ? 'Signaler ce profil' : 'Signaler cette tâche'}
                        </Text>
                        <Text style={styles.targetName}>{targetName || 'Inconnu'}</Text>
                    </View>
                </View>

                {/* Motifs */}
                <Text style={styles.sectionLabel}>{i18n.t('report.reason')}</Text>
                {REASONS.map((reason) => (
                    <TouchableOpacity
                        key={reason.id}
                        style={[
                            styles.reasonItem,
                            selectedReason === reason.id && styles.reasonItemSelected,
                        ]}
                        onPress={() => setSelectedReason(reason.id)}
                        activeOpacity={0.7}
                    >
                        <MaterialCommunityIcons
                            name={reason.icon}
                            size={22}
                            color={selectedReason === reason.id ? colors.error : colors.textSecondary}
                        />
                        <Text style={[
                            styles.reasonText,
                            selectedReason === reason.id && styles.reasonTextSelected,
                        ]}>
                            {i18n.t(`report.reasons.${reason.id}`)}
                        </Text>
                        {selectedReason === reason.id && (
                            <MaterialCommunityIcons name="check-circle" size={20} color={colors.error} />
                        )}
                    </TouchableOpacity>
                ))}

                {/* Description */}
                <Text style={styles.sectionLabel}>{i18n.t('report.description')}</Text>
                <TextInput
                    style={styles.descriptionInput}
                    placeholder={i18n.t('report.description')}
                    placeholderTextColor={colors.textLight}
                    multiline
                    numberOfLines={5}
                    value={description}
                    onChangeText={setDescription}
                    textAlignVertical="top"
                />

                {/* Bouton envoyer */}
                <TouchableOpacity
                    style={[styles.submitBtn, !selectedReason && styles.submitBtnDisabled]}
                    onPress={handleSubmit}
                    disabled={submitting || !selectedReason}
                >
                    {submitting ? (
                        <ActivityIndicator color="#FFFFFF" />
                    ) : (
                        <>
                            <MaterialCommunityIcons name="send" size={18} color="#FFFFFF" />
                            <Text style={styles.submitBtnText}>{i18n.t('report.submit')}</Text>
                        </>
                    )}
                </TouchableOpacity>
            </ScrollView>
        </SafeAreaView>
    );
};

const getStyles = (colors, insets = { bottom: 0 }) => StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    navbar: {
        flexDirection: 'row', alignItems: 'center',
        justifyContent: 'space-between', paddingHorizontal: 16,
        paddingVertical: 12, backgroundColor: colors.white,
        borderBottomWidth: 1, borderBottomColor: colors.divider,
    },
    backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
    navTitle: { fontSize: 16, fontWeight: '700', color: colors.textPrimary },
    content: { padding: 16, paddingBottom: 40 },
    targetCard: {
        flexDirection: 'row', alignItems: 'center', gap: 14,
        backgroundColor: colors.primarySurface, borderRadius: 14,
        padding: 16, marginBottom: 24,
        borderWidth: 1, borderColor: colors.error + '20',
    },
    targetInfo: { flex: 1 },
    targetLabel: { fontSize: 13, color: colors.error, fontWeight: '600' },
    targetName: { fontSize: 15, fontWeight: '700', color: colors.textPrimary, marginTop: 2 },
    sectionLabel: {
        fontSize: 13, fontWeight: '700', color: colors.textSecondary,
        textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 10, marginTop: 8,
    },
    reasonItem: {
        flexDirection: 'row', alignItems: 'center', gap: 14,
        backgroundColor: colors.white, borderRadius: 12, padding: 16,
        marginBottom: 8, borderWidth: 1.5, borderColor: colors.divider,
    },
    reasonItemSelected: {
        borderColor: colors.error, backgroundColor: colors.primarySurface,
    },
    reasonText: { flex: 1, fontSize: 15, color: colors.textPrimary },
    reasonTextSelected: { fontWeight: '700', color: colors.error },
    descriptionInput: {
        backgroundColor: colors.white, borderRadius: 12, padding: 14,
        fontSize: 14, color: colors.textPrimary, minHeight: 100,
        borderWidth: 1, borderColor: colors.divider, marginBottom: 24,
    },
    submitBtn: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        gap: 8, backgroundColor: colors.error, paddingVertical: 16,
        borderRadius: 14, shadowColor: colors.error,
        shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.25,
        shadowRadius: 8, elevation: 6,
    },
    submitBtnDisabled: { opacity: 0.5 },
    submitBtnText: { fontSize: 16, fontWeight: '700', color: '#FFFFFF' },
});

export default ReportScreen;
