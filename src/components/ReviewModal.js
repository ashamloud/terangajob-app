// ===========================================
// ReviewModal.js — TerangaJob
// Modal de notation après complétion d'une tâche
// ===========================================

import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Modal,
    TextInput,
    TouchableOpacity,
    Alert,
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../contexts/ThemeContext';
import Rating from './ui/Rating';
import { createReview } from '../services/reviewService';
import { useAuth } from '../contexts/AuthContext';

const ReviewModal = ({
    visible,
    onClose,
    taskId,
    reviewerId,
    reviewerName = '',
    reviewerPhotoURL = '',
    targetId,
    targetName = 'l\'utilisateur',
}) => {
    const { userData } = useAuth();
    const { colors } = useTheme();
    const insets = useSafeAreaInsets();
    const [rating, setRating] = useState(0);
    const [comment, setComment] = useState('');
    const [loading, setLoading] = useState(false);
    const styles = getStyles(colors);

    // Debug
    useEffect(() => {
        if (visible) {
            console.log('[ReviewModal] Props reçues:', { taskId, reviewerId, targetId, targetName });
        }
    }, [visible]);

    const handleSubmit = async () => {
        if (rating === 0) {
            Alert.alert('Attention', 'Veuillez donner une note (1 à 5 étoiles).');
            return;
        }

        if (!taskId || !reviewerId || !targetId) {
            const missing = [];
            if (!taskId) missing.push(`taskId (actuel: ${taskId})`);
            if (!reviewerId) missing.push(`reviewerId (actuel: ${reviewerId})`);
            if (!targetId) missing.push(`targetId (actuel: ${targetId})`);

            Alert.alert('Erreur', `Impossible d'enregistrer l'avis :\n${missing.join('\n')}`);
            console.error('Validation ReviewModal échouée:', { taskId, reviewerId, targetId });
            return;
        }

        setLoading(true);

        // On utilise les données de l'auth par défaut si les props sont vides
        const finalReviewerName = reviewerName || (userData ? `${userData.prenom} ${userData.nom}`.trim() : 'Utilisateur');
        const finalReviewerPhotoURL = reviewerPhotoURL || userData?.photoURL || '';

        const result = await createReview(
            taskId,
            reviewerId,
            targetId,
            rating,
            comment.trim(),
            finalReviewerName,
            finalReviewerPhotoURL
        );
        setLoading(false);

        if (result.success) {
            Alert.alert('Merci ! 🎉', 'Votre avis a été enregistré.', [
                { text: 'OK', onPress: () => { resetAndClose(); } },
            ]);
        } else {
            Alert.alert('Erreur', result.error);
        }
    };

    const resetAndClose = () => {
        setRating(0);
        setComment('');
        onClose();
    };

    return (
        <Modal visible={visible} transparent animationType="slide">
            <KeyboardAvoidingView
                style={styles.overlay}
                behavior={Platform.OS === 'ios' ? 'padding' : 'padding'}
            >
                <View style={[styles.content, { paddingBottom: Math.max(insets.bottom, 24) + 12 }]}>
                    <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                        {/* Header */}
                        <View style={styles.header}>
                            <Text style={styles.title}>Laisser un avis</Text>
                            <TouchableOpacity onPress={resetAndClose}>
                                <MaterialCommunityIcons name="close" size={24} color={colors.textSecondary} />
                            </TouchableOpacity>
                        </View>

                        {/* Cible */}
                        <Text style={styles.subtitle}>
                            Comment évaluez-vous {targetName} ?
                        </Text>

                        {/* Étoiles */}
                        <View style={styles.ratingContainer}>
                            <Rating
                                value={rating}
                                size={36}
                                editable
                                onChange={setRating}
                            />
                            <Text style={styles.ratingLabel}>
                                {rating === 0 ? 'Appuyez pour noter' :
                                    rating <= 2 ? 'Peut mieux faire' :
                                        rating <= 3 ? 'Correct' :
                                            rating <= 4 ? 'Très bien' : 'Excellent !'}
                            </Text>
                        </View>

                        {/* Commentaire */}
                        <TextInput
                            style={styles.commentInput}
                            placeholder="Ajoutez un commentaire (optionnel)..."
                            placeholderTextColor={colors.textLight}
                            value={comment}
                            onChangeText={setComment}
                            multiline
                            numberOfLines={3}
                            maxLength={300}
                            textAlignVertical="top"
                        />
                        <Text style={styles.charCount}>{comment.length}/300</Text>

                        {/* Boutons */}
                        <View style={styles.actions}>
                            <TouchableOpacity style={styles.cancelBtn} onPress={resetAndClose}>
                                <Text style={styles.cancelText}>Annuler</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.submitBtn, rating === 0 && styles.submitBtnDisabled]}
                                onPress={handleSubmit}
                                disabled={loading || rating === 0}
                            >
                                {loading ? (
                                    <ActivityIndicator size="small" color={colors.white} />
                                ) : (
                                    <>
                                        <MaterialCommunityIcons name="check" size={18} color={colors.white} />
                                        <Text style={styles.submitText}>Envoyer</Text>
                                    </>
                                )}
                            </TouchableOpacity>
                        </View>
                    </ScrollView>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
};

const getStyles = (colors) => StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: colors.overlay,
        justifyContent: 'flex-end',
    },
    content: {
        backgroundColor: colors.white,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: 24,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 4,
    },
    title: {
        fontSize: 20,
        fontWeight: '800',
        color: colors.textPrimary,
    },
    subtitle: {
        fontSize: 14,
        color: colors.textSecondary,
        marginBottom: 20,
    },
    ratingContainer: {
        alignItems: 'center',
        marginBottom: 20,
    },
    ratingLabel: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.primary,
        marginTop: 8,
    },
    commentInput: {
        backgroundColor: colors.background,
        borderRadius: 12,
        padding: 14,
        fontSize: 15,
        color: colors.textPrimary,
        minHeight: 80,
        borderWidth: 1,
        borderColor: colors.border,
    },
    charCount: {
        fontSize: 11,
        color: colors.textLight,
        textAlign: 'right',
        marginTop: 4,
        marginBottom: 16,
    },
    actions: {
        flexDirection: 'row',
        gap: 12,
    },
    cancelBtn: {
        flex: 1,
        paddingVertical: 14,
        borderRadius: 12,
        borderWidth: 1.5,
        borderColor: colors.border,
        alignItems: 'center',
    },
    cancelText: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.textSecondary,
    },
    submitBtn: {
        flex: 2,
        paddingVertical: 14,
        borderRadius: 12,
        backgroundColor: colors.primary,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
    },
    submitBtnDisabled: {
        backgroundColor: colors.textLight,
    },
    submitText: {
        fontSize: 14,
        fontWeight: '700',
        color: colors.white,
    },
});

export default ReviewModal;
