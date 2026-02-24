// ===========================================
// Composant LoadingSpinner — TerangaJob
// Indicateur de chargement avec message
// ===========================================

import React from 'react';
import { View, ActivityIndicator, Text, StyleSheet } from 'react-native';
import colors from '../../constants/colors';

const LoadingSpinner = ({
    size = 'large',
    color = colors.primary,
    message,
    fullScreen = false,
    style,
}) => {
    if (fullScreen) {
        return (
            <View style={[styles.fullScreen, style]}>
                <View style={styles.spinnerBox}>
                    <ActivityIndicator size={size} color={color} />
                    {message && <Text style={styles.message}>{message}</Text>}
                </View>
            </View>
        );
    }

    return (
        <View style={[styles.container, style]}>
            <ActivityIndicator size={size} color={color} />
            {message && <Text style={styles.message}>{message}</Text>}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        padding: 20,
        alignItems: 'center',
        justifyContent: 'center',
    },
    fullScreen: {
        flex: 1,
        backgroundColor: colors.background,
        alignItems: 'center',
        justifyContent: 'center',
    },
    spinnerBox: {
        backgroundColor: colors.white,
        padding: 30,
        borderRadius: 16,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 5,
    },
    message: {
        marginTop: 12,
        fontSize: 14,
        color: colors.textSecondary,
        textAlign: 'center',
    },
});

export default LoadingSpinner;
