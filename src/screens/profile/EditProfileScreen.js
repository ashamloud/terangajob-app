// ===========================================
// EditProfileScreen.js — TerangaJob
// Modification du profil utilisateur
// ===========================================

import React, { useState } from 'react';
import {
    View, Text, StyleSheet, ScrollView, TouchableOpacity,
    Alert, ActivityIndicator, Image,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { useAuth } from '../../contexts/AuthContext';
import { uploadImage, uploadProfilePhoto } from '../../services/storageService';
import regions from '../../constants/regions';

import { useTheme } from '../../contexts/ThemeContext';

const EditProfileScreen = ({ navigation }) => {
    const { userData, updateProfile } = useAuth();
    const { colors } = useTheme(); // On récupère les couleurs du thème actuel
    const insets = useSafeAreaInsets();
    const [loading, setLoading] = useState(false);
    const [form, setForm] = useState({
        prenom: userData?.prenom || '',
        nom: userData?.nom || '',
        telephone: userData?.telephone || '',
        region: userData?.region || '',
        ville: userData?.ville || '',
        photoURL: userData?.photoURL || '',
        bio: userData?.bio || '',
        skills: userData?.skills || [],
    });
    const [newPhoto, setNewPhoto] = useState(null);
    const [newSkill, setNewSkill] = useState('');

    // On génère les styles dynamiquement
    const styles = getStyles(colors, insets);

    const update = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

    const addSkill = () => {
        const skill = newSkill.trim();
        if (skill && !form.skills.includes(skill) && form.skills.length < 10) {
            setForm((prev) => ({ ...prev, skills: [...prev.skills, skill] }));
            setNewSkill('');
        }
    };

    const removeSkill = (skill) => {
        setForm((prev) => ({ ...prev, skills: prev.skills.filter((s) => s !== skill) }));
    };

    const pickImage = async () => {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
            Alert.alert('Permission refusée', 'Accès à la galerie nécessaire.');
            return;
        }
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.8,
        });
        if (!result.canceled && result.assets?.[0]) {
            setNewPhoto(result.assets[0].uri);
        }
    };

    const handleSave = async () => {
        if (!form.prenom.trim() || !form.nom.trim()) {
            Alert.alert('Erreur', 'Le nom et prénom sont obligatoires.');
            return;
        }
        setLoading(true);
        let photoURL = form.photoURL;

        if (newPhoto) {
            const uploadResult = await uploadProfilePhoto(userData.uid, newPhoto);
            if (uploadResult.success) {
                photoURL = uploadResult.url;
            } else {
                console.error('Erreur upload photo profile:', uploadResult.error);
                Alert.alert('Erreur upload', 'Impossible de charger la photo sur le serveur.');
                setLoading(false);
                return;
            }
        }

        const result = await updateProfile({ ...form, photoURL });
        setLoading(false);
        if (result.success) {
            Alert.alert('Profil mis à jour !', '', [{ text: 'OK', onPress: () => navigation.goBack() }]);
        } else {
            Alert.alert('Erreur', result.error || 'Impossible de mettre à jour le profil.');
        }
    };

    const displayPhoto = newPhoto || form.photoURL;

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <MaterialCommunityIcons name="arrow-left" size={24} color={colors.textPrimary} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Modifier le profil</Text>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom, 20) + 40 }]} showsVerticalScrollIndicator={false}>
                {/* Photo */}
                <TouchableOpacity style={styles.avatarContainer} onPress={pickImage}>
                    {displayPhoto ? (
                        <Image source={{ uri: displayPhoto }} style={styles.avatar} />
                    ) : (
                        <View style={styles.avatarPlaceholder}>
                            <MaterialCommunityIcons name="account" size={48} color={colors.textLight} />
                        </View>
                    )}
                    <View style={styles.editPhotoBtn}>
                        <MaterialCommunityIcons name="camera" size={16} color={colors.white} />
                    </View>
                </TouchableOpacity>
                <Text style={styles.photoHint}>Appuyez pour changer la photo</Text>

                {/* Champs de base */}
                <Input label="Prénom *" value={form.prenom} onChangeText={(v) => update('prenom', v)} placeholder="Votre prénom" />
                <Input label="Nom *" value={form.nom} onChangeText={(v) => update('nom', v)} placeholder="Votre nom de famille" />
                <Input label="Téléphone" value={form.telephone} onChangeText={(v) => update('telephone', v)} placeholder="+221 7X XXX XX XX" keyboardType="phone-pad" icon="phone" />

                {/* Bio */}
                <Input
                    label="Bio / Description"
                    value={form.bio}
                    onChangeText={(v) => update('bio', v)}
                    placeholder="Présentez-vous en quelques mots... (expérience, spécialités, disponibilité)"
                    multiline
                    numberOfLines={4}
                    maxLength={300}
                    icon="text"
                />
                <Text style={styles.charCount}>{form.bio.length}/300</Text>

                {/* Compétences */}
                <Text style={styles.fieldLabel}>Compétences (max 10)</Text>
                <View style={styles.skillsContainer}>
                    {form.skills.map((skill) => (
                        <TouchableOpacity key={skill} style={styles.skillTag} onPress={() => removeSkill(skill)}>
                            <Text style={styles.skillTagText}>{skill}</Text>
                            <MaterialCommunityIcons name="close-circle" size={16} color={colors.primary} />
                        </TouchableOpacity>
                    ))}
                </View>
                {form.skills.length < 10 && (
                    <View style={styles.addSkillRow}>
                        <View style={styles.addSkillInput}>
                            <Input
                                placeholder="Ex: Plomberie, Cuisine, Couture..."
                                value={newSkill}
                                onChangeText={setNewSkill}
                                onSubmitEditing={addSkill}
                            />
                        </View>
                        <TouchableOpacity style={styles.addSkillBtn} onPress={addSkill}>
                            <MaterialCommunityIcons name="plus" size={22} color={colors.white} />
                        </TouchableOpacity>
                    </View>
                )}

                {/* Région */}
                <Text style={styles.fieldLabel}>Région</Text>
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
                <Input label="Ville / Quartier" value={form.ville} onChangeText={(v) => update('ville', v)} placeholder="Ex: Plateau, Parcelles..." />

                <Button title="Enregistrer les modifications" onPress={handleSave} loading={loading} icon="content-save" fullWidth style={{ marginTop: 8 }} />
            </ScrollView>
        </SafeAreaView>
    );
};

const getStyles = (colors, insets = { bottom: 0 }) => StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingHorizontal: 16, paddingVertical: 12,
        backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.divider,
    },
    backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
    headerTitle: { fontSize: 16, fontWeight: '700', color: colors.textPrimary },
    content: { padding: 16, paddingBottom: 60 },
    avatarContainer: { alignSelf: 'center', marginBottom: 4, position: 'relative' },
    avatar: { width: 96, height: 96, borderRadius: 48 },
    avatarPlaceholder: {
        width: 96, height: 96, borderRadius: 48,
        backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center',
        borderWidth: 2, borderColor: colors.border,
    },
    editPhotoBtn: {
        position: 'absolute', bottom: 0, right: 0,
        backgroundColor: colors.primary, width: 30, height: 30,
        borderRadius: 15, alignItems: 'center', justifyContent: 'center',
        borderWidth: 2, borderColor: colors.white,
    },
    photoHint: { fontSize: 12, color: colors.textLight, textAlign: 'center', marginBottom: 20 },
    fieldLabel: { fontSize: 14, fontWeight: '600', color: colors.textPrimary, marginBottom: 8 },
    regionChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1.5, borderColor: colors.border, marginRight: 8, backgroundColor: colors.white },
    regionChipSelected: { borderColor: colors.primary, backgroundColor: colors.primarySurface },
    regionChipText: { fontSize: 13, color: colors.textSecondary, fontWeight: '500' },
    regionChipTextSelected: { color: colors.primary, fontWeight: '700' },
    charCount: { fontSize: 11, color: colors.textLight, textAlign: 'right', marginTop: -8, marginBottom: 12 },
    skillsContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
    skillTag: {
        flexDirection: 'row', alignItems: 'center', gap: 6,
        backgroundColor: colors.primarySurface, paddingHorizontal: 12,
        paddingVertical: 7, borderRadius: 20,
    },
    skillTagText: { fontSize: 13, fontWeight: '600', color: colors.primary },
    addSkillRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginBottom: 16 },
    addSkillInput: { flex: 1 },
    addSkillBtn: {
        width: 44, height: 44, borderRadius: 12,
        backgroundColor: colors.primary, alignItems: 'center',
        justifyContent: 'center', marginTop: 24,
    },
});

export default EditProfileScreen;
