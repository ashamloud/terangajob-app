import React from 'react';
import { 
    View, 
    StyleSheet, 
    useWindowDimensions, 
    TouchableOpacity, 
    Text, 
    ScrollView,
    Image,
    Platform
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import Avatar from '../ui/Avatar';
import i18n from '../../i18n';

const WebShell = ({ children, activeRoute, navigation }) => {
    const { width } = useWindowDimensions();
    const { userData } = useAuth();
    const { colors } = useTheme();
    const isDesktop = width > 1024;
    const isTablet = width > 768 && width <= 1024;

    const navItems = [
        { name: 'Home', icon: 'home', label: i18n.t('home.title') || 'Accueil', route: 'Home' },
        { name: 'Messages', icon: 'message-text', label: i18n.t('messages.title') || 'Messages', route: 'Messages' },
        { name: 'CreateTask', icon: 'plus-box', label: 'Publier', route: 'CreateTask' },
        { name: 'Notifications', icon: 'bell', label: 'Notifications', route: 'Notifications' },
        { name: 'Profile', icon: 'account', label: i18n.t('profile.title') || 'Moi', route: 'Profile' },
    ];

    if (Platform.OS !== 'web' || width <= 768) {
        return children;
    }

    return (
        <View style={[styles.root, { backgroundColor: colors.background || '#F3F4F6' }]}>
            {/* Top Navigation Bar */}
            <View style={[styles.topNav, { backgroundColor: colors.white, borderBottomColor: colors.divider }]}>
                <View style={styles.navContainer}>
                    <View style={styles.navLeft}>
                        <Image 
                            source={require('../../../assets/icon.png')} 
                            style={styles.logo} 
                            resizeMode="contain"
                        />
                        <View style={[styles.searchBar, { backgroundColor: colors.background }]}>
                            <MaterialCommunityIcons name="magnify" size={20} color={colors.textLight} />
                            <Text style={[styles.searchText, { color: colors.textLight }]}>Rechercher...</Text>
                        </View>
                    </View>

                    <View style={styles.navCenter}>
                        {navItems.map((item) => (
                            <TouchableOpacity 
                                key={item.name}
                                style={[
                                    styles.navItem, 
                                    activeRoute === item.name && { borderBottomColor: colors.primary }
                                ]}
                                onPress={() => navigation.navigate(item.route)}
                            >
                                <MaterialCommunityIcons 
                                    name={item.icon} 
                                    size={24} 
                                    color={activeRoute === item.name ? colors.primary : colors.textLight} 
                                />
                                <Text style={[
                                    styles.navLabel, 
                                    { color: activeRoute === item.name ? colors.primary : colors.textLight }
                                ]}>
                                    {item.label}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>
            </View>

            {/* Main Content Area */}
            <ScrollView contentContainerStyle={styles.mainScroll}>
                <View style={styles.contentLayout}>
                    {/* Left Sidebar - Profile Card */}
                    {isDesktop && (
                        <View style={styles.sidebarLeft}>
                            <View style={[styles.card, { backgroundColor: colors.white }]}>
                                <View style={[styles.profileBanner, { backgroundColor: colors.primary }]} />
                                <View style={styles.profileAvatarWrapper}>
                                    <Avatar size={72} source={userData?.profileImage} name={userData?.firstName} />
                                </View>
                                <View style={styles.profileInfo}>
                                    <Text style={[styles.profileName, { color: colors.textPrimary }]}>
                                        {userData?.firstName} {userData?.lastName}
                                    </Text>
                                    <Text style={[styles.profileBio, { color: colors.textLight }]}>
                                        {userData?.isVerified ? 'Prestataire vérifié' : 'Membre TerangaJob'}
                                    </Text>
                                </View>
                                <View style={[styles.divider, { backgroundColor: colors.divider }]} />
                                <View style={styles.profileStats}>
                                    <Text style={[styles.statsLabel, { color: colors.textLight }]}>Solde Wallet</Text>
                                    <Text style={[styles.statsValue, { color: colors.primary }]}>
                                        {userData?.walletBalance?.toLocaleString() || 0} FCFA
                                    </Text>
                                </View>
                            </View>
                        </View>
                    )}

                    {/* Central Feed */}
                    <View style={[
                        styles.feed, 
                        isDesktop ? { width: 550 } : isTablet ? { width: 600 } : { width: '100%' }
                    ]}>
                        {children}
                    </View>

                    {/* Right Sidebar - Widgets */}
                    {(isDesktop || isTablet) && (
                        <View style={styles.sidebarRight}>
                            <View style={[styles.card, { backgroundColor: colors.white, padding: 16 }]}>
                                <Text style={[styles.widgetTitle, { color: colors.textPrimary }]}>À découvrir</Text>
                                <TouchableOpacity style={styles.widgetItem}>
                                    <MaterialCommunityIcons name="trending-up" size={18} color={colors.primary} />
                                    <Text style={[styles.widgetText, { color: colors.textSecondary }]}>Missions en vogue</Text>
                                </TouchableOpacity>
                                <TouchableOpacity style={styles.widgetItem}>
                                    <MaterialCommunityIcons name="shield-check" size={18} color={colors.success} />
                                    <Text style={[styles.widgetText, { color: colors.textSecondary }]}>Conseils de sécurité</Text>
                                </TouchableOpacity>
                                <TouchableOpacity style={styles.widgetItem}>
                                    <MaterialCommunityIcons name="help-circle" size={18} color={colors.accent} />
                                    <Text style={[styles.widgetText, { color: colors.textSecondary }]}>Centre d'aide</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    )}
                </View>
            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    root: {
        flex: 1,
    },
    topNav: {
        height: 52,
        zIndex: 1000,
        justifyContent: 'center',
        borderBottomWidth: 1,
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
    },
    navContainer: {
        maxWidth: 1128,
        width: '100%',
        alignSelf: 'center',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
    },
    navLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    logo: {
        width: 34,
        height: 34,
        marginRight: 8,
    },
    searchBar: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        height: 34,
        borderRadius: 4,
        width: 280,
    },
    searchText: {
        marginLeft: 8,
        fontSize: 14,
    },
    navCenter: {
        flexDirection: 'row',
        height: '100%',
    },
    navItem: {
        alignItems: 'center',
        justifyContent: 'center',
        minWidth: 80,
        height: 52,
        borderBottomWidth: 2,
        borderBottomColor: 'transparent',
    },
    navLabel: {
        fontSize: 12,
        marginTop: 2,
    },
    mainScroll: {
        marginTop: 52,
        paddingTop: 24,
        paddingBottom: 40,
    },
    contentLayout: {
        maxWidth: 1128,
        width: '100%',
        alignSelf: 'center',
        flexDirection: 'row',
        justifyContent: 'center',
        paddingHorizontal: 16,
    },
    sidebarLeft: {
        width: 225,
        marginRight: 24,
    },
    sidebarRight: {
        width: 312,
        marginLeft: 24,
    },
    feed: {
        // dynamic width
    },
    card: {
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#E0E0E0',
        overflow: 'hidden',
        marginBottom: 12,
    },
    profileBanner: {
        height: 54,
    },
    profileAvatarWrapper: {
        alignSelf: 'center',
        marginTop: -36,
        borderWidth: 2,
        borderColor: '#FFF',
        borderRadius: 38,
    },
    profileInfo: {
        alignItems: 'center',
        padding: 12,
    },
    profileName: {
        fontSize: 16,
        fontWeight: '700',
    },
    profileBio: {
        fontSize: 12,
        marginTop: 4,
    },
    divider: {
        height: 1,
    },
    profileStats: {
        padding: 12,
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    statsLabel: {
        fontSize: 12,
        fontWeight: '600',
    },
    statsValue: {
        fontSize: 12,
        fontWeight: '700',
    },
    widgetTitle: {
        fontSize: 16,
        fontWeight: '700',
        marginBottom: 16,
    },
    widgetItem: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    widgetText: {
        fontSize: 14,
        fontWeight: '600',
        marginLeft: 8,
    }
});

export default WebShell;
