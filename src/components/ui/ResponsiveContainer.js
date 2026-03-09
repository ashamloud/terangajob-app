import React from 'react';
import { View, StyleSheet, useWindowDimensions, Platform } from 'react-native';

const ResponsiveContainer = ({ children }) => {
    const { width } = useWindowDimensions();
    const isWeb = Platform.OS === 'web';
    
    // Si on est sur le web et que l'écran est large (PC/Tablette)
    const isDesktop = isWeb && width > 768;

    if (!isDesktop) {
        return <View style={styles.full}>{children}</View>;
    }

    return (
        <View style={styles.webBody}>
            <View style={[styles.container, { width: Math.min(width, 1000) }]}>
                {children}
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    full: {
        flex: 1,
    },
    webBody: {
        flex: 1,
        backgroundColor: '#F3F4F6', // Gris très léger pour le fond d'écran PC
        alignItems: 'center',
    },
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.1,
        shadowRadius: 10,
        elevation: 5,
    },
});

export default ResponsiveContainer;
