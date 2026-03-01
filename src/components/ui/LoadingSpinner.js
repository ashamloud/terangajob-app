// ===========================================
// Composant LoadingSpinner — TerangaJob
// Indicateur de chargement avec message
// ===========================================

import React from 'react';
import { View, ActivityIndicator, Text } from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';

const LoadingSpinner = ({
    size = 'large',
    message,
    fullScreen = false,
    style,
}) => {
    const { colors } = useTheme();

    if (fullScreen) {
        return (
            <View style={[{
                flex: 1,
                backgroundColor: colors.background,
                alignItems: 'center',
                justifyContent: 'center',
            }, style]}>
                <View style={{
                    backgroundColor: colors.white,
                    padding: 30,
                    borderRadius: 16,
                    alignItems: 'center',
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.1,
                    shadowRadius: 8,
                    elevation: 5,
                }}>
                    <ActivityIndicator size={size} color={colors.primary} />
                    {message && <Text style={{
                        marginTop: 12, fontSize: 14,
                        color: colors.textSecondary, textAlign: 'center',
                    }}>{message}</Text>}
                </View>
            </View>
        );
    }

    return (
        <View style={[{ padding: 20, alignItems: 'center', justifyContent: 'center' }, style]}>
            <ActivityIndicator size={size} color={colors.primary} />
            {message && <Text style={{
                marginTop: 12, fontSize: 14,
                color: colors.textSecondary, textAlign: 'center',
            }}>{message}</Text>}
        </View>
    );
};

export default LoadingSpinner;
