// ===========================================
// SettingsScreen.js — TerangaJob
// Options et paramètres du compte
// ===========================================

import React from 'react';
import {
    View, Text, StyleSheet, ScrollView, TouchableOpacity,
    Alert, ActivityIndicator,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';

import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { deleteAccount } from '../../services/authService';
import Badge from '../../components/ui/Badge';
import i18n from '../../i18n';

const SettingsScreen = ({ navigation }) => {
    const { userData, user, logout } = useAuth();
    const { isDark, toggleTheme, colors } = useTheme();
    const [loading, setLoading] = React.useState(false);
    const insets = useSafeAreaInsets();
    const styles = getStyles(colors, insets);

    const handleLogout = () => {
        Alert.alert('Déconnexion', 'Voulez-vous vous déconnecter ?', [
            { text: 'Annuler', style: 'cancel' },
            { text: 'Déconnexion', style: 'destructive', onPress: async () => await logout() },
        ]);
    };

    const handleDeleteAccount = () => {
        navigation.navigate('DeleteAccount');
    };

    const SettingItem = ({ icon, label, onPress, badge, danger, value }) => (
        <TouchableOpacity style={styles.menuItem} onPress={onPress} activeOpacity={0.7}>
            <View style={[styles.menuIconBg, danger && { backgroundColor: colors.error + '12' }]}>
                <MaterialCommunityIcons name={icon} size={20} color={danger ? colors.error : colors.primary} />
            </View>
            <Text style={[styles.menuLabel, danger && { color: colors.error }]} numberOfLines={1}>
                {label}
            </Text>
            {badge && <Badge label={badge} variant="warning" size="sm" />}
            {value && <Text style={styles.menuValue}>{value}</Text>}
            <MaterialCommunityIcons name="chevron-right" size={18} color={colors.textLight} />
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <StatusBar style={isDark ? 'light' : 'dark'} />
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <MaterialCommunityIcons name="arrow-left" size={24} color={colors.textPrimary} />
                </TouchableOpacity>
                <Text style={styles.title}>Paramètres</Text>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
                <View style={styles.menuSection}>
                    <Text style={styles.menuSectionTitle}>COMPTE & SÉCURITÉ</Text>
                    <SettingItem
                        icon="shield-check"
                        label="Vérification d'identité"
                        onPress={() => navigation.navigate('Verification')}
                        badge={!userData.isVerified ? 'À vérifier' : null}
                        value={userData.isVerified ? 'Vérifié ✓' : null}
                    />
                    <SettingItem
                        icon={isDark ? 'weather-sunny' : 'weather-night'}
                        label={isDark ? 'Mode clair' : 'Mode sombre'}
                        onPress={toggleTheme}
                    />
                    <SettingItem
                        icon="gift-outline"
                        label={i18n.t('profile.referral')}
                        onPress={() => navigation.navigate('Referral')}
                    />
                </View>

                <View style={styles.menuSection}>
                    <Text style={styles.menuSectionTitle}>INFORMATIONS</Text>
                    <SettingItem
                        icon="lightbulb-on-outline"
                        label="Comment ça marche"
                        onPress={() => navigation.navigate('Info', { type: 'howto' })}
                    />
                    <SettingItem
                        icon="information-outline"
                        label="À propos de TerangaJob"
                        onPress={() => navigation.navigate('Info', { type: 'about' })}
                    />
                    <SettingItem
                        icon="file-document-outline"
                        label="Conditions d'utilisation"
                        onPress={() => navigation.navigate('Info', { type: 'terms' })}
                    />
                    <SettingItem
                        icon="shield-lock-outline"
                        label="Politique de confidentialité"
                        onPress={() => navigation.navigate('Info', { type: 'privacy' })}
                    />
                    <SettingItem
                        icon="help-circle-outline"
                        label="Centre d'aide"
                        onPress={() => navigation.navigate('Info', { type: 'help' })}
                    />
                </View>

                <View style={styles.menuSection}>
                    <Text style={[styles.menuSectionTitle, { color: colors.error }]}>ZONE DANGER</Text>
                    <SettingItem
                        icon="delete-forever"
                        label="Supprimer mon compte"
                        onPress={handleDeleteAccount}
                        danger
                    />
                </View>

                {/* Bouton Déconnexion */}
                <View style={{ marginTop: 24, paddingBottom: 12 }}>
                    <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
                        <MaterialCommunityIcons name="logout" size={22} color={colors.error} />
                        <Text style={styles.logoutText}>Déconnecter mon compte</Text>
                    </TouchableOpacity>

                    <Text style={styles.versionText}>Version 1.0.1 (Stable)</Text>
                </View>

                <View style={{ height: 40 }} />
            </ScrollView>
        </SafeAreaView>
    );
};

const getStyles = (colors, insets) => StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: {
        flexDirection: 'row', alignItems: 'center',
        paddingHorizontal: 16, paddingTop: 8, paddingBottom: 16, gap: 12
    },
    backBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
    title: { fontSize: 22, fontWeight: '800', color: colors.textPrimary },
    menuSection: { backgroundColor: colors.card, marginTop: 8 },
    menuSectionTitle: {
        fontSize: 12, fontWeight: '800', color: colors.textSecondary,
        letterSpacing: 1, paddingHorizontal: 20, paddingTop: 18, paddingBottom: 10,
    },
    menuItem: {
        flexDirection: 'row', alignItems: 'center', gap: 14,
        paddingHorizontal: 20, paddingVertical: 14,
        borderBottomWidth: 1, borderBottomColor: colors.divider,
    },
    menuIconBg: {
        width: 36, height: 36, borderRadius: 12,
        backgroundColor: colors.primarySurface,
        alignItems: 'center', justifyContent: 'center',
    },
    menuLabel: { flex: 1, fontSize: 14, color: colors.textPrimary },
    menuValue: { fontSize: 13, color: colors.textSecondary, fontWeight: '500', marginRight: 4 },
    logoutBtn: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        gap: 10, backgroundColor: colors.white, paddingVertical: 16,
        marginHorizontal: 16, borderRadius: 14,
        borderWidth: 1.5, borderColor: colors.error + '40',
    },
    logoutText: { fontSize: 15, fontWeight: '700', color: colors.error },
    versionText: { textAlign: 'center', fontSize: 12, color: colors.textLight, marginTop: 12 },
});

export default SettingsScreen;
