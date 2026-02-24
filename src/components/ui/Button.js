// ===========================================
// Composant Button — TerangaJob
// Bouton réutilisable avec plusieurs variantes
// ===========================================

import React from 'react';
import {
    TouchableOpacity,
    Text,
    StyleSheet,
    ActivityIndicator,
    View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import colors from '../../constants/colors';

const Button = ({
    title,
    onPress,
    variant = 'primary', // primary, secondary, outline, ghost, danger
    size = 'md',         // sm, md, lg
    icon,                // nom d'icône MaterialCommunityIcons
    iconPosition = 'left',
    loading = false,
    disabled = false,
    fullWidth = true,
    style,
    textStyle,
}) => {
    const getBackgroundColor = () => {
        if (disabled) return colors.textLight;
        switch (variant) {
            case 'primary': return colors.primary;
            case 'secondary': return colors.accent;
            case 'danger': return colors.error;
            case 'outline': return 'transparent';
            case 'ghost': return 'transparent';
            default: return colors.primary;
        }
    };

    const getTextColor = () => {
        if (disabled) return colors.white;
        switch (variant) {
            case 'primary': return colors.textOnPrimary;
            case 'secondary': return colors.textOnAccent;
            case 'danger': return colors.white;
            case 'outline': return colors.primary;
            case 'ghost': return colors.primary;
            default: return colors.textOnPrimary;
        }
    };

    const getBorderColor = () => {
        if (variant === 'outline') return colors.primary;
        return 'transparent';
    };

    const getPadding = () => {
        switch (size) {
            case 'sm': return { paddingVertical: 8, paddingHorizontal: 16 };
            case 'md': return { paddingVertical: 12, paddingHorizontal: 24 };
            case 'lg': return { paddingVertical: 16, paddingHorizontal: 32 };
            default: return { paddingVertical: 12, paddingHorizontal: 24 };
        }
    };

    const getFontSize = () => {
        switch (size) {
            case 'sm': return 13;
            case 'md': return 15;
            case 'lg': return 17;
            default: return 15;
        }
    };

    return (
        <TouchableOpacity
            onPress={onPress}
            disabled={disabled || loading}
            activeOpacity={0.7}
            style={[
                styles.button,
                {
                    backgroundColor: getBackgroundColor(),
                    borderColor: getBorderColor(),
                    borderWidth: variant === 'outline' ? 1.5 : 0,
                    ...getPadding(),
                },
                fullWidth && styles.fullWidth,
                style,
            ]}
        >
            {loading ? (
                <ActivityIndicator size="small" color={getTextColor()} />
            ) : (
                <View style={styles.content}>
                    {icon && iconPosition === 'left' && (
                        <MaterialCommunityIcons
                            name={icon}
                            size={getFontSize() + 3}
                            color={getTextColor()}
                            style={styles.iconLeft}
                        />
                    )}
                    <Text
                        style={[
                            styles.text,
                            { color: getTextColor(), fontSize: getFontSize() },
                            textStyle,
                        ]}
                    >
                        {title}
                    </Text>
                    {icon && iconPosition === 'right' && (
                        <MaterialCommunityIcons
                            name={icon}
                            size={getFontSize() + 3}
                            color={getTextColor()}
                            style={styles.iconRight}
                        />
                    )}
                </View>
            )}
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    button: {
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'row',
    },
    fullWidth: {
        width: '100%',
    },
    content: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
    },
    text: {
        fontWeight: '600',
        textAlign: 'center',
    },
    iconLeft: {
        marginRight: 8,
    },
    iconRight: {
        marginLeft: 8,
    },
});

export default Button;
