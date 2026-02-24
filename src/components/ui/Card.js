// ===========================================
// Composant Card — TerangaJob
// Carte réutilisable avec ombre et options
// ===========================================

import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import colors from '../../constants/colors';
import theme from '../../constants/theme';

const Card = ({
    children,
    onPress,
    style,
    padding = 16,
    marginBottom = 12,
    elevated = true,
}) => {
    const Container = onPress ? TouchableOpacity : View;

    return (
        <Container
            onPress={onPress}
            activeOpacity={onPress ? 0.7 : 1}
            style={[
                styles.card,
                elevated && theme.shadows.md,
                { padding, marginBottom },
                style,
            ]}
        >
            {children}
        </Container>
    );
};

const styles = StyleSheet.create({
    card: {
        backgroundColor: colors.card,
        borderRadius: 16,
        overflow: 'hidden',
    },
});

export default Card;
