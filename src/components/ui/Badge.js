import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';

const Badge = ({
    label,
    variant = 'default', // default, success, warning, error, info, urgent
    icon,
    size = 'md', // sm, md
    style,
}) => {
    const { colors, isDark } = useTheme();

    const getColors = () => {
        // En mode sombre, on utilise des couleurs un peu plus vives
        if (isDark) {
            switch (variant) {
                case 'success': return { bg: '#1B5E2030', text: '#81C784', iconColor: '#81C784' };
                case 'warning': return { bg: '#E6510030', text: '#FFB74D', iconColor: '#FFB74D' };
                case 'error': return { bg: '#C6282830', text: '#E57373', iconColor: '#E57373' };
                case 'info': return { bg: '#1565C030', text: '#64B5F6', iconColor: '#64B5F6' };
                case 'urgent': return { bg: '#D32F2F30', text: '#FF8A80', iconColor: '#FF8A80' };
                default: return { bg: '#42424230', text: '#BDBDBD', iconColor: '#BDBDBD' };
            }
        }

        switch (variant) {
            case 'success': return { bg: '#E8F5E9', text: '#2E7D32', iconColor: '#2E7D32' };
            case 'warning': return { bg: '#FFF3E0', text: '#E65100', iconColor: '#E65100' };
            case 'error': return { bg: '#FFEBEE', text: '#C62828', iconColor: '#C62828' };
            case 'info': return { bg: '#E3F2FD', text: '#1565C0', iconColor: '#1565C0' };
            case 'urgent': return { bg: '#FFEBEE', text: '#D32F2F', iconColor: '#D32F2F' };
            default: return { bg: '#F5F5F5', text: '#616161', iconColor: '#616161' };
        }
    };

    const badgeColors = getColors();
    const isSmall = size === 'sm';

    return (
        <View
            style={[
                styles.badge,
                {
                    backgroundColor: badgeColors.bg,
                    paddingVertical: isSmall ? 2 : 4,
                    paddingHorizontal: isSmall ? 6 : 10,
                },
                style,
            ]}
        >
            {icon && (
                <MaterialCommunityIcons
                    name={icon}
                    size={isSmall ? 10 : 13}
                    color={badgeColors.iconColor}
                    style={styles.icon}
                />
            )}
            <Text
                style={[
                    styles.text,
                    {
                        color: badgeColors.text,
                        fontSize: isSmall ? 10 : 12,
                    },
                ]}
            >
                {label}
            </Text>
        </View>
    );
};

const styles = StyleSheet.create({
    badge: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 20,
        alignSelf: 'flex-start',
    },
    icon: {
        marginRight: 4,
    },
    text: {
        fontWeight: '600',
    },
});

export default Badge;
