// ===========================================
// NetworkContext.js — TerangaJob
// Détection de l'état réseau + indicateur offline
// ===========================================

import React, { createContext, useState, useEffect, useContext } from 'react';
import { View, Text, StyleSheet, Animated, Platform } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import colors from '../constants/colors';

const NetworkContext = createContext({ isConnected: true });

export const NetworkProvider = ({ children }) => {
    const [isConnected, setIsConnected] = useState(true);
    const [showBanner, setShowBanner] = useState(false);
    const slideAnim = useState(new Animated.Value(-50))[0];

    useEffect(() => {
        let NetInfo;
        let unsubscribe;

        const initNetInfo = async () => {
            try {
                // Essayer de charger @react-native-community/netinfo dynamiquement
                NetInfo = require('@react-native-community/netinfo');
                if (NetInfo && NetInfo.default) NetInfo = NetInfo.default;

                unsubscribe = NetInfo.addEventListener((state) => {
                    const connected = state.isConnected && state.isInternetReachable !== false;
                    setIsConnected(connected);

                    if (!connected) {
                        setShowBanner(true);
                        Animated.timing(slideAnim, {
                            toValue: 0,
                            duration: 300,
                            useNativeDriver: Platform.OS !== 'web',
                        }).start();
                    } else {
                        Animated.timing(slideAnim, {
                            toValue: -50,
                            duration: 300,
                            useNativeDriver: Platform.OS !== 'web',
                        }).start(() => setShowBanner(false));
                    }
                });
            } catch (e) {
                // NetInfo non disponible, on reste en mode "connecté"
                console.log('NetInfo non disponible, mode online par défaut');
            }
        };

        initNetInfo();
        return () => { if (unsubscribe) unsubscribe(); };
    }, []);

    return (
        <NetworkContext.Provider value={{ isConnected }}>
            {children}
            {showBanner && (
                <Animated.View style={[styles.banner, { transform: [{ translateY: slideAnim }] }]}>
                    <MaterialCommunityIcons name="wifi-off" size={16} color={colors.white} />
                    <Text style={styles.bannerText}>Pas de connexion internet</Text>
                </Animated.View>
            )}
        </NetworkContext.Provider>
    );
};

export const useNetwork = () => useContext(NetworkContext);

const styles = StyleSheet.create({
    banner: {
        position: 'absolute', top: 0, left: 0, right: 0,
        backgroundColor: colors.error, flexDirection: 'row',
        alignItems: 'center', justifyContent: 'center', gap: 8,
        paddingVertical: 8, paddingTop: 48,
        zIndex: 9999,
    },
    bannerText: {
        color: colors.white, fontSize: 13, fontWeight: '600',
    },
});

export default NetworkContext;
