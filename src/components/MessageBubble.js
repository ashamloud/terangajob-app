// ===========================================
// MessageBubble.js — TerangaJob
// Bulle de message dans le chat
// ===========================================

import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, Animated, Alert, Platform } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../contexts/ThemeContext';
import * as Audio from 'expo-audio';
import { deleteMessage } from '../services/messageService';

const MessageBubble = ({ message, isMe, conversationId, currentlyPlayingId, setCurrentlyPlayingId }) => {
    const { colors } = useTheme();
    const styles = getStyles(colors);

    const formatTime = (timestamp) => {
        if (!timestamp) return '';
        const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
        return date.toLocaleTimeString('fr-SN', { hour: '2-digit', minute: '2-digit' });
    };

    const handleDelete = () => {
        if (!isMe) return;
        Alert.alert(
            'Supprimer le message',
            'Voulez-vous supprimer ce message ?',
            [
                { text: 'Annuler', style: 'cancel' },
                {
                    text: 'Supprimer',
                    style: 'destructive',
                    onPress: async () => {
                        await deleteMessage(conversationId, message.id);
                    }
                }
            ]
        );
    };

    if (message.type === 'image') {
        return (
            <TouchableOpacity
                onLongPress={handleDelete}
                activeOpacity={0.9}
                style={[styles.bubbleWrapper, isMe ? styles.myWrapper : styles.theirWrapper]}
            >
                <Image
                    source={{ uri: message.content }}
                    style={[styles.imageMessage, isMe ? styles.myImage : styles.theirImage]}
                    resizeMode="cover"
                />
                <View style={[styles.timeMeta, isMe ? styles.myMeta : styles.theirMeta]}>
                    <Text style={styles.timeText}>{formatTime(message.createdAt)}</Text>
                    {isMe && (
                        <MaterialCommunityIcons
                            name={message.read ? 'check-all' : 'check'}
                            size={13}
                            color={message.read ? colors.info : colors.textLight}
                        />
                    )}
                </View>
            </TouchableOpacity>
        );
    }

    if (message.type === 'offer') {
        return (
            <View style={[styles.bubbleWrapper, isMe ? styles.myWrapper : styles.theirWrapper]}>
                <View style={[styles.offerBubble, isMe ? styles.myOffer : styles.theirOffer]}>
                    <MaterialCommunityIcons name="handshake" size={20} color={colors.primary} />
                    <Text style={styles.offerTitle}>Offre de service</Text>
                    <Text style={styles.offerAmount}>{message.content} FCFA</Text>
                    <Text style={styles.timeText}>{formatTime(message.createdAt)}</Text>
                </View>
            </View>
        );
    }

    if (message.type === 'audio') {
        return (
            <AudioBubble
                message={message}
                isMe={isMe}
                colors={colors}
                styles={styles}
                formatTime={formatTime}
                onLongPress={handleDelete}
                currentlyPlayingId={currentlyPlayingId}
                setCurrentlyPlayingId={setCurrentlyPlayingId}
            />
        );
    }

    return (
        <TouchableOpacity
            onLongPress={handleDelete}
            activeOpacity={0.8}
            style={[styles.bubbleWrapper, isMe ? styles.myWrapper : styles.theirWrapper]}
        >
            <View style={[styles.bubble, isMe ? styles.myBubble : styles.theirBubble]}>
                <Text style={[styles.messageText, isMe ? styles.myText : styles.theirText]}>
                    {message.content}
                </Text>
                <View style={styles.meta}>
                    <Text style={[styles.timeText, isMe ? styles.myTimeText : styles.theirTimeText]}>
                        {formatTime(message.createdAt)}
                    </Text>
                    {isMe && (
                        <MaterialCommunityIcons
                            name={message.read ? 'check-all' : 'check'}
                            size={13}
                            color={message.read ? '#FFFFFF' : colors.textLight}
                        />
                    )}
                </View>
            </View>
        </TouchableOpacity>
    );
};

// ===========================================
// COMPOSANT AUDIO BUBBLE — PLAY/PAUSE + PROGRESS + WAVE
// ===========================================
const AudioBubble = ({ message, isMe, colors, styles, formatTime, onLongPress, currentlyPlayingId, setCurrentlyPlayingId }) => {
    const player = Audio.useAudioPlayer(message.content);
    const [localIsPlaying, setLocalIsPlaying] = useState(false);

    // Sync state locally for immediate UX feedback
    useEffect(() => {
        setLocalIsPlaying(player?.playing || false);
    }, [player?.playing]);

    // Force pause if another audio starts playing
    useEffect(() => {
        if (currentlyPlayingId && currentlyPlayingId !== message.id && localIsPlaying) {
            setLocalIsPlaying(false);
            player?.pause();
        }
    }, [currentlyPlayingId]);

    // Stop playback aggressively if it reaches the end of duration
    useEffect(() => {
        if (player?.duration > 0 && player?.currentTime >= player?.duration - 0.1) {
            if (localIsPlaying) {
                setLocalIsPlaying(false);
                if (currentlyPlayingId === message.id) {
                    setCurrentlyPlayingId?.(null);
                }
            }
        }
    }, [player?.currentTime, player?.duration]);

    const isPlaying = localIsPlaying;
    const isPaused = !isPlaying && player?.currentTime > 0 && player?.currentTime < player?.duration;

    // We keep these for wave/progress
    const waveAnims = useRef(Array.from({ length: 8 }, () => new Animated.Value(0.4))).current;
    const pulseAnim = useRef(new Animated.Value(1)).current;
    const progressAnim = useRef(new Animated.Value(0)).current;
    const animRefs = useRef([]);


    // Update progress bar smoothly
    useEffect(() => {
        if (player?.duration > 0) {
            const progress = (player.currentTime || 0) / player.duration;
            Animated.timing(progressAnim, {
                toValue: progress,
                duration: 250, // Lisse l'avancée entre deux mises à jour de currentTime
                useNativeDriver: false
            }).start();
        } else if (player?.currentTime === 0 && !isPlaying) {
            Animated.timing(progressAnim, {
                toValue: 0,
                duration: 200,
                useNativeDriver: false
            }).start();
        }
    }, [player?.currentTime, player?.duration, isPlaying]);

    // Staggered wave animation — each bar animated with a phase offset
    useEffect(() => {
        if (isPlaying) {
            animRefs.current = waveAnims.map((anim, i) => {
                const delay = i * 80; // faster stagger
                return Animated.loop(
                    Animated.sequence([
                        Animated.delay(delay),
                        Animated.timing(anim, { toValue: 1.2, duration: 350, useNativeDriver: Platform.OS !== 'web' }),
                        Animated.timing(anim, { toValue: 0.3, duration: 350, useNativeDriver: Platform.OS !== 'web' }),
                    ])
                );
            });
            animRefs.current.forEach(a => a.start());

            const pulseLoop = Animated.loop(
                Animated.sequence([
                    Animated.timing(pulseAnim, { toValue: 1.15, duration: 500, useNativeDriver: Platform.OS !== 'web' }),
                    Animated.timing(pulseAnim, { toValue: 1, duration: 500, useNativeDriver: Platform.OS !== 'web' }),
                ])
            );
            pulseLoop.start();
            animRefs.current.push(pulseLoop);
        } else {
            animRefs.current.forEach(a => {
                if (a && typeof a.stop === 'function') a.stop();
            });
            animRefs.current = [];

            waveAnims.forEach(a => {
                Animated.spring(a, { toValue: isPaused ? 0.7 : 0.4, useNativeDriver: Platform.OS !== 'web' }).start();
            });
            Animated.spring(pulseAnim, { toValue: 1, useNativeDriver: Platform.OS !== 'web' }).start();
        }

        return () => {
            animRefs.current.forEach(a => {
                if (a && typeof a.stop === 'function') a.stop();
            });
        };
    }, [isPlaying, isPaused, waveAnims, pulseAnim]);

    const handleToggle = () => {
        if (isPlaying) {
            setLocalIsPlaying(false);
            if (currentlyPlayingId === message.id) {
                setCurrentlyPlayingId?.(null);
            }
            player?.pause();
        } else {
            setCurrentlyPlayingId?.(message.id);
            setLocalIsPlaying(true);
            player?.play();
        }
    };

    const formatDuration = (secs) => {
        if (!secs || isNaN(secs)) return '0:00';
        const m = Math.floor(secs / 60);
        const s = Math.floor(secs % 60);
        return `${m}:${s.toString().padStart(2, '0')}`;
    };

    const barColor = isMe ? 'rgba(255,255,255,0.3)' : colors.primary + '30';
    const barActiveColor = isMe ? '#FFFFFF' : colors.primary;
    const barHeights = [14, 22, 16, 26, 12, 20, 18, 14];

    return (
        <View style={[styles.bubbleWrapper, isMe ? styles.myWrapper : styles.theirWrapper]}>
            <TouchableOpacity
                style={[styles.audioBubble, isMe ? styles.myAudio : styles.theirAudio]}
                activeOpacity={0.8}
                onPress={handleToggle}
                onLongPress={onLongPress}
            >
                <View style={{ justifyContent: 'center', alignItems: 'center' }}>
                    <View style={[
                        styles.audioPlayBtn,
                        {
                            backgroundColor: isPlaying
                                ? (isMe ? 'rgba(255,255,255,0.4)' : colors.primary + '30')
                                : (isMe ? 'rgba(255,255,255,0.2)' : colors.primary + '15'),
                            borderRadius: isPlaying ? 12 : 21, // Shape changes from Circle to Square
                        }
                    ]}>
                        <MaterialCommunityIcons
                            name={isPlaying ? 'pause' : 'play'}
                            size={26}
                            color={isMe ? '#FFFFFF' : colors.primary}
                            style={{ marginLeft: isPlaying ? 0 : 3 }} // Center play icon optically
                        />
                    </View>
                </View>

                <View style={{ flex: 1 }}>
                    {/* Wave bars */}
                    <View style={styles.audioWaves}>
                        {barHeights.map((height, i) => {
                            return (
                                <Animated.View
                                    key={i}
                                    style={{
                                        width: 3,
                                        height: height,
                                        borderRadius: 1.5,
                                        backgroundColor: isPlaying ? barActiveColor : barColor,
                                        transform: [{ scaleY: waveAnims[i] }],
                                    }}
                                />
                            );
                        })}
                    </View>

                    {/* Progress bar */}
                    {(isPlaying || isPaused) && player?.duration > 0 && (
                        <View style={{
                            height: 2, borderRadius: 1, marginTop: 6,
                            backgroundColor: isMe ? 'rgba(255,255,255,0.15)' : colors.primary + '15',
                            overflow: 'hidden',
                        }}>
                            <Animated.View style={{
                                height: 2, borderRadius: 1,
                                backgroundColor: isMe ? 'rgba(255,255,255,0.7)' : colors.primary,
                                width: progressAnim.interpolate({
                                    inputRange: [0, 1],
                                    outputRange: ['0%', '100%'],
                                }),
                            }} />
                        </View>
                    )}

                    {/* Duration + label */}
                    <View style={styles.audioMeta}>
                        <Text style={[styles.audioText, isMe ? styles.myText : styles.theirText]}>
                            {isPlaying
                                ? `Lecture... ${formatDuration(player?.currentTime)}`
                                : (isPaused ? 'En pause' : '🎙️ Message vocal')
                            }
                        </Text>
                        {player?.duration > 0 && (
                            <Text style={{
                                fontSize: 10,
                                fontWeight: '600',
                                color: isMe ? 'rgba(255,255,255,0.7)' : colors.textSecondary,
                            }}>
                                {formatDuration(player.duration)}
                            </Text>
                        )}
                    </View>
                </View>

                <View style={{ alignItems: 'flex-end', justifyContent: 'flex-end' }}>
                    <View style={styles.meta}>
                        <Text style={[styles.timeText, isMe ? styles.myTimeText : styles.theirTimeText]}>
                            {formatTime(message.createdAt)}
                        </Text>
                        {isMe && (
                            <MaterialCommunityIcons
                                name={message.read ? 'check-all' : 'check'}
                                size={13}
                                color={message.read ? '#FFFFFF' : colors.textLight}
                            />
                        )}
                    </View>
                </View>
            </TouchableOpacity>
        </View>
    );
};

const getStyles = (colors) => StyleSheet.create({
    bubbleWrapper: {
        marginVertical: 3,
        maxWidth: '78%',
    },
    myWrapper: {
        alignSelf: 'flex-end',
    },
    theirWrapper: {
        alignSelf: 'flex-start',
    },
    bubble: {
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 20,
    },
    myBubble: {
        backgroundColor: colors.primary,
        borderBottomRightRadius: 4,
    },
    theirBubble: {
        backgroundColor: colors.white,
        borderBottomLeftRadius: 4,
        borderWidth: 1,
        borderColor: colors.divider,
        shadowColor: colors.black,
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 1,
    },
    messageText: {
        fontSize: 15,
        lineHeight: 22,
    },
    myText: {
        color: '#FFFFFF',
    },
    theirText: {
        color: colors.textPrimary,
    },
    meta: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        justifyContent: 'flex-end',
        marginTop: 4,
    },
    timeText: {
        fontSize: 10,
        fontWeight: '500',
    },
    myTimeText: {
        color: 'rgba(255, 255, 255, 0.7)',
    },
    theirTimeText: {
        color: colors.textLight,
    },
    // Image
    imageMessage: {
        width: 220,
        height: 220,
        borderRadius: 16,
    },
    myImage: {
        borderBottomRightRadius: 4,
    },
    theirImage: {
        borderBottomLeftRadius: 4,
    },
    timeMeta: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        marginTop: 4,
    },
    myMeta: {
        justifyContent: 'flex-end',
    },
    theirMeta: {
        justifyContent: 'flex-start',
    },
    // Offer
    offerBubble: {
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 14,
        alignItems: 'center',
    },
    myOffer: {
        backgroundColor: colors.primarySurface,
    },
    theirOffer: {
        backgroundColor: colors.primarySurface,
    },
    offerTitle: {
        fontSize: 12,
        fontWeight: '600',
        color: colors.primary,
        marginTop: 4,
    },
    offerAmount: {
        fontSize: 20,
        fontWeight: '800',
        color: colors.primary,
        marginVertical: 4,
    },
    // Audio
    audioBubble: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingHorizontal: 12,
        paddingVertical: 10,
        borderRadius: 18,
        minWidth: 200,
    },
    myAudio: {
        backgroundColor: colors.primary,
        borderBottomRightRadius: 4,
    },
    theirAudio: {
        backgroundColor: colors.white,
        borderBottomLeftRadius: 4,
        borderWidth: 1,
        borderColor: colors.divider,
    },
    audioPlayBtn: {
        width: 42,
        height: 42,
        borderRadius: 21,
        alignItems: 'center',
        justifyContent: 'center',
    },
    audioWaves: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
        height: 28,
    },
    audioMeta: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 4,
    },
    audioText: {
        fontSize: 11,
        fontWeight: '500',
    },
});

export default MessageBubble;
