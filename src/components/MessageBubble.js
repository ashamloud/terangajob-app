// ===========================================
// MessageBubble.js — TerangaJob
// Bulle de message dans le chat
// ===========================================

import React from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import colors from '../constants/colors';

import { useTheme } from '../contexts/ThemeContext';

const MessageBubble = ({ message, isMe }) => {
    const { colors } = useTheme(); // On récupère les couleurs du thème actuel
    const styles = getStyles(colors);

    const formatTime = (timestamp) => {
        if (!timestamp) return '';
        const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
        return date.toLocaleTimeString('fr-SN', { hour: '2-digit', minute: '2-digit' });
    };

    if (message.type === 'image') {
        return (
            <View style={[styles.bubbleWrapper, isMe ? styles.myWrapper : styles.theirWrapper]}>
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
            </View>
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

    return (
        <View style={[styles.bubbleWrapper, isMe ? styles.myWrapper : styles.theirWrapper]}>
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
        marginRight: 12,
    },
    theirWrapper: {
        alignSelf: 'flex-start',
        marginLeft: 12,
    },
    bubble: {
        borderRadius: 18,
        paddingHorizontal: 14,
        paddingVertical: 9,
    },
    myBubble: {
        backgroundColor: colors.primary,
        borderBottomRightRadius: 4,
    },
    theirBubble: {
        backgroundColor: colors.white, // Sera sombre en mode sombre
        borderBottomLeftRadius: 4,
        shadowColor: colors.black,
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 1,
    },
    messageText: {
        fontSize: 14,
        lineHeight: 20,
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
        gap: 3,
        marginTop: 2,
        alignSelf: 'flex-end',
    },
    timeMeta: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
        marginTop: 2,
    },
    myMeta: {
        justifyContent: 'flex-end',
    },
    theirMeta: {
        justifyContent: 'flex-start',
    },
    timeText: {
        fontSize: 10,
        color: colors.textLight,
    },
    myTimeText: {
        color: '#FFFFFF',
        opacity: 0.8,
    },
    theirTimeText: {
        color: colors.textLight,
    },
    imageMessage: {
        width: 220,
        height: 160,
        borderRadius: 14,
    },
    myImage: {
        borderBottomRightRadius: 4,
    },
    theirImage: {
        borderBottomLeftRadius: 4,
    },
    offerBubble: {
        borderRadius: 14,
        padding: 14,
        alignItems: 'center',
        gap: 4,
        borderWidth: 1.5,
        borderColor: colors.primary,
        backgroundColor: colors.primarySurface,
    },
    myOffer: {},
    theirOffer: {},
    offerTitle: {
        fontSize: 13,
        fontWeight: '600',
        color: colors.primary,
    },
    offerAmount: {
        fontSize: 16,
        fontWeight: '800',
        color: colors.primary,
    },
});

export default MessageBubble;
