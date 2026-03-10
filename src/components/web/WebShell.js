// =====================================================
// WebShell — TerangaJob PC (Style LinkedIn Premium)
// Layout PLEIN ÉCRAN, NavBar fixe, 3 colonnes fluides
// Navigation via global navigationRef
// =====================================================

import React from 'react';
import {
    View,
    StyleSheet,
    useWindowDimensions,
    TouchableOpacity,
    Text,
    Image,
    Platform,
    Linking,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { navigationRef } from '../../../App';
import Avatar from '../ui/Avatar';

const APK_URL = 'https://github.com/ashamloud/tj-apk/raw/main/TerangaJob.apk';
const NAV_H = 56;

const WebShell = ({ children }) => {
    const { width } = useWindowDimensions();
    const { userData } = useAuth();
    const { colors, isDark } = useTheme();

    const isDesktop = width > 1060;
    const isTablet  = width > 768 && !isDesktop;

    // On mobile: render children as-is (no shell)
    if (Platform.OS !== 'web' || width <= 768) {
        return <>{children}</>;
    }

    // ── Navigate using global ref ──────────────────────
    const navigate = (route, subScreen) => {
        if (!navigationRef.isReady()) return;
        try {
            const tabRoutes = ['Home', 'Search', 'CreateTask', 'Messages', 'Profile'];
            if (tabRoutes.includes(route)) {
                if (subScreen) {
                    // Navigate to a tab, then to a sub-screen inside it
                    navigationRef.navigate('MainTabs', { screen: route, params: { screen: subScreen } });
                } else {
                    navigationRef.navigate('MainTabs', { screen: route });
                }
            } else {
                navigationRef.navigate(route);
            }
        } catch (e) {
            console.warn('[WebShell] nav error:', e);
        }
    };

    // ── Design tokens ──────────────────────────────────
    const BG        = isDark ? '#0D0F14' : '#F0F2F5';
    const SURFACE   = isDark ? '#1A1D27' : '#FFFFFF';
    const BORDER    = isDark ? '#2D3348' : '#E3E6EA';
    const TEXT      = isDark ? '#F1F5F9' : '#1C2331';
    const MUTED     = isDark ? '#64748B' : '#6B7280';
    const PRIMARY   = colors.primary;
    const SECONDARY = isDark ? '#818CF8' : '#2E86C1';
    const SUCCESS   = colors.success;
    const WARN      = colors.warning;

    const navItems = [
        { key: 'Home',          icon: 'home-outline',     activeIcon: 'home',          label: 'Accueil' },
        { key: 'Search',        icon: 'magnify',           activeIcon: 'magnify',        label: 'Rechercher' },
        { key: 'Messages',      icon: 'message-outline',   activeIcon: 'message-text',   label: 'Messages' },
        { key: 'Notifications', icon: 'bell-outline',      activeIcon: 'bell',           label: 'Notifications' },
        { key: 'Profile',       icon: 'account-outline',   activeIcon: 'account',        label: 'Moi' },
    ];

    return (
        <View style={{ flex: 1, backgroundColor: BG }}>

            {/* ──────────── TOP NAV ──────────── */}
            <View style={[S.topNav, {
                backgroundColor: SURFACE,
                borderBottomColor: BORDER,
                shadowOpacity: isDark ? 0.3 : 0.07,
            }]}>
                <View style={S.navInner}>
                    {/* Logo + Search */}
                    <View style={S.navLeft}>
                        <Image source={require('../../../assets/icon.png')} style={S.logo} resizeMode="contain" />
                        <Text style={[S.brand, { color: PRIMARY }]}>
                            Teranga<Text style={{ color: WARN }}>Job</Text>
                        </Text>
                        <TouchableOpacity
                            style={[S.search, { backgroundColor: isDark ? '#252830' : '#EEF3F7' }]}
                            onPress={() => navigate('Search')}
                            activeOpacity={0.8}
                        >
                            <MaterialCommunityIcons name="magnify" size={17} color={MUTED} />
                            <Text style={[S.searchPH, { color: MUTED }]}>Rechercher des tâches, prestataires…</Text>
                        </TouchableOpacity>
                    </View>

                    {/* Nav + Download */}
                    <View style={S.navRight}>
                        {navItems.map(item => (
                            <TouchableOpacity
                                key={item.key}
                                style={S.navBtn}
                                onPress={() => navigate(item.key)}
                                activeOpacity={0.7}
                            >
                                <MaterialCommunityIcons
                                    name={item.icon}
                                    size={22}
                                    color={MUTED}
                                />
                                <Text style={[S.navLabel, { color: MUTED }]}>
                                    {item.label}
                                </Text>
                            </TouchableOpacity>
                        ))}

                        <View style={[S.sep, { backgroundColor: BORDER }]} />

                        {/* Download Button */}
                        <TouchableOpacity
                            style={[S.dlBtn, { backgroundColor: PRIMARY }]}
                            onPress={() => Linking.openURL(APK_URL)}
                            activeOpacity={0.85}
                        >
                            <MaterialCommunityIcons name="android" size={15} color="#FFF" />
                            <Text style={S.dlBtnTxt}>Appli Android</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>

            {/* ──────────── CONTENT ──────────── */}
            <View style={[S.contentArea, { paddingTop: NAV_H }]}>
                <View style={S.layout}>

                    {/* LEFT SIDEBAR */}
                    {isDesktop && (
                        <View style={S.sideL}>
                            {/* Profile Card */}
                            <View style={[S.card, { backgroundColor: SURFACE, borderColor: BORDER, marginBottom: 10 }]}>
                                <View style={[S.banner, { backgroundColor: PRIMARY }]} />
                                <View style={[S.avatarRing, { borderColor: SURFACE }]}>
                                    <Avatar size={68} photoURL={userData?.photoURL} firstName={userData?.prenom || 'U'} />
                                </View>
                                <View style={{ alignItems: 'center', paddingHorizontal: 14, paddingBottom: 0, paddingTop: 6 }}>
                                    <Text style={[S.pName, { color: TEXT }]}>{userData?.prenom} {userData?.nom}</Text>
                                    <Text style={[S.pRole, { color: MUTED }]}>
                                        {userData?.isVerified ? '✓ Vérifié' : 'Membre TerangaJob'}
                                    </Text>
                                </View>
                                <View style={[S.hr, { backgroundColor: BORDER, marginTop: 10, marginBottom: 0 }]} />
                                <View style={S.walletRow}>
                                    <Text style={[S.walletLabel, { color: MUTED }]}>Solde Wallet</Text>
                                    <Text style={[S.walletVal, { color: PRIMARY }]}>
                                        {(userData?.walletBalance || 0).toLocaleString()} FCFA
                                    </Text>
                                </View>
                                <View style={[S.hr, { backgroundColor: BORDER, marginBottom: 10 }]} />
                                {/* Quick links */}
                                {[
                                    { icon: 'wallet-plus-outline', label: 'Recharger',  color: PRIMARY,   screen: 'Deposit' },
                                    { icon: 'bank-transfer-out',   label: 'Retirer',    color: SUCCESS,   screen: 'Withdraw' },
                                    { icon: 'clipboard-list',      label: 'Mes Tâches', color: WARN,      route: 'MyTasks' },
                                    { icon: 'heart',               label: 'Favoris',    color: '#EF4444', route: 'Favorites' },
                                    { icon: 'account-group',       label: 'Parrainage', color: '#9B59B6', screen: 'Referral' },
                                ].map(a => (
                                    <TouchableOpacity key={a.label} style={S.quickLink} onPress={() => a.screen ? navigate('Profile', a.screen) : navigate(a.route)} activeOpacity={0.7}>
                                        <View style={[S.qIcon, { backgroundColor: a.color + '18' }]}>
                                            <MaterialCommunityIcons name={a.icon} size={17} color={a.color} />
                                        </View>
                                        <Text style={[S.qLabel, { color: TEXT }]}>{a.label}</Text>
                                    </TouchableOpacity>
                                ))}
                                <View style={{ height: 8 }} />
                            </View>
                        </View>
                    )}

                    {/* CENTRAL FEED — the actual navigator screens render here */}
                    <View style={S.feed}>
                        {/* Publish bar */}
                        <TouchableOpacity
                            style={[S.publishBar, { backgroundColor: SURFACE, borderColor: BORDER }]}
                            onPress={() => navigate('CreateTask')}
                            activeOpacity={0.85}
                        >
                            <Avatar size={40} photoURL={userData?.photoURL} firstName={userData?.prenom || 'U'} />
                            <View style={[S.publishInput, { backgroundColor: isDark ? '#252830' : '#F3F4F8', borderColor: isDark ? '#3A3D48' : '#D5D8DC' }]}>
                                <Text style={[S.publishPH, { color: MUTED }]}>Publiez une nouvelle tâche…</Text>
                                <MaterialCommunityIcons name="plus-circle" size={20} color={PRIMARY} />
                            </View>
                        </TouchableOpacity>

                        {/* Feed content (HomeScreen / SearchScreen / etc. with their own FlatList) */}
                        <View style={{ flex: 1 }}>
                            {children}
                        </View>
                    </View>

                    {/* RIGHT SIDEBAR */}
                    {(isDesktop || isTablet) && (
                        <View style={S.sideR}>
                            {/* Download widget */}
                            <View style={[S.card, { backgroundColor: PRIMARY, borderColor: PRIMARY, marginBottom: 10, padding: 16 }]}>
                                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8, gap: 8 }}>
                                    <MaterialCommunityIcons name="android" size={22} color="#FFF" />
                                    <Text style={{ color: '#FFF', fontWeight: '700', fontSize: 14 }}>Application Android</Text>
                                </View>
                                <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 12, lineHeight: 18, marginBottom: 12 }}>
                                    Profitez de l'expérience complète TerangaJob sur votre smartphone Android.
                                </Text>
                                <TouchableOpacity
                                    style={S.dlFull}
                                    onPress={() => Linking.openURL(APK_URL)}
                                    activeOpacity={0.85}
                                >
                                    <MaterialCommunityIcons name="download" size={16} color={PRIMARY} />
                                    <Text style={[S.dlFullTxt, { color: PRIMARY }]}>Télécharger l'APK</Text>
                                </TouchableOpacity>
                            </View>

                            {/* Categories */}
                            <View style={[S.card, { backgroundColor: SURFACE, borderColor: BORDER, padding: 16, marginBottom: 10 }]}>
                                <Text style={[S.wTitle, { color: TEXT }]}>Catégories populaires</Text>
                                {[
                                    { icon: 'hammer-wrench',         label: 'Plomberie & Réparations', color: '#E74C3C' },
                                    { icon: 'laptop',                 label: 'Développement Web',        color: SECONDARY },
                                    { icon: 'broom',                  label: 'Ménage & Entretien',       color: SUCCESS },
                                    { icon: 'truck-delivery-outline', label: 'Livraison & Transport',     color: WARN },
                                    { icon: 'account-tie',            label: 'Cours & Formation',         color: '#9B59B6' },
                                ].map(t => (
                                    <TouchableOpacity key={t.label} style={S.trendRow} onPress={() => navigate('Search')} activeOpacity={0.75}>
                                        <View style={[S.tIcon, { backgroundColor: t.color + '15' }]}>
                                            <MaterialCommunityIcons name={t.icon} size={15} color={t.color} />
                                        </View>
                                        <Text style={[S.tLabel, { color: TEXT }]}>{t.label}</Text>
                                        <MaterialCommunityIcons name="chevron-right" size={14} color={MUTED} />
                                    </TouchableOpacity>
                                ))}
                            </View>

                            {/* Resources */}
                            <View style={[S.card, { backgroundColor: SURFACE, borderColor: BORDER, padding: 16 }]}>
                                <Text style={[S.wTitle, { color: TEXT }]}>Ressources</Text>
                                {[
                                    { icon: 'shield-check-outline', label: 'Sécurité & Confiance', color: PRIMARY,  action: () => navigate('Profile', 'Info') },
                                    { icon: 'cash-multiple',         label: 'Comment retirer',       color: SUCCESS, action: () => navigate('Profile', 'Withdraw') },
                                    { icon: 'help-circle-outline',   label: "Centre d'aide",         color: WARN,    action: () => navigate('Profile', 'Info') },
                                ].map(r => (
                                    <TouchableOpacity key={r.label} style={S.resRow} onPress={r.action} activeOpacity={0.75}>
                                        <MaterialCommunityIcons name={r.icon} size={15} color={r.color} />
                                        <Text style={[S.resLabel, { color: TEXT }]}>{r.label}</Text>
                                    </TouchableOpacity>
                                ))}
                                {(userData?.role === 'admin' || userData?.email === 'terangajob@gmail.com') && (
                                    <TouchableOpacity
                                        style={[S.resRow, { marginTop: 12, paddingVertical: 10, borderTopWidth: 1, borderTopColor: BORDER }]}
                                        onPress={() => navigate('AdminDashboard')}
                                        activeOpacity={0.75}
                                    >
                                        <MaterialCommunityIcons name="shield-crown" size={16} color={PRIMARY} />
                                        <Text style={[S.resLabel, { color: PRIMARY, fontWeight: '700' }]}>Admin Panel</Text>
                                    </TouchableOpacity>
                                )}
                                <Text style={{ color: MUTED, fontSize: 10, marginTop: 10, textAlign: 'center' }}>
                                    © 2025 TerangaJob • Tous droits réservés
                                </Text>
                            </View>
                        </View>
                    )}
                </View>
            </View>
        </View>
    );
};

const S = StyleSheet.create({
    // ── Top Nav ──────────────────────────────────────────
    topNav: {
        position: 'fixed', top: 0, left: 0, right: 0,
        height: NAV_H,
        zIndex: 9999,
        justifyContent: 'center',
        borderBottomWidth: 1,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowRadius: 6,
        elevation: 4,
    },
    navInner: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 24,
        flex: 1,
    },
    navLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
    logo: { width: 30, height: 30, borderRadius: 6 },
    brand: { fontWeight: '800', fontSize: 17, letterSpacing: 0.2 },
    search: {
        flexDirection: 'row', alignItems: 'center',
        paddingHorizontal: 12, paddingVertical: 8,
        borderRadius: 6, gap: 6, width: 280,
    },
    searchPH: { fontSize: 13 },
    navRight: { flexDirection: 'row', alignItems: 'center', height: NAV_H, gap: 2 },
    navBtn: {
        alignItems: 'center', justifyContent: 'center',
        paddingHorizontal: 16, height: NAV_H,
        gap: 2,
    },
    navLabel: { fontSize: 11 },
    sep: { width: 1, height: 26, marginHorizontal: 8 },
    dlBtn: {
        flexDirection: 'row', alignItems: 'center',
        gap: 6, paddingHorizontal: 14, paddingVertical: 8,
        borderRadius: 20,
    },
    dlBtnTxt: { color: '#FFF', fontSize: 13, fontWeight: '700' },

    // ── Content Area ─────────────────────────────────────
    contentArea: {
        flex: 1,
    },
    layout: {
        flex: 1,
        flexDirection: 'row',
        justifyContent: 'center',
        width: '100%',
        paddingHorizontal: 16,
        gap: 16,
        alignItems: 'stretch',
    },

    // ── Sidebars ──────────────────────────────────────────
    sideL: { width: 240, flexShrink: 0, paddingTop: 16 },
    sideR: { width: 300, flexShrink: 0, paddingTop: 16, overflow: 'auto' },

    // ── Feed ──────────────────────────────────────────────
    feed: { flex: 1, minWidth: 0, maxWidth: 680, paddingTop: 16 },

    // ── Cards ─────────────────────────────────────────────
    card: {
        borderRadius: 10, borderWidth: 1, overflow: 'hidden',
        shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05, shadowRadius: 3,
    },
    banner: { height: 52 },
    avatarRing: { alignSelf: 'center', marginTop: -35, borderWidth: 3, borderRadius: 37, overflow: 'hidden' },
    pName: { fontSize: 15, fontWeight: '700', textAlign: 'center' },
    pRole: { fontSize: 12, marginTop: 2, textAlign: 'center' },
    hr: { height: 1 },
    walletRow: {
        flexDirection: 'row', justifyContent: 'space-between',
        alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10,
    },
    walletLabel: { fontSize: 12 },
    walletVal: { fontSize: 13, fontWeight: '700' },
    quickLink: {
        flexDirection: 'row', alignItems: 'center',
        paddingHorizontal: 14, paddingVertical: 8, gap: 10,
    },
    qIcon: { width: 32, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
    qLabel: { fontSize: 13, fontWeight: '500' },

    // ── Publish bar ────────────────────────────────────────
    publishBar: {
        flexDirection: 'row', alignItems: 'center',
        padding: 12, borderRadius: 10, borderWidth: 1,
        marginBottom: 14, gap: 10,
    },
    publishInput: {
        flex: 1, flexDirection: 'row', alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 14, paddingVertical: 10,
        borderRadius: 24, borderWidth: 1,
    },
    publishPH: { fontSize: 14 },

    // ── Download Widget ────────────────────────────────────
    dlFull: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        backgroundColor: '#FFF', borderRadius: 6,
        paddingVertical: 9, gap: 6,
    },
    dlFullTxt: { fontWeight: '700', fontSize: 13 },

    // ── Right Widgets ──────────────────────────────────────
    wTitle: { fontSize: 15, fontWeight: '700', marginBottom: 12 },
    trendRow: {
        flexDirection: 'row', alignItems: 'center',
        paddingVertical: 8, gap: 10,
    },
    tIcon: { width: 30, height: 30, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
    tLabel: { fontSize: 13, fontWeight: '500', flex: 1 },
    resRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, gap: 8 },
    resLabel: { fontSize: 13, fontWeight: '500' },
});

export default WebShell;
