import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Image, ScrollView, TouchableOpacity, Linking, Platform } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Audio from 'expo-audio';
import { useTheme } from '../../contexts/ThemeContext';

const TaskAudioPlayer = ({ uri, colors }) => {
    const player = Audio.useAudioPlayer(uri);
    const [localIsPlaying, setLocalIsPlaying] = useState(false);

    useEffect(() => {
        setLocalIsPlaying(player?.playing || false);
    }, [player?.playing]);

    useEffect(() => {
        if (player?.duration > 0 && player?.currentTime >= player?.duration - 0.1) {
            if (localIsPlaying) setLocalIsPlaying(false);
        }
    }, [player?.currentTime, player?.duration]);

    const handleToggleAudio = () => {
        if (!player) return;
        if (localIsPlaying) {
            setLocalIsPlaying(false);
            player.pause();
        } else {
            setLocalIsPlaying(true);
            player.play();
        }
    };

    const formatDuration = (secs) => {
        if (!secs || isNaN(secs)) return '0:00';
        const m = Math.floor(secs / 60);
        const s = Math.floor(secs % 60);
        return `${m}:${s.toString().padStart(2, '0')}`;
    };

    return (
        <View
            style={{
                flexDirection: 'row', alignItems: 'center', gap: 12,
                backgroundColor: colors.card, padding: 14, borderRadius: 12,
                borderWidth: 1, borderColor: colors.divider, marginBottom: 8,
            }}
        >
            <TouchableOpacity
                onPress={handleToggleAudio}
                style={{
                    width: 44, height: 44, borderRadius: 22,
                    backgroundColor: localIsPlaying ? colors.primary + '15' : colors.primary,
                    alignItems: 'center', justifyContent: 'center',
                }}
            >
                <MaterialCommunityIcons 
                    name={localIsPlaying ? "pause" : "play"} 
                    size={24} 
                    color={localIsPlaying ? colors.primary : '#FFFFFF'} 
                />
            </TouchableOpacity>
            
            <View style={{ flex: 1, gap: 4 }}>
                <View style={{ height: 4, backgroundColor: colors.divider, borderRadius: 2, overflow: 'hidden' }}>
                    <View style={{ 
                        height: '100%', 
                        backgroundColor: colors.primary, 
                        width: player?.duration > 0 ? `${(player.currentTime / player.duration) * 100}%` : '0%' 
                    }} />
                </View>
                
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={{ fontSize: 12, color: colors.textSecondary, fontWeight: '500' }}>
                        {formatDuration(player?.currentTime)}
                    </Text>
                    <Text style={{ fontSize: 12, color: colors.textLight, fontWeight: '500' }}>
                        {formatDuration(player?.duration)}
                    </Text>
                </View>
            </View>
        </View>
    );
};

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

            {/* Photos */}
            {task.photos && task.photos.length > 0 && (
                <>
                    <Text style={[styles.sectionLabel, { color: colors.textSecondary, marginTop: 16 }]}>📸 Photos</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
                        {task.photos.map((uri, idx) => (
                            <TouchableOpacity
                                key={idx}
                                onPress={() => Linking.openURL(uri)}
                                style={{ marginRight: 10 }}
                            >
                                <Image
                                    source={{ uri }}
                                    style={{ width: 120, height: 120, borderRadius: 12, backgroundColor: colors.divider }}
                                    resizeMode="cover"
                                />
                            </TouchableOpacity>
                        ))}
                    </ScrollView>
                </>
            )}

            {task.voiceNoteURL && (
                <>
                    <Text style={[styles.sectionLabel, { color: colors.textSecondary, marginTop: 16 }]}>🎙️ Note vocale</Text>
                    <TaskAudioPlayer uri={task.voiceNoteURL} colors={colors} />
                </>
            )}

            <Text style={[styles.sectionLabel, { color: colors.textSecondary, marginTop: 16 }]}>Détails</Text>
            <View style={[styles.detailsCard, { backgroundColor: colors.card }]}>
                <DetailRow icon="map-marker" label="Localisation" value={`${task.ville || ''} ${task.region || ''}`.trim() || 'Non spécifié'} />
                <DetailRow icon="cash" label="Budget" value={formatBudget(task.budget, task.budgetType)} highlight />
                <DetailRow icon="account-multiple" label="Candidats" value={`${task.applicantsCount || 0} candidature(s)`} />
                <DetailRow icon="eye" label="Vues" value={`${task.viewsCount || 0} vue(s)`} />
                {task.isMultiUser && (
                    <DetailRow icon="account-group" label="Prestataires max" value={task.maxProviders || 'Illimité'} />
                )}
            </View>

            <View style={[styles.infoBanner, { backgroundColor: colors.info + '10', borderColor: colors.info + '25' }]}>
                <MaterialCommunityIcons name="information-outline" size={18} color={colors.info} />
                <Text style={[styles.infoText, { color: colors.textSecondary }]}>
                    Frais de plateforme : 1% est déduit des gains du prestataire lors du transfert final. Les retraits vers portefeuille mobile sont soumis à 5% de frais techniques.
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
    infoBanner: {
        flexDirection: 'row',
        gap: 10,
        padding: 14,
        borderRadius: 12,
        marginTop: 12,
        alignItems: 'flex-start',
        borderWidth: 1,
    },
    infoText: {
        flex: 1,
        fontSize: 12,
        lineHeight: 18,
    },
});

export default TaskInfo;
