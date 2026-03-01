import React from 'react';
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
    ScrollView
} from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';

const TaskApplyModal = ({
    visible,
    onClose,
    message,
    onMessageChange,
    onApply,
    applying,
    insets
}) => {
    const { colors } = useTheme();

    return (
        <Modal visible={visible} transparent animationType="slide">
            <KeyboardAvoidingView
                style={[styles.modalOverlay, { backgroundColor: colors.overlay }]}
                behavior={Platform.OS === 'ios' ? 'padding' : 'padding'}
            >
                <View style={[styles.modalContent, {
                    backgroundColor: colors.white,
                    paddingBottom: Math.max(insets.bottom, 36) + 12
                }]}>
                    <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                        <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Envoyer une candidature</Text>
                        <TextInput
                            style={[styles.modalInput, { backgroundColor: colors.background, color: colors.textPrimary }]}
                            placeholder="Présentez-vous et expliquez pourquoi vous êtes le bon choix..."
                            placeholderTextColor={colors.textLight}
                            multiline
                            numberOfLines={5}
                            value={message}
                            onChangeText={onMessageChange}
                            textAlignVertical="top"
                        />
                        <View style={styles.modalButtons}>
                            <TouchableOpacity
                                style={[styles.modalCancelBtn, { borderColor: colors.border }]}
                                onPress={onClose}
                            >
                                <Text style={[styles.modalCancelBtnText, { color: colors.textSecondary }]}>Annuler</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.submitBtn, { backgroundColor: colors.primary }]}
                                onPress={onApply}
                                disabled={applying}
                            >
                                {applying
                                    ? <ActivityIndicator size="small" color="#FFFFFF" />
                                    : <Text style={styles.submitBtnText}>Envoyer</Text>
                                }
                            </TouchableOpacity>
                        </View>
                    </ScrollView>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
};

const styles = StyleSheet.create({
    modalOverlay: {
        flex: 1,
        justifyContent: 'flex-end'
    },
    modalContent: {
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: 24,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: '800',
        marginBottom: 16
    },
    modalInput: {
        borderRadius: 12,
        padding: 14,
        fontSize: 14,
        minHeight: 100,
        marginBottom: 16,
    },
    modalButtons: {
        flexDirection: 'row',
        gap: 12
    },
    modalCancelBtn: {
        flex: 1,
        paddingVertical: 14,
        borderRadius: 12,
        borderWidth: 1.5,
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

export default TaskApplyModal;
