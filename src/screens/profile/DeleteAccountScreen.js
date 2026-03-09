// ===========================================
// DeleteAccountScreen.js — TerangaJob
// Écran final de confirmation de suppression
// ===========================================

import React, { useState } from 'react';
import {
    View, Text, StyleSheet, TouchableOpacity,
    Alert, ActivityIndicator, ScrollView,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';

import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { deleteAccount } from '../../services/authService';
import ReAuthModal from '../../components/auth/ReAuthModal';

const DeleteAccountScreen = ({ navigation }) => {
    const { userData, logout } = useAuth();
    const { colors, isDark } = useTheme();
    const [loading, setLoading] = useState(false);
    const [showReAuth, setShowReAuth] = useState(false);
    const insets = useSafeAreaInsets();
    const styles = getStyles(colors, insets);

    const handleDelete = () => {
        Alert.alert(
            'Confirmation Finale ⚠️',
            'C\'est votre dernier avertissement. Une fois supprimé, votre compte TerangaJob ne pourra plus être récupéré.\n\nConfirmez-vous la suppression définitive ?',
            [
                { text: 'Annuler', style: 'cancel' },
                {
                    text: 'OUI, SUPPRIMER TOUT',
                    style: 'destructive',
                    onPress: confirmDelete
                },
            ]
        );
    };

    const confirmDelete = async () => {
        setLoading(true);
        const res = await deleteAccount();
        setLoading(false);

        if (res.success) {
            Alert.alert(
                'Compte supprimé',
                'Votre compte et toutes vos données ont été définitivement effacés.',
                [{ text: 'OK', onPress: () => { /* Le onAuthStateChanged dans AuthContext redirigera vers le Welcome */ } }]
            );
        } else if (res.error === 'auth/requires-recent-login') {
            // Afficher le modal de re-authentification au lieu de déconnecter l'utilisateur
            setShowReAuth(true);
        } else {
            Alert.alert('Erreur', res.error);
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar style={isDark ? 'light' : 'dark'} />

            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <MaterialCommunityIcons name="close" size={24} color={colors.textPrimary} />
                </TouchableOpacity>
                <Text style={styles.title}>Suppression du compte</Text>
            </View>

            <ScrollView contentContainerStyle={styles.scroll}>
                <View style={styles.iconContainer}>
                    <View style={styles.iconBg}>
                        <MaterialCommunityIcons name="alert-decagram" size={60} color={colors.error} />
                    </View>
                </View>

                <Text style={styles.warningTitle}>Nous sommes désolés de vous voir partir</Text>
                <Text style={styles.warningText}>
                    Avant de supprimer votre compte, sachez que cette action est immédiate et irréversible.
                </Text>

                <View style={styles.listContainer}>
                    <View style={styles.listItem}>
                        <MaterialCommunityIcons name="circle-medium" size={24} color={colors.error} />
                        <Text style={styles.listText}>Votre profil, vos photos et vos compétences seront effacés.</Text>
                    </View>
                    <View style={styles.listItem}>
                        <MaterialCommunityIcons name="circle-medium" size={24} color={colors.error} />
                        <Text style={styles.listText}>Toutes vos tâches publiées et votre historique disparaîtront.</Text>
                    </View>
                    <View style={styles.listItem}>
                        <MaterialCommunityIcons name="circle-medium" size={24} color={colors.error} />
                        <Text style={styles.listText}>
                            Votre solde actuel de <Text style={styles.bold}>{(userData?.walletBalance || 0).toLocaleString()} FCFA</Text> sera perdu.
                        </Text>
                    </View>
                    <View style={styles.listItem}>
                        <MaterialCommunityIcons name="circle-medium" size={24} color={colors.error} />
                        <Text style={styles.listText}>Vos notes et avis reçus seront supprimés.</Text>
                    </View>
                </View>

                <View style={styles.footer}>
                    <TouchableOpacity
                        style={styles.cancelBtn}
                        onPress={() => navigation.goBack()}
                    >
                        <Text style={styles.cancelBtnText}>Garder mon compte</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.deleteBtn, loading && { opacity: 0.7 }]}
                        onPress={handleDelete}
                        disabled={loading}
                    >
                        {loading ? (
                            <ActivityIndicator color="#FFFFFF" size="small" />
                        ) : (
                            <Text style={styles.deleteBtnText}>Supprimer définitivement</Text>
                        )}
                    </TouchableOpacity>
                </View>
            </ScrollView>

            <ReAuthModal
                visible={showReAuth}
                onClose={() => setShowReAuth(false)}
                actionDescription="supprimer votre compte"
                onSuccess={() => {
                    setShowReAuth(false);
                    confirmDelete(); // On relance la suppression automatiquement après le succès
                }}
            />
        </SafeAreaView>
    );
};

const getStyles = (colors, insets) => StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: {
        flexDirection: 'row', alignItems: 'center',
        paddingHorizontal: 16, paddingVertical: 12, gap: 16,
    },
    backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
    title: { fontSize: 18, fontWeight: '700', color: colors.textPrimary },
    scroll: { paddingHorizontal: 24, paddingBottom: 40 },
    iconContainer: { alignItems: 'center', marginVertical: 30 },
    iconBg: {
        width: 100, height: 100, borderRadius: 50,
        backgroundColor: colors.error + '10',
        alignItems: 'center', justifyContent: 'center',
    },
    warningTitle: {
        fontSize: 22, fontWeight: '800', color: colors.textPrimary,
        textAlign: 'center', marginBottom: 12, lineHeight: 30,
    },
    warningText: {
        fontSize: 15, color: colors.textSecondary,
        textAlign: 'center', lineHeight: 22, marginBottom: 30,
    },
    listContainer: {
        backgroundColor: colors.surface, borderRadius: 20,
        padding: 20, marginBottom: 40,
        borderWidth: 1, borderColor: colors.error + '20',
    },
    listItem: { flexDirection: 'row', gap: 10, marginBottom: 16 },
    listText: { flex: 1, fontSize: 14, color: colors.textPrimary, lineHeight: 20 },
    bold: { fontWeight: '800' },
    footer: { gap: 12 },
    cancelBtn: {
        height: 56, borderRadius: 16,
        backgroundColor: colors.surface,
        alignItems: 'center', justifyContent: 'center',
        borderWidth: 1, borderColor: colors.divider,
    },
    cancelBtnText: { fontSize: 16, fontWeight: '700', color: colors.textPrimary },
    deleteBtn: {
        height: 56, borderRadius: 16,
        backgroundColor: colors.error,
        alignItems: 'center', justifyContent: 'center',
        shadowColor: colors.error, shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2, shadowRadius: 8, elevation: 4,
    },
    deleteBtnText: { fontSize: 16, fontWeight: '700', color: '#FFFFFF' },
});

export default DeleteAccountScreen;
