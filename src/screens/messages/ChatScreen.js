// ===========================================
// ChatScreen.js — TerangaJob
// Écran de chat en temps réel
// ===========================================

import React, { useState, useRef, useEffect } from 'react';
import {
    View, Text, StyleSheet, FlatList, TextInput,
    TouchableOpacity, KeyboardAvoidingView, Platform, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import colors from '../../constants/colors';
import { useChat } from '../../hooks/useMessages';
import { useAuth } from '../../contexts/AuthContext';
import MessageBubble from '../../components/MessageBubble';

import { useTheme } from '../../contexts/ThemeContext';

const ChatScreen = ({ route, navigation }) => {
    const { conversationId, otherUserName = 'Utilisateur' } = route.params || {};
    const { user } = useAuth();
    const { messages, loading, sending, sendMessage } = useChat(conversationId);
    const { colors } = useTheme(); // On récupère les couleurs du thème actuel
    const [inputText, setInputText] = useState('');
    const flatListRef = useRef(null);

    // On génère les styles dynamiquement
    const styles = getStyles(colors);

    useEffect(() => {
        if (messages.length > 0) {
            setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
        }
    }, [messages.length]);

    const handleSend = async () => {
        const text = inputText.trim();
        if (!text) return;
        setInputText('');
        await sendMessage(text, 'text');
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <MaterialCommunityIcons name="arrow-left" size={24} color={colors.textPrimary} />
                </TouchableOpacity>
                <View style={styles.headerInfo}>
                    <Text style={styles.headerName}>{otherUserName}</Text>
                    <Text style={styles.headerStatus}>En ligne</Text>
                </View>
                <TouchableOpacity style={styles.callBtn}>
                    <MaterialCommunityIcons name="phone" size={22} color={colors.primary} />
                </TouchableOpacity>
            </View>

            <KeyboardAvoidingView
                style={{ flex: 1 }}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                keyboardVerticalOffset={0}
            >
                {loading ? (
                    <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 60 }} />
                ) : (
                    <FlatList
                        ref={flatListRef}
                        data={messages}
                        keyExtractor={(item) => item.id}
                        renderItem={({ item }) => (
                            <MessageBubble message={item} isMe={item.senderId === user?.uid} />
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
                    <TouchableOpacity style={styles.attachBtn}>
                        <MaterialCommunityIcons name="image-outline" size={24} color={colors.textLight} />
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
                    <TouchableOpacity
                        style={[styles.sendBtn, inputText.trim() && styles.sendBtnActive]}
                        onPress={handleSend}
                        disabled={!inputText.trim() || sending}
                    >
                        {sending
                            ? <ActivityIndicator size="small" color="#FFFFFF" />
                            : <MaterialCommunityIcons
                                name="send"
                                size={20}
                                color={inputText.trim() ? '#FFFFFF' : colors.textLight}
                            />
                        }
                    </TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
};

const getStyles = (colors) => StyleSheet.create({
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
        backgroundColor: colors.white, borderTopWidth: 1, borderTopColor: colors.divider,
    },
    attachBtn: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
    textInput: {
        flex: 1, minHeight: 38, maxHeight: 120, fontSize: 15,
        color: colors.textPrimary, backgroundColor: colors.background,
        borderRadius: 20, paddingHorizontal: 14, paddingVertical: 9,
    },
    sendBtn: {
        width: 40, height: 40, borderRadius: 20, alignItems: 'center',
        justifyContent: 'center', backgroundColor: colors.border,
    },
    sendBtnActive: { backgroundColor: colors.primary },
});

export default ChatScreen;
