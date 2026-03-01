// ===========================================
// Composant Card — TerangaJob
// Carte réutilisable avec ombre et options
// ===========================================

import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import theme from '../../constants/theme';

const Card = ({
    children,
    onPress,
    style,
    padding = 16,
    marginBottom = 12,
    elevated = true,
}) => {
    const { colors } = useTheme();
    const Container = onPress ? TouchableOpacity : View;

    return (
        <Container
            onPress={onPress}
            activeOpacity={onPress ? 0.7 : 1}
            style={[
                { backgroundColor: colors.card, borderRadius: 16, overflow: 'hidden' },
                elevated && theme.shadows.md,
                { padding, marginBottom },
                style,
            ]}
        >
            {children}
        </Container>
    );
};

export default Card;
