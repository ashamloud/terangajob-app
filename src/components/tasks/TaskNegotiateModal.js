import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Modal,
    TextInput,
    TouchableOpacity,
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    TouchableWithoutFeedback,
    Keyboard
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';

const TaskNegotiateModal = ({
    visible,
    onClose,
    onConfirm,
    candidateName,
    isLoading,
    insets
}) => {
    const { colors } = useTheme();
    const [price, setPrice] = useState('');

    const handleConfirm = () => {
        const numericPrice = parseFloat(price);
        if (!price || isNaN(numericPrice) || numericPrice <= 0) {
            return;
        }
        onConfirm(numericPrice);
    };

    return (
        <Modal visible={visible} transparent animationType="fade">
            <TouchableWithoutFeedback onPress={onClose}>
                <KeyboardAvoidingView
                    style={[styles.modalOverlay, { backgroundColor: colors.overlay }]}
                    behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                >
                    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
                        <View style={[styles.modalContent, {
                            backgroundColor: colors.card,
                            paddingBottom: Math.max(insets.bottom, 24) + 12
                        }]}>
                            <View style={styles.header}>
                                <View style={[styles.iconContainer, { backgroundColor: colors.primary + '15' }]}>
                                    <MaterialCommunityIcons name="handshake" size={28} color={colors.primary} />
                                </View>
                                <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Prix convenu</Text>
                                <Text style={[styles.modalSubtitle, { color: colors.textSecondary }]}>
                                    Entrez le montant brut négocié avec {candidateName}.
                                    {"\n"}Le prestataire recevra ce montant moins 1% de commission TerangaJob.
                                </Text>
                            </View>

                            <View style={[styles.inputContainer, { backgroundColor: colors.background }]}>
                                <TextInput
                                    style={[styles.modalInput, { color: colors.textPrimary }]}
                                    placeholder="Montant en FCFA"
                                    placeholderTextColor={colors.textLight}
                                    keyboardType="numeric"
                                    value={price}
                                    onChangeText={setPrice}
                                    autoFocus
                                />
                                <Text style={[styles.currency, { color: colors.textLight }]}>FCFA</Text>
                            </View>

                            <View style={styles.modalButtons}>
                                <TouchableOpacity
                                    style={[styles.modalCancelBtn, { borderColor: colors.divider }]}
                                    onPress={onClose}
                                >
                                    <Text style={[styles.modalCancelBtnText, { color: colors.textSecondary }]}>Annuler</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[
                                        styles.submitBtn,
                                        { backgroundColor: colors.primary },
                                        (!price || isNaN(parseFloat(price))) && { opacity: 0.5 }
                                    ]}
                                    onPress={handleConfirm}
                                    disabled={isLoading || !price || isNaN(parseFloat(price))}
                                >
                                    {isLoading
                                        ? <ActivityIndicator size="small" color="#FFFFFF" />
                                        : <Text style={styles.submitBtnText}>Confirmer</Text>
                                    }
                                </TouchableOpacity>
                            </View>
                        </View>
                    </TouchableWithoutFeedback>
                </KeyboardAvoidingView>
            </TouchableWithoutFeedback>
        </Modal>
    );
};

const styles = StyleSheet.create({
    modalOverlay: {
        flex: 1,
        justifyContent: 'center',
        padding: 24
    },
    modalContent: {
        borderRadius: 24,
        padding: 24,
        width: '100%',
    },
    header: {
        alignItems: 'center',
        marginBottom: 24,
    },
    iconContainer: {
        width: 60,
        height: 60,
        borderRadius: 30,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 16,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: '800',
        marginBottom: 8,
        textAlign: 'center'
    },
    modalSubtitle: {
        fontSize: 14,
        textAlign: 'center',
        lineHeight: 20,
        paddingHorizontal: 20
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 16,
        paddingHorizontal: 16,
        height: 56,
        marginBottom: 24,
    },
    modalInput: {
        flex: 1,
        fontSize: 18,
        fontWeight: '700',
    },
    currency: {
        fontSize: 14,
        fontWeight: '600',
        marginLeft: 8
    },
    modalButtons: {
        flexDirection: 'row',
        gap: 12
    },
    modalCancelBtn: {
        flex: 1,
        paddingVertical: 14,
        borderRadius: 12,
        borderWidth: 1,
        alignItems: 'center'
    },
    modalCancelBtnText: {
        fontSize: 14,
        fontWeight: '600'
    },
    submitBtn: {
        flex: 2,
        paddingVertical: 14,
        borderRadius: 12,
        alignItems: 'center'
    },
    submitBtnText: {
        fontSize: 14,
        fontWeight: '700',
        color: '#FFFFFF'
    },
});

export default TaskNegotiateModal;
