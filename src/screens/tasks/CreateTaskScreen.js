// ===========================================
// CreateTaskScreen.js — TerangaJob
// Formulaire de création d'une tâche
// ===========================================

import React, { useState } from 'react';
import {
    View, Text, StyleSheet, ScrollView, TouchableOpacity,
    Alert, ActivityIndicator, Switch, Platform, useWindowDimensions, Image,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import CategoryPicker from '../../components/CategoryPicker';
import { useAuth } from '../../contexts/AuthContext';
import { createTask } from '../../services/taskService';
import { getWalletBalance } from '../../services/paymentService';
import { uploadImageToCloudinary } from '../../services/storageService';
import { startRecording, stopRecording, cancelRecording, uploadAudioToCloudinary } from '../../services/audioService';
import regions from '../../constants/regions';
import * as ImagePicker from 'expo-image-picker';

const BUDGET_TYPES = [
    { id: 'fixed', label: 'Fixe' },
    { id: 'hourly', label: 'À l\'heure' },
    { id: 'negotiable', label: 'Négociable' },
];

import { useTheme } from '../../contexts/ThemeContext';

const CreateTaskScreen = ({ navigation }) => {
    const { user, userData } = useAuth();
    const { colors } = useTheme(); // On récupère les couleurs du thème actuel
    const insets = useSafeAreaInsets();
    const [step, setStep] = useState(1); // 1: Infos, 2: Localisation, 3: Budget
    const [loading, setLoading] = useState(false);

    const [form, setForm] = useState({
        title: '',
        description: '',
        category: null,
        budget: '',
        budgetType: 'fixed',
        region: '',
        ville: '',
        isUrgent: false,
        isMultiUser: false,
        maxProviders: '2',
    });
    const [errors, setErrors] = useState({});
    const [images, setImages] = useState([]);
    const [voiceUri, setVoiceUri] = useState(null);
    const [isRecording, setIsRecording] = useState(false);
    const [recordingSeconds, setRecordingSeconds] = useState(0);
    const recordingTimer = React.useRef(null);

    // On génère les styles dynamiquement
    const styles = getStyles(colors, insets);
    const { width } = useWindowDimensions();
    const isDesktopWeb = Platform.OS === 'web' && width > 768;
    const Container = isDesktopWeb ? View : SafeAreaView;
    const containerProps = isDesktopWeb ? {} : { edges: ['top'] };

    const update = (key, value) => {
        setForm((prev) => ({ ...prev, [key]: value }));
        if (errors[key]) setErrors((prev) => ({ ...prev, [key]: '' }));
    };

    const validateStep1 = () => {
        const e = {};
        if (!form.title.trim()) e.title = 'Le titre est obligatoire';
        if (form.title.length > 100) e.title = 'Titre trop long (max 100 caractères)';
        if (!form.category) e.category = 'Choisissez une catégorie';
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const validateStep2 = () => {
        const e = {};
        if (!form.region) e.region = 'La région est obligatoire';
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const handleSubmit = async () => {
        if (form.budgetType !== 'negotiable' && !form.budget) {
            setErrors({ budget: 'Entrez un montant ou choisissez "Négociable"' });
            return;
        }

        const budgetAmount = form.budgetType === 'negotiable' ? 0 : parseFloat(form.budget) || 0;

        if (form.budgetType !== 'negotiable' && budgetAmount < 200) {
            setErrors({ budget: 'Le budget minimum est de 200 FCFA' });
            return;
        }

        // Vérifier le solde wallet si budget > 0
        if (budgetAmount > 0) {
            const balResult = await getWalletBalance(user.uid);
            if (balResult.success && balResult.balance < budgetAmount) {
                Alert.alert(
                    'Solde insuffisant 💰',
                    `Votre solde (${balResult.balance.toLocaleString()} F) est inférieur au budget de la tâche (${budgetAmount.toLocaleString()} F).\n\nRechargez votre portefeuille avant de publier.`,
                    [
                        { text: 'Annuler', style: 'cancel' },
                        { text: 'Recharger', onPress: () => navigation.navigate('Profile', { screen: 'Wallet' }) },
                    ]
                );
                return;
            }
        }

        setLoading(true);

        // Upload images
        let photoURLs = [];
        for (const img of images) {
            try {
                const result = await uploadImageToCloudinary(img, 'tasks');
                if (result?.url) photoURLs.push(result.url);
            } catch (e) { console.warn('Image upload failed:', e.message); }
        }

        // Upload voice note
        let voiceNoteURL = null;
        if (voiceUri) {
            try {
                const result = await uploadAudioToCloudinary(voiceUri);
                if (result?.downloadURL) voiceNoteURL = result.downloadURL;
            } catch (e) { console.warn('Voice upload failed:', e.message); }
        }

        const result = await createTask(user.uid, {
            ...form,
            budget: budgetAmount,
            photos: photoURLs,
            voiceNoteURL: voiceNoteURL,
            maxProviders: form.isMultiUser ? Math.max(2, parseInt(form.maxProviders) || 2) : 1,
            clientName: `${userData?.prenom || ''} ${userData?.nom || ''}`.trim() || 'Utilisateur',
            clientPhotoURL: userData?.photoURL || '',
        });
        setLoading(false);
        if (result.success) {
            // Réinitialiser le formulaire
            setForm({
                title: '',
                description: '',
                category: null,
                budget: '',
                budgetType: 'fixed',
                region: '',
                ville: '',
                isUrgent: false,
                isMultiUser: false,
                maxProviders: '2',
            });
            setStep(1);
            setErrors({});
            setImages([]);
            setVoiceUri(null);

            Alert.alert(
                'Tâche publiée ! 🎉',
                'Votre tâche est maintenant visible par les prestataires.',
                [{ text: 'OK', onPress: () => navigation.navigate('Home') }]
            );
        } else {
            Alert.alert('Erreur', result.error || 'Impossible de créer la tâche.');
        }
    };

    return (
        <Container style={[styles.container, isDesktopWeb && { backgroundColor: 'transparent' }]} {...containerProps}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => (step > 1 ? setStep(s => s - 1) : navigation.goBack())} style={styles.backBtn}>
                    <MaterialCommunityIcons name="arrow-left" size={24} color={colors.textPrimary} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Publier une tâche</Text>
                <View style={{ width: 40 }} />
            </View>

            {/* Indicateur de progression */}
            <View style={styles.progressRow}>
                {[1, 2, 3].map((s) => (
                    <View key={s} style={[styles.progressStep, step >= s && styles.progressStepActive]}>
                        <Text style={[styles.progressLabel, step >= s && styles.progressLabelActive]}>
                            {s === 1 ? 'Infos' : s === 2 ? 'Lieu' : 'Budget'}
                        </Text>
                    </View>
                ))}
            </View>

            <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 16, paddingBottom: 120 }}>
                {step === 1 && (
                    <>
                        <Text style={styles.stepTitle}>Décrivez votre tâche</Text>
                        <Input
                            label="Titre de la tâche *"
                            placeholder="Ex: Livraison de colis à Dakar"
                            value={form.title}
                            onChangeText={(v) => update('title', v)}
                            error={errors.title}
                            maxLength={100}
                        />
                        <Input
                            label="Description (facultatif)"
                            placeholder="Décrivez les détails, exigences particulières..."
                            value={form.description}
                            onChangeText={(v) => update('description', v)}
                            multiline
                            numberOfLines={4}
                        />
                        <Text style={styles.fieldLabel}>Catégorie *</Text>
                        {errors.category ? <Text style={styles.errorText}>{errors.category}</Text> : null}
                        <CategoryPicker
                            mode="grid"
                            selected={form.category}
                            onSelect={(c) => update('category', c)}
                            showAll={false}
                            style={{ marginBottom: 16 }}
                        />
                        <View style={styles.urgentRow}>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.urgentLabel}>Tâche urgente</Text>
                                <Text style={styles.urgentDesc}>Mise en avant prioritaire</Text>
                            </View>
                            <Switch
                                value={form.isUrgent}
                                onValueChange={(v) => update('isUrgent', v)}
                                trackColor={{ false: colors.divider, true: colors.primaryLight }}
                                thumbColor={form.isUrgent ? colors.primary : colors.white}
                            />
                        </View>

                        <View style={styles.urgentRow}>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.urgentLabel}>Tâche collective</Text>
                                <Text style={styles.urgentDesc}>Plusieurs prestataires acceptés</Text>
                            </View>
                            <Switch
                                value={form.isMultiUser}
                                onValueChange={(v) => update('isMultiUser', v)}
                                trackColor={{ false: colors.divider, true: colors.primaryLight }}
                                thumbColor={form.isMultiUser ? colors.primary : colors.white}
                            />
                        </View>

                        {form.isMultiUser && (
                            <Input
                                label="Nombre de prestataires souhaités"
                                placeholder="Minimum 2"
                                value={form.maxProviders}
                                onChangeText={(v) => update('maxProviders', v)}
                                keyboardType="numeric"
                            />
                        )}

                        {/* Photos */}
                        <Text style={styles.fieldLabel}>📸 Photos (facultatif)</Text>
                        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
                            {images.map((uri, idx) => (
                                <View key={idx} style={{ width: 80, height: 80, borderRadius: 12, overflow: 'hidden', backgroundColor: colors.divider }}>
                                    <Image source={{ uri }} style={{ width: 80, height: 80 }} />
                                    <TouchableOpacity
                                        style={{ position: 'absolute', top: 2, right: 2, backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: 10, padding: 2 }}
                                        onPress={() => setImages(prev => prev.filter((_, i) => i !== idx))}
                                    >
                                        <MaterialCommunityIcons name="close" size={14} color="#fff" />
                                    </TouchableOpacity>
                                </View>
                            ))}
                            {images.length < 3 && (
                                <TouchableOpacity
                                    style={{
                                        width: 80, height: 80, borderRadius: 12, borderWidth: 1.5,
                                        borderColor: colors.border, borderStyle: 'dashed',
                                        alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card,
                                    }}
                                    onPress={async () => {
                                        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
                                        if (status !== 'granted') {
                                            Alert.alert('Permission refusée', 'L\'accès à la galerie est nécessaire.');
                                            return;
                                        }
                                        const result = await ImagePicker.launchImageLibraryAsync({
                                            mediaTypes: ['images'],
                                            quality: 0.7,
                                        });
                                        if (!result.canceled && result.assets?.[0]?.uri) {
                                            setImages(prev => [...prev, result.assets[0].uri]);
                                        }
                                    }}
                                >
                                    <MaterialCommunityIcons name="camera-plus" size={24} color={colors.textLight} />
                                    <Text style={{ fontSize: 10, color: colors.textLight, marginTop: 4 }}>Ajouter</Text>
                                </TouchableOpacity>
                            )}
                        </View>

                        {/* Voice note */}
                        <Text style={styles.fieldLabel}>🎙️ Note vocale (facultatif)</Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                            {!voiceUri ? (
                                <TouchableOpacity
                                    style={{
                                        flexDirection: 'row', alignItems: 'center', gap: 8,
                                        backgroundColor: isRecording ? '#EF444415' : colors.card,
                                        paddingHorizontal: 16, paddingVertical: 12, borderRadius: 12,
                                        borderWidth: 1, borderColor: isRecording ? '#EF4444' : colors.border,
                                    }}
                                    onPress={async () => {
                                        if (isRecording) {
                                            clearInterval(recordingTimer.current);
                                            const uri = await stopRecording();
                                            setVoiceUri(uri);
                                            setIsRecording(false);
                                            setRecordingSeconds(0);
                                        } else {
                                            const ok = await startRecording();
                                            if (ok) {
                                                setIsRecording(true);
                                                setRecordingSeconds(0);
                                                recordingTimer.current = setInterval(() => setRecordingSeconds(s => s + 1), 1000);
                                            }
                                        }
                                    }}
                                >
                                    <MaterialCommunityIcons
                                        name={isRecording ? 'stop-circle' : 'microphone'}
                                        size={20}
                                        color={isRecording ? '#EF4444' : colors.primary}
                                    />
                                    <Text style={{ fontSize: 13, fontWeight: '600', color: isRecording ? '#EF4444' : colors.textPrimary }}>
                                        {isRecording ? `Enregistrement... ${recordingSeconds}s` : 'Enregistrer un vocal'}
                                    </Text>
                                </TouchableOpacity>
                            ) : (
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                    <View style={{
                                        flexDirection: 'row', alignItems: 'center', gap: 8,
                                        backgroundColor: '#10B98115', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12,
                                    }}>
                                        <MaterialCommunityIcons name="check-circle" size={18} color="#10B981" />
                                        <Text style={{ fontSize: 13, fontWeight: '600', color: '#10B981' }}>Vocal enregistré</Text>
                                    </View>
                                    <TouchableOpacity onPress={() => setVoiceUri(null)} style={{ padding: 6 }}>
                                        <MaterialCommunityIcons name="close-circle" size={22} color={colors.textLight} />
                                    </TouchableOpacity>
                                </View>
                            )}
                        </View>
                    </>
                )}

                {step === 2 && (
                    <>
                        <Text style={styles.stepTitle}>Où se situe la tâche ?</Text>
                        <Text style={styles.fieldLabel}>Région *</Text>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
                            {(regions || []).map((r) => (
                                <TouchableOpacity
                                    key={r.id || r.name}
                                    style={[styles.regionChip, form.region === (r.name || r) && styles.regionChipSelected]}
                                    onPress={() => update('region', r.name || r)}
                                >
                                    <Text style={[styles.regionChipText, form.region === (r.name || r) && styles.regionChipTextSelected]}>
                                        {r.name || r}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                        {errors.region ? <Text style={styles.errorText}>{errors.region}</Text> : null}
                        <Input
                            label="Ville / Quartier (facultatif)"
                            placeholder="Ex: Plateau, HLM, Parcelles..."
                            value={form.ville}
                            onChangeText={(v) => update('ville', v)}
                        />
                    </>
                )}

                {step === 3 && (
                    <>
                        <Text style={styles.stepTitle}>Quel est votre budget ?</Text>
                        <Text style={styles.fieldLabel}>Type de budget</Text>
                        <View style={styles.budgetTypeRow}>
                            {BUDGET_TYPES.map((bt) => (
                                <TouchableOpacity
                                    key={bt.id}
                                    style={[styles.budgetTypeBtn, form.budgetType === bt.id && styles.budgetTypeBtnSelected]}
                                    onPress={() => update('budgetType', bt.id)}
                                >
                                    <Text style={[styles.budgetTypeText, form.budgetType === bt.id && styles.budgetTypeTextSelected]}>
                                        {bt.label}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                        {form.budgetType !== 'negotiable' && (
                            <Input
                                label="Montant (FCFA) *"
                                placeholder="Ex: 15000"
                                value={form.budget}
                                onChangeText={(v) => update('budget', v)}
                                keyboardType="numeric"
                                error={errors.budget}
                                icon="cash"
                            />
                        )}
                        {form.budgetType === 'negotiable' && (
                            <View style={styles.negotiableInfo}>
                                <MaterialCommunityIcons name="handshake" size={24} color={colors.accent} />
                                <Text style={styles.negotiableText}>
                                    Le budget sera discuté directement avec le prestataire.
                                </Text>
                            </View>
                        )}
                    </>
                )}
            </ScrollView>

            {/* Action buttons */}
            <View style={styles.footer}>
                {step < 3 ? (
                    <Button
                        title="Continuer"
                        onPress={() => {
                            if (step === 1 && validateStep1()) setStep(2);
                            else if (step === 2 && validateStep2()) setStep(3);
                        }}
                        icon="arrow-right"
                        fullWidth
                    />
                ) : (
                    <Button
                        title="Publier la tâche"
                        onPress={handleSubmit}
                        loading={loading}
                        icon="check-circle"
                        fullWidth
                    />
                )}
            </View>
        </Container>
    );
};

const getStyles = (colors, insets = { bottom: 0 }) => StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingHorizontal: 16, paddingVertical: 12,
        backgroundColor: colors.card, borderBottomWidth: 1, borderBottomColor: colors.divider,
    },
    backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
    headerTitle: { fontSize: 16, fontWeight: '700', color: colors.textPrimary },
    progressRow: { flexDirection: 'row', backgroundColor: colors.card, paddingHorizontal: 16, paddingBottom: 12 },
    progressStep: { flex: 1, alignItems: 'center', paddingVertical: 8, borderBottomWidth: 3, borderBottomColor: colors.border },
    progressStepActive: { borderBottomColor: colors.primary },
    progressLabel: { fontSize: 12, fontWeight: '600', color: colors.textLight },
    progressLabelActive: { color: colors.primary },
    scroll: { flex: 1 },
    stepTitle: { fontSize: 18, fontWeight: '800', color: colors.textPrimary, marginBottom: 20 },
    fieldLabel: { fontSize: 14, fontWeight: '600', color: colors.textPrimary, marginBottom: 8 },
    errorText: { fontSize: 12, color: colors.error, marginBottom: 8 },
    urgentRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, padding: 14, borderRadius: 12, marginTop: 8 },
    urgentLabel: { fontSize: 15, fontWeight: '600', color: colors.textPrimary },
    urgentDesc: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
    regionChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1.5, borderColor: colors.border, marginRight: 8, backgroundColor: colors.card },
    regionChipSelected: { borderColor: colors.primary, backgroundColor: colors.primarySurface },
    regionChipText: { fontSize: 13, color: colors.textSecondary, fontWeight: '500' },
    regionChipTextSelected: { color: colors.primary, fontWeight: '700' },
    budgetTypeRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
    budgetTypeBtn: { flex: 1, paddingVertical: 12, borderRadius: 10, borderWidth: 1.5, borderColor: colors.border, alignItems: 'center', backgroundColor: colors.card },
    budgetTypeBtnSelected: { borderColor: colors.primary, backgroundColor: colors.primarySurface },
    budgetTypeText: { fontSize: 13, fontWeight: '600', color: colors.textSecondary },
    budgetTypeTextSelected: { color: colors.primary },
    negotiableInfo: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.card, padding: 16, borderRadius: 12 },
    negotiableText: { flex: 1, fontSize: 14, color: colors.textSecondary, lineHeight: 20 },
    footer: {
        padding: 16,
        paddingBottom: Math.max(insets.bottom, 24) + 24,
        backgroundColor: colors.card,
        borderTopWidth: 1,
        borderTopColor: colors.divider
    },
});

export default CreateTaskScreen;
