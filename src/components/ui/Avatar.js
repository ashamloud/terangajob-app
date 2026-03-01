// ===========================================
// Composant Avatar — TerangaJob
// Avatar utilisateur avec initiales ou photo
// ===========================================

import React from 'react';
import { View, Image, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { getInitials } from '../../utils/formatters';
import { useTheme } from '../../contexts/ThemeContext';

const Avatar = ({
    photoURL,
    firstName = '?',
    lastName = '',
    size = 48,
    isOnline,
    showStatus = false,
    style,
    onPress,
    activeOpacity = 0.7,
}) => {
    const { colors, isDark } = useTheme();
    const initials = getInitials(firstName, lastName);
    const fontSize = size * 0.38;
    const statusSize = size * 0.28;

    const content = (
        <View style={[{ width: size, height: size }, style]}>
            {photoURL ? (
                <Image
                    source={{ uri: photoURL }}
                    style={{
                        width: size,
                        height: size,
                        borderRadius: size / 2,
                        borderWidth: 2,
                        borderColor: colors.primary,
                        backgroundColor: colors.border,
                    }}
                />
            ) : (
                <View
                    style={{
                        width: size,
                        height: size,
                        borderRadius: size / 2,
                        borderWidth: 2,
                        borderColor: colors.primary,
                        backgroundColor: colors.primaryLight,
                        alignItems: 'center',
                        justifyContent: 'center',
                    }}
                >
                    <Text style={{ fontSize, fontWeight: '700', color: isDark ? colors.white : colors.primary }}>
                        {initials}
                    </Text>
                </View>
            )}
            {showStatus && (
                <View
                    style={{
                        position: 'absolute',
                        bottom: 0,
                        right: 0,
                        width: statusSize,
                        height: statusSize,
                        borderRadius: statusSize / 2,
                        backgroundColor: isOnline ? colors.online : colors.offline,
                        borderWidth: statusSize * 0.2,
                        borderColor: colors.white,
                    }}
                />
            )}
        </View>
    );

    if (onPress) {
        return (
            <TouchableOpacity onPress={onPress} activeOpacity={activeOpacity}>
                {content}
            </TouchableOpacity>
        );
    }

    return content;
};

export default Avatar;
