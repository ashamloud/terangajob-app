// ===========================================
// VerificationScreen.js — TerangaJob
// Upload pièce d'identité pour vérification
// ===========================================

import React, { useState } from 'react';
import {
    View, Text, StyleSheet, TouchableOpacity, Alert, ActivityIndicator, Image, ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import colors from '../../constants/colors';
import Button from '../../components/ui/Button';
import { useAuth } from '../../contexts/AuthContext';
import { uploadImage } from '../../services/storageService';
import { updateUserProfile } from '../../services/authService';
import { notifyUser } from '../../services/notificationService';

import { useTheme } from '../../contexts/ThemeContext';

const VerificationScreen = ({ navigation }) => {
    const { userData, updateProfile } = useAuth();
    const { colors } = useTheme(); // On récupère les couleurs du thème actuel
    const [loading, setLoading] = useState(false);
    const [step, setStep] = useState(1);
    const [files, setFiles] = useState({ idFront: null, idBack: null, selfie: null });

    // On génère les styles dynamiquement
    const styles = getStyles(colors);

    const pickFile = async (key) => {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            quality: 0.7,
        });
        if (!result.canceled) {
            setFiles((prev) => ({ ...prev, [key]: result.assets[0].uri }));
        }
    };

    const handleSubmit = async () => {
        if (!files.idFront || !files.idBack || !files.selfie) {
            Alert.alert('Incomplet', 'Veuillez charger tous les documents requis.');
            return;
        }

        setLoading(true);
        try {
            // Upload des 3 fichiers
            const [frontRes, backRes, selfieRes] = await Promise.all([
                uploadImage(files.idFront, `users/${userData.uid}/verification/id_front.jpg`),
                uploadImage(files.idBack, `users/${userData.uid}/verification/id_back.jpg`),
                uploadImage(files.selfie, `users/${userData.uid}/verification/selfie.jpg`),
            ]);

            if (frontRes.success && backRes.success && selfieRes.success) {
                const result = await updateProfile({
                    isVerified: 'pending',
                    verificationDocuments: {
                        idFront: frontRes.url,
                        idBack: backRes.url,
                        selfie: selfieRes.url,
                        submittedAt: new Date().toISOString()
                    }
                });

                setLoading(false);
                if (result.success) {
                    Alert.alert(
                        'Documents envoyés !',
                        'Votre dossier est en cours de vérification. Cela prend généralement 24h à 48h.',
                        [{ text: 'OK', onPress: () => navigation.goBack() }]
                    );
                } else {
                    Alert.alert('Erreur', 'Impossible de mettre à jour votre statut de vérification.');
                }
            } else {
                setLoading(false);
                Alert.alert('Erreur upload', 'Un ou plusieurs documents n\'ont pas pu être envoyés. Réessayez.');
            }
        } catch (error) {
            setLoading(false);
            console.error('Erreur soumission vérification:', error);
            Alert.alert('Erreur', 'Une erreur est survenue lors de l\'envoi du dossier.');
        }
    };

    if (userData?.isVerified === 'pending') {
        return (
            <SafeAreaView style={styles.container} edges={['top']}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                        <MaterialCommunityIcons name="arrow-left" size={24} color={colors.textPrimary} />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Vérification</Text>
                    <View style={{ width: 40 }} />
                </View>
                <View style={[styles.content, styles.centered]}>
                    <MaterialCommunityIcons name="clock-outline" size={80} color={colors.warning} />
                    <Text style={styles.statusTitle}>Vérification en cours</Text>
                    <Text style={styles.statusText}>
                        Nous examinons vos documents. Vous recevrez une notification dès que votre profil sera validé.
                    </Text>
                    <Button title="Retour au profil" onPress={() => navigation.goBack()} variant="outline" fullWidth style={{ marginTop: 24 }} />
                </View>
            </SafeAreaView>
        );
    }

    if (userData?.isVerified === true) {
        return (
            <SafeAreaView style={styles.container} edges={['top']}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                        <MaterialCommunityIcons name="arrow-left" size={24} color={colors.textPrimary} />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Vérification</Text>
                    <View style={{ width: 40 }} />
                </View>
                <View style={[styles.content, styles.centered]}>
                    <MaterialCommunityIcons name="check-decagram" size={80} color={colors.verified} />
                    <Text style={styles.statusTitle}>Compte Vérifié !</Text>
                    <Text style={styles.statusText}>
                        Votre identité a été confirmée. Vous bénéficiez désormais d'une visibilité accrue et de la confiance des autres utilisateurs.
                    </Text>
                    <Button title="Super !" onPress={() => navigation.goBack()} fullWidth style={{ marginTop: 24 }} />
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <MaterialCommunityIcons name="arrow-left" size={24} color={colors.textPrimary} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Devenir vérifié</Text>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView contentContainerStyle={styles.content}>
                <View style={styles.infoCard}>
                    <MaterialCommunityIcons name="shield-check" size={32} color={colors.primary} />
                    <View style={styles.infoTextContainer}>
                        <Text style={styles.infoTitle}>Pourquoi se vérifier ?</Text>
                        <Text style={styles.infoDesc}>Les profils vérifiés obtiennent 3x plus de missions et inspirent plus confiance.</Text>
                    </View>
                </View>

                {/* Étapes */}
                <View style={styles.processContainer}>
                    <StepItem
                        number={1}
                        title="Pièce d'identité (Recto)"
                        desc="CNI, Passeport ou Permis"
                        icon="card-account-details-outline"
                        file={files.idFront}
                        onPress={() => pickFile('idFront')}
                        colors={colors}
                        styles={styles}
                    />
                    <StepItem
                        number={2}
                        title="Pièce d'identité (Verso)"
                        desc="Le dos de votre document"
                        icon="card-account-details-outline"
                        file={files.idBack}
                        onPress={() => pickFile('idBack')}
                        colors={colors}
                        styles={styles}
                    />
                    <StepItem
                        number={3}
                        title="Selfie de contrôle"
                        desc="Votre visage bien éclairé"
                        icon="face-recognition"
                        file={files.selfie}
                        onPress={() => pickFile('selfie')}
                        colors={colors}
                        styles={styles}
                    />
                </View>

                <View style={styles.footer}>
                    <Text style={styles.privacyNote}>
                        Vos données sont sécurisées et ne seront jamais partagées avec des tiers.
                    </Text>
                    <Button
                        title="Soumettre pour vérification"
                        onPress={handleSubmit}
                        loading={loading}
                        disabled={!files.idFront || !files.idBack || !files.selfie}
                        fullWidth
                    />
                </View>
            </ScrollView>
        </SafeAreaView>
    );
};

const StepItem = ({ number, title, desc, icon, file, onPress, colors, styles }) => (
    <TouchableOpacity style={styles.stepItem} onPress={onPress}>
        <View style={[styles.stepNumber, file && { backgroundColor: colors.success }]}>
            {file ? <MaterialCommunityIcons name="check" size={16} color={colors.white} /> : <Text style={styles.stepNumberText}>{number}</Text>}
        </View>
        <View style={styles.stepInfo}>
            <Text style={styles.stepTitle}>{title}</Text>
            <Text style={styles.stepDesc}>{desc}</Text>
        </View>
        <View style={styles.stepAction}>
            {file ? (
                <Image source={{ uri: file }} style={styles.thumbnail} />
            ) : (
                <MaterialCommunityIcons name="camera-plus" size={24} color={colors.primary} />
            )}
        </View>
    </TouchableOpacity>
);

const getStyles = (colors) => StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingHorizontal: 16, paddingVertical: 12,
        backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.divider,
    },
    backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
    headerTitle: { fontSize: 16, fontWeight: '700', color: colors.textPrimary },
    content: { padding: 20 },
    centered: { flex: 1, alignItems: 'center', justifyContent: 'center', textAlign: 'center' },
    statusTitle: { fontSize: 22, fontWeight: '800', color: colors.textPrimary, marginTop: 24, marginBottom: 12 },
    statusText: { fontSize: 15, color: colors.textSecondary, textAlign: 'center', lineHeight: 22 },
    infoCard: {
        flexDirection: 'row', gap: 16, backgroundColor: colors.primarySurface,
        padding: 16, borderRadius: 16, marginBottom: 24,
    },
    infoTextContainer: { flex: 1 },
    infoTitle: { fontSize: 15, fontWeight: '700', color: colors.primary, marginBottom: 4 },
    infoDesc: { fontSize: 13, color: colors.textSecondary, lineHeight: 18 },
    processContainer: { gap: 12, marginBottom: 32 },
    stepItem: {
        flexDirection: 'row', alignItems: 'center', gap: 12,
        padding: 16, backgroundColor: colors.white, borderRadius: 16,
        borderWidth: 1, borderColor: colors.divider,
    },
    stepNumber: {
        width: 28, height: 28, borderRadius: 14,
        backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center',
    },
    stepNumberText: { color: colors.white, fontSize: 14, fontWeight: '700' },
    stepInfo: { flex: 1 },
    stepTitle: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
    stepDesc: { fontSize: 12, color: colors.textLight, marginTop: 2 },
    stepAction: { width: 44, height: 44, borderRadius: 8, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
    thumbnail: { width: 44, height: 44 },
    footer: { gap: 16 },
    privacyNote: { fontSize: 12, color: colors.textLight, textAlign: 'center', lineHeight: 18 },
});

export default VerificationScreen;
