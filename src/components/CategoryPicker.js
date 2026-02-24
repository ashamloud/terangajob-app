// ===========================================
// CategoryPicker.js — TerangaJob
// Grille de sélection de catégorie
// ===========================================

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, FlatList } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import colors from '../constants/colors';
import categories from '../constants/categories';

import { useTheme } from '../contexts/ThemeContext';

const CategoryPicker = ({
    selected,
    onSelect,
    mode = 'grid', // grid | horizontal | list
    showAll = true,
    style,
}) => {
    const { colors } = useTheme(); // On récupère les couleurs du thème actuel
    const styles = getStyles(colors);

    const allCategories = showAll
        ? [{ id: null, labelFr: 'Toutes', labelWo: 'Yépp', icon: 'apps', color: colors.primary }, ...categories]
        : categories;

    if (mode === 'horizontal') {
        return (
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={[styles.horizontalContainer, style]}
            >
                {allCategories.map((cat) => {
                    const isSelected = selected === cat.id;
                    return (
                        <TouchableOpacity
                            key={cat.id ?? 'all'}
                            style={[
                                styles.horizontalItem,
                                isSelected && { backgroundColor: cat.color, borderColor: cat.color },
                            ]}
                            onPress={() => onSelect(cat.id)}
                            activeOpacity={0.75}
                        >
                            <MaterialCommunityIcons
                                name={cat.icon}
                                size={18}
                                color={isSelected ? '#FFFFFF' : cat.color}
                            />
                            <Text style={[styles.horizontalLabel, isSelected && styles.selectedLabel]}>
                                {cat.labelFr}
                            </Text>
                        </TouchableOpacity>
                    );
                })}
            </ScrollView>
        );
    }

    if (mode === 'list') {
        return (
            <FlatList
                data={allCategories}
                keyExtractor={(item) => String(item.id ?? 'all')}
                renderItem={({ item: cat }) => {
                    const isSelected = selected === cat.id;
                    return (
                        <TouchableOpacity
                            style={[styles.listItem, isSelected && styles.listItemSelected]}
                            onPress={() => onSelect(cat.id)}
                            activeOpacity={0.75}
                        >
                            <View style={[styles.listIconBox, { backgroundColor: cat.color + '18' }]}>
                                <MaterialCommunityIcons name={cat.icon} size={20} color={cat.color} />
                            </View>
                            <Text style={[styles.listLabel, isSelected && { color: cat.color, fontWeight: '700' }]}>
                                {cat.labelFr}
                            </Text>
                            {isSelected && (
                                <MaterialCommunityIcons name="check" size={18} color={cat.color} />
                            )}
                        </TouchableOpacity>
                    );
                }}
                style={style}
            />
        );
    }

    // Mode grille (défaut)
    return (
        <View style={[styles.grid, style]}>
            {allCategories.map((cat) => {
                const isSelected = selected === cat.id;
                return (
                    <TouchableOpacity
                        key={cat.id ?? 'all'}
                        style={[
                            styles.gridItem,
                            isSelected && { borderColor: cat.color, borderWidth: 2 },
                        ]}
                        onPress={() => onSelect(cat.id)}
                        activeOpacity={0.8}
                    >
                        <View
                            style={[
                                styles.gridIconBox,
                                { backgroundColor: isSelected ? cat.color : cat.color + '18' },
                            ]}
                        >
                            <MaterialCommunityIcons
                                name={cat.icon}
                                size={22}
                                color={isSelected ? '#FFFFFF' : cat.color}
                            />
                        </View>
                        <Text numberOfLines={1} style={[styles.gridLabel, isSelected && { color: cat.color }]}>
                            {cat.labelFr}
                        </Text>
                    </TouchableOpacity>
                );
            })}
        </View>
    );
};

const getStyles = (colors) => StyleSheet.create({
    // Grille
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
        paddingHorizontal: 4,
    },
    gridItem: {
        width: '21%',
        alignItems: 'center',
        gap: 6,
        paddingVertical: 10,
        borderRadius: 12,
        borderWidth: 1.5,
        borderColor: colors.divider,
        backgroundColor: colors.white,
    },
    gridIconBox: {
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: 'center',
        justifyContent: 'center',
    },
    gridLabel: {
        fontSize: 10,
        textAlign: 'center',
        color: colors.textSecondary,
        fontWeight: '500',
    },

    // Horizontal scroll
    horizontalContainer: {
        paddingHorizontal: 16,
        gap: 8,
        alignItems: 'center',
    },
    horizontalItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 20,
        borderWidth: 1.5,
        borderColor: colors.border,
        backgroundColor: colors.white,
    },
    horizontalLabel: {
        fontSize: 13,
        fontWeight: '600',
        color: colors.textSecondary,
    },
    selectedLabel: {
        color: '#FFFFFF',
    },

    // Liste
    listItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 13,
        paddingHorizontal: 16,
        borderBottomWidth: 1,
        borderBottomColor: colors.divider,
    },
    listItemSelected: {
        backgroundColor: colors.primarySurface,
    },
    listIconBox: {
        width: 38,
        height: 38,
        borderRadius: 19,
        alignItems: 'center',
        justifyContent: 'center',
    },
    listLabel: {
        flex: 1,
        fontSize: 14,
        color: colors.textPrimary,
        fontWeight: '500',
    },
});

export default CategoryPicker;
