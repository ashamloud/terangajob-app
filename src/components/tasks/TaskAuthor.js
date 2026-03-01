import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Avatar from '../ui/Avatar';
import { useTheme } from '../../contexts/ThemeContext';

const TaskAuthor = ({ client, onNavigateToProfile }) => {
    const { colors } = useTheme();

    if (!client) return null;

    return (
        <View style={styles.container}>
            <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>Publié par</Text>
            <TouchableOpacity
                style={[styles.clientCard, { backgroundColor: colors.white }]}
                onPress={() => onNavigateToProfile(client.uid)}
            >
                <Avatar
                    photoURL={client.photoURL}
                    firstName={client.prenom}
                    lastName={client.nom}
                    size={48}
                    isOnline={client.isOnline}
                    showStatus
                />
                <View style={styles.clientInfo}>
                    <Text style={[styles.clientName, { color: colors.textPrimary }]}>
                        {client.prenom} {client.nom}
                    </Text>
                    <Text style={[styles.clientRegion, { color: colors.textSecondary }]}>
                        {client.ville || client.region}
                    </Text>
                </View>
                {client.isVerified && (
                    <MaterialCommunityIcons name="check-decagram" size={20} color={colors.verified} />
                )}
            </TouchableOpacity>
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
    clientCard: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        borderRadius: 12,
        padding: 14,
    },
    clientInfo: {
        flex: 1,
    },
    clientName: {
        fontSize: 15,
        fontWeight: '700',
    },
    clientRegion: {
        fontSize: 13,
        marginTop: 2,
    },
});

export default TaskAuthor;
