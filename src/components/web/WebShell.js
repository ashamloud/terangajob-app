// =====================================================
// WebShell — TerangaJob PC (Style LinkedIn Premium)
// Layout 3 colonnes, NavBar fixe, Widgets latéraux
// =====================================================

import React, { useState } from 'react';
import {
    View,
    StyleSheet,
    useWindowDimensions,
    TouchableOpacity,
    Text,
    ScrollView,
    Image,
    Platform,
    Linking,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import Avatar from '../ui/Avatar';

const APK_URL = 'https://github.com/ashamloud/tj-apk/raw/main/TerangaJob.apk';

// ─── Valeurs de design identiques à LinkedIn ───────────
const NAV_HEIGHT = 52;
const MAX_WIDTH  = 1136;
const SIDEBAR_L  = 225;
const SIDEBAR_R  = 300;
const FEED_W     = 552;
const GAP        = 24;

const WebShell = ({ children, activeRoute, onNavigate }) => {
    const { width }    = useWindowDimensions();
    const { userData } = useAuth();
    const { colors, isDark }   = useTheme();
    const [searchFocused, setSearchFocused] = useState(false);

    const isDesktop = width > 1060;
    const isTablet  = width > 768 && width <= 1060;

    // If not in a web browser or small window → render native shell
    if (Platform.OS !== 'web' || width <= 768) {
        return <>{children}</>;
    }

    const navigate = (route) => {
        if (onNavigate) onNavigate(route);
    };

    const navItems = [
        { key: 'Home',          icon: 'home-outline',         activeIcon: 'home',              label: 'Accueil'      },
        { key: 'Search',        icon: 'magnify',               activeIcon: 'magnify',            label: 'Rechercher'   },
        { key: 'Messages',      icon: 'message-outline',       activeIcon: 'message-text',       label: 'Messages'     },
        { key: 'Notifications', icon: 'bell-outline',          activeIcon: 'bell',               label: 'Notifications'},
        { key: 'Profile',       icon: 'account-outline',       activeIcon: 'account',            label: 'Moi'          },
    ];

    const BG        = isDark ? '#111318' : '#F3F4F8';
    const CARD_BG   = isDark ? '#1E2128' : '#FFFFFF';
    const BORDER    = isDark ? '#2C3038' : '#E3E6EA';
    const TEXT      = isDark ? '#ECF0F1' : '#1C2331';
    const MUTED     = isDark ? '#839192' : '#6B7280';
    const PRIMARY   = '#1B4F72';
    const PRIMARY_L = '#D4E2EF';

    return (
        <View style={{ flex: 1, backgroundColor: BG }}>
            {/* ────────────────── TOP NAV BAR ────────────────── */}
            <View style={[S.topNav, {
                backgroundColor: CARD_BG,
                borderBottomColor: BORDER,
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 1 },
                shadowOpacity: isDark ? 0.3 : 0.08,
                shadowRadius: 4,
            }]}>
                <View style={[S.navInner, { maxWidth: MAX_WIDTH }]}>

                    {/* Logo + Search */}
                    <View style={S.navLeft}>
                        <Image
                            source={require('../../../assets/icon.png')}
                            style={S.logo}
                            resizeMode="contain"
                        />
                        <Text style={[S.logoText, { color: PRIMARY }]}>Teranga<Text style={{ color: colors.warning || '#F39C12' }}>Job</Text></Text>

                        <View style={[S.searchWrap, {
                            backgroundColor: isDark ? '#252830' : '#EEF3F7',
                            borderColor: searchFocused ? PRIMARY : 'transparent',
                            borderWidth: 1.5,
                        }]}>
                            <MaterialCommunityIcons name="magnify" size={18} color={MUTED} />
                            <Text style={[S.searchPlaceholder, { color: MUTED }]}>Rechercher des tâches, prestataires…</Text>
                        </View>
                    </View>

                    {/* Nav Items */}
                    <View style={S.navItems}>
                        {navItems.map(item => {
                            const active = activeRoute === item.key;
                            return (
                                <TouchableOpacity
                                    key={item.key}
                                    style={[S.navBtn, active && { borderBottomColor: PRIMARY, borderBottomWidth: 2 }]}
                                    onPress={() => navigate(item.key)}
                                    activeOpacity={0.75}
                                >
                                    <MaterialCommunityIcons
                                        name={active ? item.activeIcon : item.icon}
                                        size={22}
                                        color={active ? PRIMARY : MUTED}
                                    />
                                    <Text style={[S.navBtnLabel, { color: active ? PRIMARY : MUTED, fontWeight: active ? '700' : '400' }]}>
                                        {item.label}
                                    </Text>
                                </TouchableOpacity>
                            );
                        })}

                        {/* Separator */}
                        <View style={[S.navDivider, { backgroundColor: BORDER }]} />

                        {/* Download APK Button */}
                        <TouchableOpacity
                            style={[S.downloadBtn, { backgroundColor: PRIMARY }]}
                            onPress={() => Linking.openURL(APK_URL)}
                            activeOpacity={0.85}
                        >
                            <MaterialCommunityIcons name="android" size={16} color="#FFF" />
                            <Text style={S.downloadBtnText}>Appli Android</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>

            {/* ────────────────── MAIN CONTENT ────────────────── */}
            <ScrollView
                contentContainerStyle={[S.scroll, { paddingTop: NAV_HEIGHT + 24 }]}
                showsVerticalScrollIndicator={false}
            >
                <View style={[S.layout, { maxWidth: MAX_WIDTH }]}>

                    {/* ── LEFT SIDEBAR ─────────────────────────────── */}
                    {isDesktop && (
                        <View style={{ width: SIDEBAR_L, marginRight: GAP }}>
                            {/* Profile Card */}
                            <View style={[S.card, { backgroundColor: CARD_BG, borderColor: BORDER, marginBottom: 12 }]}>
                                {/* Banner */}
                                <View style={[S.banner, { background: `linear-gradient(135deg, ${PRIMARY} 0%, #2E86C1 100%)`, backgroundColor: PRIMARY }]} />
                                {/* Avatar */}
                                <View style={[S.avatarRing, { borderColor: CARD_BG }]}>
                                    <Avatar size={72} source={userData?.profileImage} name={userData?.firstName || 'U'} />
                                </View>
                                <View style={S.profileBody}>
                                    <Text style={[S.profileName, { color: TEXT }]} numberOfLines={1}>
                                        {userData?.firstName || ''} {userData?.lastName || ''}
                                    </Text>
                                    <Text style={[S.profileRole, { color: MUTED }]} numberOfLines={1}>
                                        {userData?.isVerified ? '✓ Prestataire Vérifié' : 'Membre TerangaJob'}
                                    </Text>
                                </View>
                                <View style={[S.sep, { backgroundColor: BORDER }]} />

                                {/* Stats */}
                                <View style={S.statRow}>
                                    <Text style={[S.statLabel, { color: MUTED }]}>Solde Wallet</Text>
                                    <Text style={[S.statValue, { color: PRIMARY }]}>
                                        {(userData?.walletBalance || 0).toLocaleString()} FCFA
                                    </Text>
                                </View>
                                <View style={[S.sep, { backgroundColor: BORDER }]} />

                                {/* Quick actions */}
                                <View style={{ padding: 12 }}>
                                    {[
                                        { icon: 'wallet-plus-outline',   label: 'Recharger',      route: 'Profile', color: PRIMARY },
                                        { icon: 'bank-transfer-out',     label: 'Retirer',         route: 'Profile', color: colors.success || '#27AE60' },
                                        { icon: 'clipboard-list-outline',label: 'Mes Tâches',     route: 'MyTasks', color: colors.warning || '#F39C12' },
                                    ].map(a => (
                                        <TouchableOpacity key={a.label} style={S.quickAction} onPress={() => navigate(a.route)} activeOpacity={0.7}>
                                            <View style={[S.qaIcon, { backgroundColor: a.color + '18' }]}>
                                                <MaterialCommunityIcons name={a.icon} size={18} color={a.color} />
                                            </View>
                                            <Text style={[S.qaLabel, { color: TEXT }]}>{a.label}</Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            </View>
                        </View>
                    )}

                    {/* ── CENTRAL FEED ─────────────────────────────── */}
                    <View style={{ flex: 1, maxWidth: isDesktop ? FEED_W : '100%', minWidth: 0 }}>
                        {/* Publish CTA */}
                        <TouchableOpacity
                            style={[S.publishCard, { backgroundColor: CARD_BG, borderColor: BORDER }]}
                            onPress={() => navigate('CreateTask')}
                            activeOpacity={0.85}
                        >
                            <Avatar size={38} source={userData?.profileImage} name={userData?.firstName || 'U'} />
                            <View style={[S.publishInput, { backgroundColor: isDark ? '#252830' : '#F3F4F8', borderColor: isDark ? '#3A3D48' : '#D5D8DC' }]}>
                                <Text style={[S.publishPlaceholder, { color: MUTED }]}>Publiez une nouvelle tâche…</Text>
                            </View>
                        </TouchableOpacity>

                        {/* The actual screen content (HomeScreen, etc.) */}
                        <View style={S.feedContent}>
                            {children}
                        </View>
                    </View>

                    {/* ── RIGHT SIDEBAR ─────────────────────────────── */}
                    {(isDesktop || isTablet) && (
                        <View style={{ width: isDesktop ? SIDEBAR_R : 260, marginLeft: GAP }}>
                            {/* Download Widget */}
                            <View style={[S.card, { backgroundColor: PRIMARY, borderColor: PRIMARY, marginBottom: 12, padding: 16 }]}>
                                <MaterialCommunityIcons name="android" size={28} color="#FFF" style={{ marginBottom: 8 }} />
                                <Text style={{ color: '#FFF', fontWeight: '700', fontSize: 14, marginBottom: 4 }}>
                                    Téléchargez l'application
                                </Text>
                                <Text style={{ color: 'rgba(255,255,255,0.75)', fontSize: 12, marginBottom: 12, lineHeight: 18 }}>
                                    Profitez de toutes les fonctionnalités sur votre Android.
                                </Text>
                                <TouchableOpacity
                                    style={S.dlButtonFull}
                                    onPress={() => Linking.openURL(APK_URL)}
                                    activeOpacity={0.85}
                                >
                                    <MaterialCommunityIcons name="download" size={16} color={PRIMARY} />
                                    <Text style={[S.dlButtonText, { color: PRIMARY }]}>Télécharger l'APK</Text>
                                </TouchableOpacity>
                            </View>

                            {/* Market Widget */}
                            <View style={[S.card, { backgroundColor: CARD_BG, borderColor: BORDER, padding: 16, marginBottom: 12 }]}>
                                <Text style={[S.widgetHeader, { color: TEXT }]}>À la une sur TerangaJob</Text>
                                {[
                                    { icon: 'hammer-wrench',          label: 'Plomberie & Réparations',   count: '142 offres', color: '#E74C3C' },
                                    { icon: 'laptop',                  label: 'Développement Web',          count: '98 offres',  color: '#2E86C1' },
                                    { icon: 'broom',                   label: 'Ménage & Entretien',         count: '76 offres',  color: '#27AE60' },
                                    { icon: 'truck-delivery-outline',  label: 'Livraison & Transport',      count: '54 offres',  color: '#F39C12' },
                                ].map(t => (
                                    <TouchableOpacity key={t.label} style={S.trendRow} onPress={() => navigate('Search')}>
                                        <View style={[S.trendIcon, { backgroundColor: t.color + '15' }]}>
                                            <MaterialCommunityIcons name={t.icon} size={16} color={t.color} />
                                        </View>
                                        <View style={{ flex: 1 }}>
                                            <Text style={[S.trendLabel, { color: TEXT }]}>{t.label}</Text>
                                            <Text style={{ color: MUTED, fontSize: 11 }}>{t.count}</Text>
                                        </View>
                                        <MaterialCommunityIcons name="chevron-right" size={16} color={MUTED} />
                                    </TouchableOpacity>
                                ))}
                            </View>

                            {/* Help Widget */}
                            <View style={[S.card, { backgroundColor: CARD_BG, borderColor: BORDER, padding: 16 }]}>
                                <Text style={[S.widgetHeader, { color: TEXT }]}>Ressources</Text>
                                {[
                                    { icon: 'shield-check-outline', label: 'Sécurité & Confiance', color: PRIMARY },
                                    { icon: 'cash-multiple',         label: 'Comment Retirer',        color: colors.success || '#27AE60' },
                                    { icon: 'help-circle-outline',   label: "Centre d'aide",          color: colors.warning || '#F39C12' },
                                ].map(r => (
                                    <TouchableOpacity key={r.label} style={S.resourceRow}>
                                        <MaterialCommunityIcons name={r.icon} size={16} color={r.color} />
                                        <Text style={[S.resourceLabel, { color: TEXT }]}>{r.label}</Text>
                                    </TouchableOpacity>
                                ))}
                                <Text style={{ color: MUTED, fontSize: 11, marginTop: 12, textAlign: 'center' }}>
                                    © 2025 TerangaJob · Mentions légales
                                </Text>
                            </View>
                        </View>
                    )}
                </View>
            </ScrollView>
        </View>
    );
};

const S = StyleSheet.create({
    // ── Top Nav ──────────────────────────────────────
    topNav: {
        position: 'fixed',
        top: 0, left: 0, right: 0,
        height: NAV_HEIGHT,
        zIndex: 9999,
        justifyContent: 'center',
        borderBottomWidth: 1,
        elevation: 4,
    },
    navInner: {
        width: '100%',
        alignSelf: 'center',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
    },
    navLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
        gap: 10,
    },
    logo: { width: 32, height: 32, borderRadius: 6 },
    logoText: { fontWeight: '800', fontSize: 17, letterSpacing: 0.3 },
    searchWrap: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 7,
        borderRadius: 6,
        width: 300,
        gap: 6,
    },
    searchPlaceholder: { fontSize: 13 },
    navItems: {
        flexDirection: 'row',
        alignItems: 'center',
        height: NAV_HEIGHT,
        gap: 4,
    },
    navBtn: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 14,
        height: NAV_HEIGHT,
        borderBottomWidth: 2,
        borderBottomColor: 'transparent',
        gap: 2,
    },
    navBtnLabel: { fontSize: 11 },
    navDivider: { width: 1, height: 28, marginHorizontal: 8 },
    downloadBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 20,
    },
    downloadBtnText: { color: '#FFF', fontSize: 13, fontWeight: '700' },

    // ── Layout ───────────────────────────────────────
    scroll: { paddingBottom: 48 },
    layout: {
        width: '100%',
        alignSelf: 'center',
        flexDirection: 'row',
        justifyContent: 'center',
        paddingHorizontal: 16,
    },

    // ── Cards ─────────────────────────────────────────
    card: {
        borderRadius: 10,
        borderWidth: 1,
        overflow: 'hidden',
        // subtle elevation on web
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.06,
        shadowRadius: 4,
    },

    // ── Profile Sidebar ─────────────────────────────
    banner: { height: 56 },
    avatarRing: {
        alignSelf: 'center',
        marginTop: -38,
        borderWidth: 3,
        borderRadius: 40,
    },
    profileBody: { alignItems: 'center', padding: 12, paddingTop: 8 },
    profileName: { fontSize: 15, fontWeight: '700' },
    profileRole: { fontSize: 12, marginTop: 2 },
    sep: { height: 1 },
    statRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 14,
        paddingVertical: 10,
    },
    statLabel: { fontSize: 12 },
    statValue: { fontSize: 13, fontWeight: '700' },
    quickAction: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 7,
        gap: 10,
    },
    qaIcon: { width: 34, height: 34, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
    qaLabel: { fontSize: 13, fontWeight: '500' },

    // ── Publish CTA ─────────────────────────────────
    publishCard: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        borderRadius: 10,
        borderWidth: 1,
        marginBottom: 12,
        gap: 10,
    },
    publishInput: {
        flex: 1,
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 24,
        borderWidth: 1,
    },
    publishPlaceholder: { fontSize: 14 },

    // ── Feed ─────────────────────────────────────────
    feedContent: { flex: 1 },

    // ── Right Sidebar ────────────────────────────────
    dlButtonFull: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#FFF',
        borderRadius: 6,
        paddingVertical: 9,
        gap: 6,
    },
    dlButtonText: { fontWeight: '700', fontSize: 13 },
    widgetHeader: { fontSize: 15, fontWeight: '700', marginBottom: 14 },
    trendRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 7,
        gap: 10,
    },
    trendIcon: { width: 32, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
    trendLabel: { fontSize: 13, fontWeight: '500' },
    resourceRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 8,
        gap: 8,
    },
    resourceLabel: { fontSize: 13, fontWeight: '500' },
});

export default WebShell;
