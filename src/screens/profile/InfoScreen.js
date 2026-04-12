// ===========================================
// InfoScreen.js — TerangaJob
// Écran d'information générique (CGU, Confidentialité, Aide, À propos, Comment ça marche, Nous soutenir)
// ===========================================

import React from 'react';
import {
    View, Text, StyleSheet, ScrollView, TouchableOpacity, Linking, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';

const INFO_CONTENT = {
    about: {
        title: 'À propos de TerangaJob',
        icon: 'information-outline',
        sections: [
            {
                title: 'Notre Mission',
                content: 'TerangaJob est la première marketplace de services au Sénégal. Notre mission est de connecter les demandeurs de services avec les meilleurs prestataires locaux, en toute confiance et transparence.',
            },
            {
                title: 'Comment ça marche ?',
                content: '1. Publiez une tâche décrivant votre besoin\n2. Recevez des candidatures de prestataires qualifiés\n3. Choisissez le meilleur profil\n4. Payez en toute sécurité via notre portefeuille',
            },
            {
                title: 'Nos Valeurs',
                content: '🤝 Teranga (Hospitalité) — Nous croyons en la confiance mutuelle\n⭐ Qualité — Des prestataires vérifiés et notés\n🔒 Sécurité — Paiements sécurisés et données protégées\n🌍 Local — Fait au Sénégal, pour le Sénégal',
            },
            {
                title: 'Version',
                content: 'TerangaJob v1.0.0\n© 2025 TerangaJob. Tous droits réservés.',
            },
        ],
    },
    howto: {
        title: 'Comment fonctionne TerangaJob',
        icon: 'help-circle-outline',
        sections: [
            {
                title: '📱 1. Créez votre compte',
                content: 'Inscrivez-vous avec votre email ou numéro de téléphone. Complétez votre profil avec une photo et vos informations. Faites vérifier votre identité pour gagner la confiance des autres utilisateurs.',
            },
            {
                title: '📝 2. Publiez ou trouvez une tâche',
                content: 'Vous êtes client ? Publiez une tâche avec un titre, une description et un budget. Les prestataires qualifiés de votre région recevront votre annonce.\n\nVous êtes prestataire ? Parcourez les tâches disponibles et postulez à celles qui correspondent à vos compétences.',
            },
            {
                title: '💬 3. Communiquez et négociez',
                content: 'Échangez avec les candidats par messagerie intégrée (texte et vocal). Discutez des détails, du prix et des délais avant de valider.',
            },
            {
                title: '💰 4. Portefeuille et paiements',
                content: 'Rechargez votre portefeuille via Wave, Orange Money ou Free Money. Le montant de la tâche est bloqué en escrow (garanti) jusqu\'à la fin de la mission.\n\n⚠️ Vous devez avoir un solde suffisant pour publier une tâche.',
            },
            {
                title: '✅ 5. Confirmation et paiement',
                content: 'Une fois la tâche terminée, le client ET le prestataire confirment la fin de la mission. Les fonds sont alors libérés vers le prestataire.\n\nLes paiements de tâches sont 100% gratuits — aucune commission prélevée sur les tâches réalisées.',
            },
            {
                title: '💸 6. Retraits',
                content: 'Retirez vos gains vers Wave, Orange Money, Free Money ou Expresso.\n\n• Minimum de retrait : 1 000 FCFA\n• Maximum de retrait : 200 000 FCFA\n• Frais de retrait : 5% (plafond 10 000 F)\n• Délai : Instantané ou sous 24h',
            },
            {
                title: '🎁 7. Parrainage',
                content: 'Partagez votre code de parrainage avec vos amis. Pour chaque ami inscrit avec votre code, vous gagnez 250 FCFA de bonus directement sur votre portefeuille !',
            },
            {
                title: '⭐ 8. Évaluations',
                content: 'Après chaque mission, évaluez votre expérience. Les meilleures notes permettent aux prestataires de monter en niveau et d\'être plus visibles.',
            },
        ],
    },
    donate: {
        title: 'Nous soutenir 💚',
        icon: 'heart-outline',
        sections: [
            {
                title: 'Soutenez TerangaJob',
                content: 'TerangaJob est une plateforme 100% gratuite pour les utilisateurs. Nous investissons tous nos efforts pour créer un outil utile au Sénégal.\n\nSi vous souhaitez nous soutenir, vous pouvez faire un don via Wave. Chaque contribution nous aide à améliorer l\'application et à servir plus de Sénégalais.',
            },
            {
                title: 'Faire un don via Wave',
                content: 'Envoyez votre soutien au numéro Wave : 78 305 55 20\n\nMerci infiniment pour votre générosité ! 🙏',
            },
            {
                title: 'Autre manière de nous aider',
                content: '⭐ Notez l\'app sur le Play Store / App Store\n📢 Parlez de TerangaJob à vos proches\n💬 Donnez-nous vos retours et suggestions',
            },
        ],
    },
    terms: {
        title: "Conditions d'utilisation",
        icon: 'file-document-outline',
        sections: [
            {
                title: '1. Acceptation des conditions',
                content: "En utilisant l'application TerangaJob, vous acceptez les présentes conditions d'utilisation. Si vous n'acceptez pas ces conditions, veuillez ne pas utiliser l'application.",
            },
            {
                title: '2. Inscription et compte',
                content: "Vous devez fournir des informations exactes lors de votre inscription. Vous êtes responsable de la confidentialité de vos identifiants de connexion. Tout usage de votre compte est sous votre responsabilité.",
            },
            {
                title: '3. Publication de tâches',
                content: "Les tâches publiées doivent être légales et conformes aux lois sénégalaises. TerangaJob se réserve le droit de supprimer tout contenu inapproprié. Les budgets indiqués doivent être réalistes et respectueux du travail demandé.",
            },
            {
                title: '4. Paiements',
                content: "Les paiements sont effectués via le portefeuille TerangaJob. Les tâches réalisées sont 100% gratuites (aucune commission). Des frais de retrait de 5% (plafonnés à 10 000 FCFA) s'appliquent lors du transfert vers Mobile Money. Les recharges minimum sont de 500 FCFA.",
            },
            {
                title: '5. Responsabilité',
                content: "TerangaJob agit comme intermédiaire entre demandeurs et prestataires. Nous ne sommes pas responsables de la qualité des services fournis. En cas de litige, notre équipe de support interviendra pour trouver une solution équitable.",
            },
            {
                title: '6. Suspension de compte',
                content: "TerangaJob se réserve le droit de suspendre ou supprimer tout compte en cas de violation des présentes conditions, de fraude, ou de comportement inapproprié.",
            },
        ],
    },
    privacy: {
        title: 'Politique de confidentialité',
        icon: 'shield-lock-outline',
        sections: [
            {
                title: '1. Données collectées',
                content: "Nous collectons les données suivantes : nom, prénom, numéro de téléphone, email, localisation (région/ville), photo de profil, et documents d'identité pour la vérification.",
            },
            {
                title: '2. Utilisation des données',
                content: "Vos données sont utilisées pour :\n• Créer et gérer votre compte\n• Permettre la mise en relation entre utilisateurs\n• Vérifier votre identité\n• Améliorer nos services\n• Vous envoyer des notifications pertinentes",
            },
            {
                title: '3. Stockage et sécurité',
                content: "Vos données sont stockées de manière sécurisée sur les serveurs Firebase (Google Cloud). Les documents d'identité sont chiffrés et accessibles uniquement par notre équipe de vérification.",
            },
            {
                title: '4. Partage des données',
                content: "Nous ne vendons jamais vos données personnelles. Seules les informations publiques de votre profil (nom, photo, note, compétences) sont visibles par les autres utilisateurs.",
            },
            {
                title: '5. Vos droits',
                content: "Vous avez le droit de :\n• Accéder à vos données personnelles\n• Modifier ou supprimer vos informations\n• Demander la suppression de votre compte\n\nContactez-nous à : TerangaJob@yahoo.com",
            },
        ],
    },
    help: {
        title: "Centre d'aide",
        icon: 'help-circle-outline',
        sections: [
            {
                title: 'Comment publier une tâche ?',
                content: "Appuyez sur le bouton \"+\" en bas de l'écran, remplissez le formulaire avec le titre, la description, le budget et la catégorie de votre tâche, puis publiez.",
            },
            {
                title: 'Comment postuler à une tâche ?',
                content: "Trouvez une tâche qui vous intéresse depuis l'accueil ou la recherche, ouvrez-la et appuyez sur \"Postuler\". Ajoutez un message pour vous présenter au client.",
            },
            {
                title: 'Comment recharger mon portefeuille ?',
                content: "Allez dans votre Profil → Mon portefeuille → Recharger. Vous pouvez payer en toute sécurité via SenePay qui supporte Wave, Orange Money et Free Money.",
            },
            {
                title: 'Comment me faire vérifier ?',
                content: "Allez dans Profil → Vérification d'identité. Envoyez une photo recto/verso de votre CNI ou passeport, ainsi qu'un selfie. La vérification prend 24 à 48h.",
            },
            {
                title: 'J\'ai un problème avec un prestataire/client',
                content: "Vous pouvez signaler un utilisateur depuis son profil (bouton \"Signaler\") ou nous contacter directement. Notre équipe examinera votre signalement dans les plus brefs délais.",
            },
            {
                title: 'Nous contacter',
                content: "📧 Email : TerangaJob@yahoo.com\n📱 WhatsApp : +221 78 305 55 20\n\nNous répondons sous 24h ouvrées.",
            },
        ],
    },
};

const InfoScreen = ({ route, navigation }) => {
    const { type } = route.params || {};
    const { colors } = useTheme();
    const styles = getStyles(colors);
    const info = INFO_CONTENT[type] || INFO_CONTENT.about;

    const handleContact = () => {
        if (type === 'donate') {
            const waveUrl = 'https://pay.wave.com/m/M_sn_cop5B9UJYF8P/c/sn/';
            Linking.openURL(waveUrl).catch(() => {
                Alert.alert('Erreur', 'Impossible d\'ouvrir Wave. Envoyez votre soutien au 78 305 55 20.');
            });
        } else {
            Linking.openURL('mailto:TerangaJob@yahoo.com');
        }
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <MaterialCommunityIcons name="arrow-left" size={24} color={colors.textPrimary} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>{info.title}</Text>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                <View style={styles.iconContainer}>
                    <MaterialCommunityIcons name={info.icon} size={48} color={colors.primary} />
                </View>

                {info.sections.map((section, index) => (
                    <View key={index} style={styles.section}>
                        <Text style={styles.sectionTitle}>{section.title}</Text>
                        <Text style={styles.sectionContent}>{section.content}</Text>
                    </View>
                ))}

                {(type === 'help' || type === 'donate') && (
                    <TouchableOpacity
                        style={[styles.contactBtn, type === 'donate' && { backgroundColor: '#1BA0F6' }]}
                        onPress={handleContact}
                    >
                        <MaterialCommunityIcons
                            name={type === 'donate' ? 'heart' : 'email-outline'}
                            size={20}
                            color="#FFFFFF"
                        />
                        <Text style={styles.contactBtnText}>
                            {type === 'donate' ? 'Faire un don via Wave' : 'Envoyer un email'}
                        </Text>
                    </TouchableOpacity>
                )}

                {type === 'help' && (
                    <TouchableOpacity
                        style={[styles.contactBtn, { backgroundColor: '#25D366', marginTop: 10 }]}
                        onPress={() => Linking.openURL('https://wa.me/221783055520')}
                    >
                        <MaterialCommunityIcons name="whatsapp" size={20} color="#FFFFFF" />
                        <Text style={styles.contactBtnText}>Contacter par WhatsApp</Text>
                    </TouchableOpacity>
                )}

                <View style={{ height: 40 }} />
            </ScrollView>
        </SafeAreaView>
    );
};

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
    iconContainer: {
        alignItems: 'center', marginBottom: 24,
        backgroundColor: colors.primarySurface, width: 80, height: 80,
        borderRadius: 40, alignSelf: 'center',
        justifyContent: 'center',
    },
    section: {
        marginBottom: 20, backgroundColor: colors.white,
        borderRadius: 14, padding: 16,
        borderWidth: 1, borderColor: colors.divider,
    },
    sectionTitle: {
        fontSize: 15, fontWeight: '700', color: colors.textPrimary, marginBottom: 8,
    },
    sectionContent: {
        fontSize: 14, color: colors.textSecondary, lineHeight: 22,
    },
    contactBtn: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        gap: 8, backgroundColor: colors.primary, paddingVertical: 16,
        borderRadius: 14, marginTop: 8,
    },
    contactBtnText: { fontSize: 16, fontWeight: '700', color: '#FFFFFF' },
});

export default InfoScreen;
