import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import i18n from '../../i18n';
import { useTheme } from '../../contexts/ThemeContext';

const TaskFooter = ({
    isOwner,
    isAssigned,
    task,
    onContact,
    onApply,
    onMarkAsDone,
    onStatusChange,
    insets,
    userData
}) => {
    const { colors } = useTheme();

    const bottomPadding = Math.max(insets.bottom, 32) + 32;

    // Visiteur: postuler
    if (!isOwner && !isAssigned && task.status === 'open') {
        return (
            <View style={[styles.actions, { borderTopColor: colors.divider, backgroundColor: colors.card, paddingBottom: bottomPadding }]}>
                <TouchableOpacity
                    style={[styles.contactBtn, { borderColor: colors.primary, backgroundColor: colors.primarySurface }]}
                    onPress={onContact}
                >
                    <MaterialCommunityIcons name="message-text" size={20} color={colors.primary} />
                    <Text style={[styles.contactBtnText, { color: colors.primary }]}>Contacter</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    style={[styles.applyBtn, { backgroundColor: colors.primary }]}
                    onPress={onApply}
                >
                    <Text style={styles.applyBtnText}>{i18n.t('tasks.apply')}</Text>
                </TouchableOpacity>
            </View>
        );
    }

    // Prestataire assigné: marquer comme "fait"
    if (isAssigned && !isOwner && (task.status === 'in_progress' || task.status === 'assigned')) {
        return (
            <View style={[styles.actions, { borderTopColor: colors.divider, backgroundColor: colors.card, paddingBottom: bottomPadding }]}>
                <TouchableOpacity
                    style={[styles.contactBtn, { borderColor: colors.primary, backgroundColor: colors.primarySurface }]}
                    onPress={onContact}
                >
                    <MaterialCommunityIcons name="message-text" size={20} color={colors.primary} />
                    <Text style={[styles.contactBtnText, { color: colors.primary }]}>Contacter</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    style={[styles.applyBtn, { backgroundColor: '#8B5CF6' }]}
                    onPress={onMarkAsDone}
                >
                    <MaterialCommunityIcons name="check-circle" size={20} color="#FFFFFF" />
                    <Text style={styles.applyBtnText}>Marquer comme fait</Text>
                </TouchableOpacity>
            </View>
        );
    }

    // Owner: Terminer ou annuler
    if (isOwner && task.status !== 'completed' && task.status !== 'cancelled') {
        return (
            <View style={[styles.actions, { borderTopColor: colors.divider, backgroundColor: colors.card, paddingBottom: bottomPadding }]}>
                {(task.status !== 'done' || (userData?.role === 'admin' || userData?.isAdmin)) && (
                    <TouchableOpacity
                        style={[styles.cancelBtn, { borderColor: colors.error + '40' }]}
                        onPress={() => onStatusChange('cancelled')}
                    >
                        <MaterialCommunityIcons name="close-circle" size={18} color={colors.error} />
                        <Text style={[styles.cancelBtnText, { color: colors.error }]}>Annuler</Text>
                    </TouchableOpacity>
                )}
                {(task.status === 'in_progress' || task.status === 'assigned' || task.status === 'done') && (
                    <TouchableOpacity
                        style={[styles.applyBtn, { flex: 1.5, backgroundColor: colors.primary }]}
                        onPress={() => onStatusChange('completed')}
                    >
                        <MaterialCommunityIcons name="check-circle" size={20} color="#FFFFFF" />
                        <Text style={styles.applyBtnText}>
                            {task.status === 'done' ? 'Valider & Payer' : 'Terminer & Payer'}
                        </Text>
                    </TouchableOpacity>
                )}
            </View>
        );
    }

    return null;
};

const styles = StyleSheet.create({
    actions: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        flexDirection: 'row',
        gap: 12,
        padding: 16,
        borderTopWidth: 1,
        elevation: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -3 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
    },
    contactBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingVertical: 14,
        borderRadius: 12,
        borderWidth: 2,
    },
    contactBtnText: {
        fontSize: 14,
        fontWeight: '700'
    },
    applyBtn: {
        flex: 2,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingVertical: 14,
        borderRadius: 12,
    },
    applyBtnText: {
        fontSize: 14,
        fontWeight: '700',
        color: '#FFFFFF'
    },
    cancelBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingVertical: 14,
        borderRadius: 12,
        borderWidth: 1.5,
        backgroundColor: '#FEE2E2',
    },
    cancelBtnText: {
        fontSize: 13,
        fontWeight: '600'
    },
});

export default TaskFooter;
