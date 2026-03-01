import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Badge from '../ui/Badge';
import { useTheme } from '../../contexts/ThemeContext';

const TaskHeader = ({ task, category }) => {
    const { colors } = useTheme();

    const statusConfig = {
        open: { label: 'Disponible', variant: 'success' },
        assigned: { label: 'Assignée', variant: 'warning' },
        in_progress: { label: 'En cours', variant: 'warning' },
        done: { label: 'Fait par le prestataire', variant: 'info' },
        completed: { label: 'Terminée', variant: 'info' },
        cancelled: { label: 'Annulée', variant: 'error' },
    };

    const currentStatus = statusConfig[task.status] || statusConfig.open;

    return (
        <View style={styles.headerContainer}>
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
                        <MaterialCommunityIcons name="lightning-bolt" size={13} color="#DC2626" />
                        <Text style={styles.urgentText}>Urgent</Text>
                    </View>
                )}
                {task.isMultiUser && (
                    <View style={styles.multiTag}>
                        <MaterialCommunityIcons name="account-group" size={13} color="#8B5CF6" />
                        <Text style={styles.multiTagText}>
                            Collectif ({task.assignedProviders?.length || 0}/{task.maxProviders || '∞'})
                        </Text>
                    </View>
                )}
                <Badge
                    label={currentStatus.label}
                    variant={currentStatus.variant}
                    size="sm"
                />
            </View>
            <Text style={[styles.taskTitle, { color: colors.textPrimary }]}>{task.title}</Text>
        </View>
    );
};

const styles = StyleSheet.create({
    headerContainer: {
        marginBottom: 8,
    },
    tagsRow: {
        flexDirection: 'row',
        gap: 8,
        marginBottom: 12,
        flexWrap: 'wrap',
    },
    categoryTag: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 20,
    },
    categoryTagText: {
        fontSize: 12,
        fontWeight: '600',
    },
    urgentTag: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
        backgroundColor: '#FEE2E2',
        paddingHorizontal: 8,
        paddingVertical: 5,
        borderRadius: 20,
    },
    urgentText: {
        fontSize: 11,
        fontWeight: '700',
        color: '#DC2626',
    },
    multiTag: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
        backgroundColor: '#8B5CF615',
        paddingHorizontal: 8,
        paddingVertical: 5,
        borderRadius: 20,
    },
    multiTagText: {
        fontSize: 11,
        fontWeight: '700',
        color: '#8B5CF6',
    },
    taskTitle: {
        fontSize: 20,
        fontWeight: '800',
        lineHeight: 28,
        marginBottom: 4,
    },
});

export default TaskHeader;
