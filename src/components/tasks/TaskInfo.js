import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';

const TaskInfo = ({ task }) => {
    const { colors } = useTheme();

    const formatBudget = (amount, type) => {
        if (!amount) return 'À négocier';
        const formatted = new Intl.NumberFormat('fr-SN').format(amount);
        if (type === 'hourly') return `${formatted} F/h`;
        if (type === 'negotiable') return 'Négociable';
        return `${formatted} FCFA`;
    };

    const DetailRow = ({ icon, label, value, highlight }) => (
        <View style={[styles.detailRow, { borderBottomColor: colors.divider }]}>
            <MaterialCommunityIcons name={icon} size={18} color={highlight ? colors.primary : colors.textSecondary} />
            <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>{label}</Text>
            <Text style={[
                styles.detailValue,
                { color: colors.textPrimary },
                highlight && { color: colors.primary, fontWeight: '700' }
            ]}>
                {value}
            </Text>
        </View>
    );

    return (
        <View style={styles.container}>
            <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>Description</Text>
            <Text style={[styles.description, { color: colors.textPrimary }]}>{task.description || 'Aucune description.'}</Text>

            <Text style={[styles.sectionLabel, { color: colors.textSecondary, marginTop: 16 }]}>Détails</Text>
            <View style={[styles.detailsCard, { backgroundColor: colors.white }]}>
                <DetailRow icon="map-marker" label="Localisation" value={`${task.ville || ''} ${task.region || ''}`.trim() || 'Non spécifié'} />
                <DetailRow icon="cash" label="Budget" value={formatBudget(task.budget, task.budgetType)} highlight />
                <DetailRow icon="account-multiple" label="Candidats" value={`${task.applicantsCount || 0} candidature(s)`} />
                <DetailRow icon="eye" label="Vues" value={`${task.viewsCount || 0} vue(s)`} />
                {task.isMultiUser && (
                    <DetailRow icon="account-group" label="Prestataires max" value={task.maxProviders || 'Illimité'} />
                )}
            </View>

            <View style={[styles.commissionBanner, { backgroundColor: colors.info + '10', borderColor: colors.info + '25' }]}>
                <MaterialCommunityIcons name="information-outline" size={18} color={colors.info} />
                <Text style={[styles.commissionText, { color: colors.textSecondary }]}>
                    Une commission de 5% est prélevée sur le paiement des tâches réalisées (plafonnée à 10 000 FCFA).
                </Text>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        marginVertical: 4,
    },
    sectionLabel: {
        fontSize: 13,
        fontWeight: '700',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        marginBottom: 8,
    },
    description: {
        fontSize: 15,
        lineHeight: 24,
    },
    detailsCard: {
        borderRadius: 12,
        overflow: 'hidden',
    },
    detailRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        padding: 14,
        borderBottomWidth: 1,
    },
    detailLabel: {
        flex: 1,
        fontSize: 14,
    },
    detailValue: {
        fontSize: 14,
        fontWeight: '600',
    },
    commissionBanner: {
        flexDirection: 'row',
        gap: 10,
        padding: 14,
        borderRadius: 12,
        marginTop: 12,
        alignItems: 'flex-start',
        borderWidth: 1,
    },
    commissionText: {
        flex: 1,
        fontSize: 12,
        lineHeight: 18,
    },
});

export default TaskInfo;
