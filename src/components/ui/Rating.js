// ===========================================
// Composant Rating — TerangaJob
// Affichage/saisie de note en étoiles
// ===========================================

import React from 'react';
import { View, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import colors from '../../constants/colors';

const Rating = ({
    value = 0,
    maxStars = 5,
    size = 20,
    editable = false,
    onChange,
    showValue = false,
    totalReviews,
    style,
}) => {
    const handlePress = (star) => {
        if (editable && onChange) {
            onChange(star);
        }
    };

    const renderStar = (index) => {
        const starNumber = index + 1;
        const filled = starNumber <= Math.floor(value);
        const halfFilled = !filled && starNumber - 0.5 <= value;

        const iconName = filled
            ? 'star'
            : halfFilled
                ? 'star-half-full'
                : 'star-outline';

        const StarWrapper = editable ? TouchableOpacity : View;

        return (
            <StarWrapper
                key={index}
                onPress={() => handlePress(starNumber)}
                activeOpacity={0.6}
                style={styles.starContainer}
            >
                <MaterialCommunityIcons
                    name={iconName}
                    size={size}
                    color={colors.accent}
                />
            </StarWrapper>
        );
    };

    return (
        <View style={[styles.container, style]}>
            <View style={styles.starsRow}>
                {Array.from({ length: maxStars }, (_, i) => renderStar(i))}
            </View>
            {showValue && (
                <Text style={[styles.value, { fontSize: size * 0.7 }]}>
                    {value.toFixed(1)}
                </Text>
            )}
            {totalReviews !== undefined && (
                <Text style={[styles.reviews, { fontSize: size * 0.6 }]}>
                    ({totalReviews})
                </Text>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    starsRow: {
        flexDirection: 'row',
    },
    starContainer: {
        marginRight: 2,
    },
    value: {
        fontWeight: '700',
        color: colors.textPrimary,
        marginLeft: 6,
    },
    reviews: {
        color: colors.textSecondary,
        marginLeft: 4,
    },
});

export default Rating;
