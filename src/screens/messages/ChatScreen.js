// ===========================================
// ChatScreen.js — TerangaJob
// Écran de chat en temps réel
// ===========================================

import React, { useState, useRef, useEffect } from 'react';
import {
    View, Text, StyleSheet, FlatList, TextInput, Alert,
    TouchableOpacity, KeyboardAvoidingView, Platform, ActivityIndicator, Animated,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../../../firebaseConfig'; // 3 levels: screens/messages/ -> root
import { useChat } from '../../hooks/useMessages';
import { useAuth } from '../../contexts/AuthContext';
import MessageBubble from '../../components/MessageBubble';
import { uploadImage } from '../../services/storageService';
import {
    requestAudioPermissions, startRecording, stopRecording, cancelRecording, uploadAudioMessage
} from '../../services/audioService';

import { useTheme } from '../../contexts/ThemeContext';

const ChatScreen = ({ route, navigation }) => {
    const { conversationId, otherUserName = 'Utilisateur' } = route.params || {};
    const { user } = useAuth();
    const { messages, loading, sending, sendMessage } = useChat(conversationId);
    const { colors } = useTheme();
    const insets = useSafeAreaInsets();
    const [inputText, setInputText] = useState('');
    const [isRecording, setIsRecording] = useState(false);
    const [recordingDuration, setRecordingDuration] = useState(0);
    const [uploadingAudio, setUploadingAudio] = useState(false);
    const [uploadingImage, setUploadingImage] = useState(false);
    const [otherUserOnline, setOtherUserOnline] = useState(false);
    const [otherUserLastSeen, setOtherUserLastSeen] = useState(null);
    const flatListRef = useRef(null);
    const recordingTimerRef = useRef(null);
    const pulseAnim = useRef(new Animated.Value(1)).current;

    // Global audio state to prevent multiple playbacks
    const [currentlyPlayingId, setCurrentlyPlayingId] = useState(null);

    const styles = getStyles(colors, insets);

    // Listen to other user's online status
    useEffect(() => {
        const otherUserId = route.params?.otherUserId;
        if (!otherUserId) return;

        const unsubscribe = onSnapshot(
            doc(db, 'users', otherUserId),
            (docSnap) => {
                if (docSnap.exists()) {
                    const data = docSnap.data();
                    setOtherUserOnline(data.isOnline || false);
                    setOtherUserLastSeen(data.lastSeen || null);
                }
            },
            (error) => console.log('Erreur écoute statut:', error)
        );

        return () => unsubscribe();
    }, [route.params?.otherUserId]);

    const formatLastSeen = (timestamp) => {
        if (!timestamp) return 'Hors ligne';
        const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
        const now = new Date();
        const diffMin = Math.floor((now - date) / 1000 / 60);
        if (diffMin < 1) return 'Vu à l\'instant';
        if (diffMin < 60) return `Vu il y a ${diffMin} min`;
        if (diffMin < 1440) return `Vu il y a ${Math.floor(diffMin / 60)}h`;
        return `Vu le ${date.toLocaleDateString('fr-SN', { day: 'numeric', month: 'short' })}`;
    };

    useEffect(() => {
        if (messages.length > 0) {
            setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
        }
    }, [messages.length]);

    // Animation pulsation pendant l'enregistrement
    useEffect(() => {
        if (isRecording) {
            const pulse = Animated.loop(
                Animated.sequence([
                    Animated.timing(pulseAnim, { toValue: 1.4, duration: 600, useNativeDriver: Platform.OS !== 'web' }),
                    Animated.timing(pulseAnim, { toValue: 1, duration: 600, useNativeDriver: Platform.OS !== 'web' }),
                ])
            );
            pulse.start();

            // Timer durée
            setRecordingDuration(0);
            recordingTimerRef.current = setInterval(() => {
                setRecordingDuration((prev) => prev + 1);
            }, 1000);

            return () => {
                pulse.stop();
                clearInterval(recordingTimerRef.current);
            };
        } else {
            pulseAnim.setValue(1);
            clearInterval(recordingTimerRef.current);
        }
    }, [isRecording]);

    const formatDuration = (secs) => {
        const m = Math.floor(secs / 60);
        const s = secs % 60;
        return `${m}:${s.toString().padStart(2, '0')}`;
    };

    const handleSend = async () => {
        const text = inputText.trim();
        if (!text) return;
        setInputText('');
        await sendMessage(text, 'text');
    };

    const handlePickImage = () => {
        Alert.alert(
            'Envoyer une image',
            'Choisissez une source',
            [
                { text: 'Annuler', style: 'cancel' },
                {
                    text: '📷 Prendre une photo',
                    onPress: () => launchImageSource('camera'),
                },
                {
                    text: '🖼 Galerie',
                    onPress: () => launchImageSource('gallery'),
                },
            ]
        );
    };

    const launchImageSource = async (source) => {
        let result;
        if (source === 'camera') {
            const { status } = await ImagePicker.requestCameraPermissionsAsync();
            if (status !== 'granted') {
                Alert.alert('Permission requise', 'TerangaJob a besoin de votre caméra.');
                return;
            }
            result = await ImagePicker.launchCameraAsync({
                mediaTypes: ['images'],
                allowsEditing: true,
                quality: 0.7,
            });
        } else {
            result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ['images'],
                allowsEditing: true,
                quality: 0.7,
            });
        }

        if (!result.canceled && result.assets?.[0]?.uri) {
            setUploadingImage(true);
            try {
                const path = `chats/${conversationId}/img_${Date.now()}.jpg`;
                const uploadResult = await uploadImage(result.assets[0].uri, path);
                if (uploadResult.success) {
                    await sendMessage(uploadResult.url, 'image');
                } else {
                    Alert.alert('Erreur', "Impossible d'envoyer l'image.");
                }
            } catch (e) {
                Alert.alert('Erreur', e.message);
            }
            setUploadingImage(false);
        }
    };

    const handleStartRecording = async () => {
        const hasPermission = await requestAudioPermissions();
        if (!hasPermission) {
            Alert.alert('Permission requise', 'TerangaJob a besoin de votre micro pour les messages vocaux.');
            return;
        }
        const result = await startRecording();
        if (result.success) setIsRecording(true);
    };

    const handleStopRecording = async () => {
        if (!isRecording) return;
        setIsRecording(false);

        // Si moins d'une seconde, on annule
        if (recordingDuration < 1) {
            await cancelRecording();
            return;
        }

        setUploadingAudio(true);
        const uri = await stopRecording();
        if (uri) {
            const path = `chats/${conversationId}/audio_${Date.now()}.m4a`;
            const result = await uploadAudioMessage(uri, path);
            if (result.success) {
                await sendMessage(result.downloadURL, 'audio');
            } else {
                Alert.alert('Erreur', 'Impossible d\'envoyer le vocal.');
            }
        }
        setUploadingAudio(false);
    };

    const handleCancelRecording = async () => {
        setIsRecording(false);
        await cancelRecording();
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <MaterialCommunityIcons name="arrow-left" size={24} color={colors.textPrimary} />
                </TouchableOpacity>
                <TouchableOpacity
                    style={styles.headerInfo}
                    onPress={() => {
                        if (route.params?.otherUserId) {
                            navigation.navigate('PublicProfile', { userId: route.params.otherUserId });
                        }
                    }}
                >
                    <Text style={styles.headerName}>{otherUserName}</Text>
                    <Text style={[styles.headerStatus, !otherUserOnline && { color: colors.textLight }]}>
                        {otherUserOnline ? 'En ligne' : formatLastSeen(otherUserLastSeen)}
                    </Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.callBtn}>
                    <MaterialCommunityIcons name="phone" size={22} color={colors.primary} />
                </TouchableOpacity>
            </View>

            <KeyboardAvoidingView
                style={{ flex: 1 }}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
            >
                {loading ? (
                    <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 60 }} />
                ) : (
                    <FlatList
                        ref={flatListRef}
                        data={messages}
                        keyExtractor={(item) => item.id}
                        renderItem={({ item }) => (
                            <MessageBubble
                                message={item}
                                isMe={item.senderId === user?.uid}
                                conversationId={conversationId}
                                currentlyPlayingId={currentlyPlayingId}
                                setCurrentlyPlayingId={setCurrentlyPlayingId}
                            />
                        )}
                        ListEmptyComponent={
                            <View style={styles.emptyChat}>
                                <MaterialCommunityIcons name="chat-outline" size={48} color={colors.textLight} />
                                <Text style={styles.emptyChatText}>Démarrez la conversation !</Text>
                            </View>
                        }
                        contentContainerStyle={styles.messagesList}
                        showsVerticalScrollIndicator={false}
                        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: false })}
                    />
                )}

                {/* Barre de saisie */}
                <View style={styles.inputBar}>
                    {isRecording ? (
                        <View style={styles.recordingContainer}>
                            {/* Bouton annuler */}
                            <TouchableOpacity onPress={handleCancelRecording} style={styles.cancelRecordingBtn}>
                                <MaterialCommunityIcons name="delete" size={22} color={colors.error} />
                            </TouchableOpacity>

                            {/* Indicateur animé */}
                            <Animated.View style={[styles.recordingPulse, { transform: [{ scale: pulseAnim }] }]}>
                                <View style={styles.recordingDot} />
                            </Animated.View>
                            <Text style={styles.recordingText}>
                                Enregistrement... {formatDuration(recordingDuration)}
                            </Text>

                            {/* Bouton envoyer */}
                            <TouchableOpacity onPress={handleStopRecording} style={styles.sendRecordingBtn}>
                                <MaterialCommunityIcons name="send" size={20} color="#FFFFFF" />
                            </TouchableOpacity>
                        </View>
                    ) : uploadingAudio ? (
                        <View style={styles.recordingContainer}>
                            <ActivityIndicator size="small" color={colors.primary} />
                            <Text style={[styles.recordingText, { color: colors.primary }]}>Envoi du vocal...</Text>
                        </View>
                    ) : (
                        <>
                            <TouchableOpacity style={styles.attachBtn} onPress={handlePickImage} disabled={uploadingImage}>
                                {uploadingImage
                                    ? <ActivityIndicator size="small" color={colors.primary} />
                                    : <MaterialCommunityIcons name="image-outline" size={24} color={colors.textSecondary} />
                                }
                            </TouchableOpacity>
                            <TextInput
                                style={styles.textInput}
                                placeholder="Écrire un message..."
                                placeholderTextColor={colors.textLight}
                                value={inputText}
                                onChangeText={setInputText}
                                multiline
                                maxLength={1000}
                                returnKeyType="send"
                                onSubmitEditing={handleSend}
                            />
                            {inputText.trim() ? (
                                <TouchableOpacity
                                    style={[styles.sendBtn, styles.sendBtnActive]}
                                    onPress={handleSend}
                                    disabled={sending}
                                >
                                    {sending
                                        ? <ActivityIndicator size="small" color="#FFFFFF" />
                                        : <MaterialCommunityIcons name="send" size={20} color="#FFFFFF" />
                                    }
                                </TouchableOpacity>
                            ) : (
                                <TouchableOpacity
                                    style={[styles.sendBtn, styles.micBtn]}
                                    onPressIn={handleStartRecording}
                                    onPressOut={handleStopRecording}
                                    activeOpacity={0.7}
                                >
                                    <MaterialCommunityIcons name="microphone" size={22} color="#FFFFFF" />
                                </TouchableOpacity>
                            )}
                        </>
                    )}
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
};

const getStyles = (colors, insets = { bottom: 0 }) => StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: {
        flexDirection: 'row', alignItems: 'center', gap: 12,
        paddingHorizontal: 12, paddingVertical: 12,
        backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.divider,
    },
    backBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
    headerInfo: { flex: 1 },
    headerName: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
    headerStatus: { fontSize: 12, color: colors.online },
    callBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
    messagesList: { paddingVertical: 12, paddingBottom: 16 },
    emptyChat: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 100, gap: 12 },
    emptyChatText: { fontSize: 15, color: colors.textLight },
    inputBar: {
        flexDirection: 'row', alignItems: 'flex-end', gap: 8,
        paddingHorizontal: 12, paddingVertical: 10,
        paddingBottom: Math.max(insets.bottom, 24) + 16,
        backgroundColor: colors.white, borderTopWidth: 1, borderTopColor: colors.divider,
    },
    attachBtn: {
        width: 40, height: 40, alignItems: 'center', justifyContent: 'center',
        borderRadius: 20, backgroundColor: colors.surface,
    },
    textInput: {
        flex: 1, minHeight: 38, maxHeight: 120, fontSize: 15,
        color: colors.textPrimary, backgroundColor: colors.surface,
        borderRadius: 20, paddingHorizontal: 14, paddingVertical: 9,
        borderWidth: 1, borderColor: colors.divider,
    },
    sendBtn: {
        width: 44, height: 44, borderRadius: 22, alignItems: 'center',
        justifyContent: 'center', backgroundColor: colors.primary + '30',
    },
    sendBtnActive: { backgroundColor: colors.primary },
    micBtn: {
        backgroundColor: colors.accent,
        shadowColor: colors.accent,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3, shadowRadius: 4, elevation: 4,
    },

    // Recording bar
    recordingContainer: {
        flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12,
        paddingHorizontal: 4, height: 44,
    },
    cancelRecordingBtn: {
        width: 40, height: 40, borderRadius: 20,
        backgroundColor: colors.error + '25',
        borderWidth: 1, borderColor: colors.error + '20',
        alignItems: 'center', justifyContent: 'center',
    },
    recordingPulse: {
        width: 18, height: 18, borderRadius: 9,
        backgroundColor: colors.error + '35',
        alignItems: 'center', justifyContent: 'center',
    },
    recordingDot: {
        width: 10, height: 10, borderRadius: 5,
        backgroundColor: colors.error,
    },
    recordingText: {
        flex: 1, fontSize: 16, fontWeight: '700',
        color: colors.error, letterSpacing: 0.5,
    },
    sendRecordingBtn: {
        width: 44, height: 44, borderRadius: 22,
        backgroundColor: colors.primary,
        alignItems: 'center', justifyContent: 'center',
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3, shadowRadius: 4, elevation: 4,
    },
});

export default ChatScreen;
