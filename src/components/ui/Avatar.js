// ===========================================
// Composant Avatar — TerangaJob
// Avatar utilisateur avec initiales ou photo
// ===========================================

import React from 'react';
import { View, Image, Text, StyleSheet } from 'react-native';
import colors from '../../constants/colors';
import { getInitials } from '../../utils/formatters';

const Avatar = ({
    photoURL,
    firstName,
    lastName,
    size = 48,
    isOnline,
    showStatus = false,
    style,
}) => {
    const initials = getInitials(firstName, lastName);
    const fontSize = size * 0.38;
    const statusSize = size * 0.28;

    return (
        <View style={[{ width: size, height: size }, style]}>
            {photoURL ? (
                <Image
                    source={{ uri: photoURL }}
                    style={[
                        styles.image,
                        {
                            width: size,
                            height: size,
                            borderRadius: size / 2,
                            borderWidth: 2,
                            borderColor: colors.primary,
                        },
                    ]}
                />
            ) : (
                <View
                    style={[
                        styles.placeholder,
                        {
                            width: size,
                            height: size,
                            borderRadius: size / 2,
                            borderWidth: 2,
                            borderColor: colors.primary,
                        },
                    ]}
                >
                    <Text style={[styles.initials, { fontSize }]}>{initials}</Text>
                </View>
            )}
            {showStatus && (
                <View
                    style={[
                        styles.statusDot,
                        {
                            width: statusSize,
                            height: statusSize,
                            borderRadius: statusSize / 2,
                            backgroundColor: isOnline ? colors.online : colors.offline,
                            borderWidth: statusSize * 0.2,
                        },
                    ]}
                />
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    image: {
        backgroundColor: colors.border,
    },
    placeholder: {
        backgroundColor: colors.primaryLight,
        alignItems: 'center',
        justifyContent: 'center',
    },
    initials: {
        color: colors.white,
        fontWeight: '700',
    },
    statusDot: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        borderColor: colors.white,
    },
});

export default Avatar;
