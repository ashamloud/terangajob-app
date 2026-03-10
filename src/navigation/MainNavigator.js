// ===========================================
// MainNavigator.js — TerangaJob
// Tab navigator principal + stack navigators
// ===========================================

import React from 'react';
import { StyleSheet, View, Easing } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator, CardStyleInterpolators, TransitionPresets } from '@react-navigation/stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Platform, useWindowDimensions } from 'react-native';

// Transition de base (glissement simple sur le côté)
const smoothSlideTransition = {
    headerShown: false,
    ...TransitionPresets.SlideFromRightIOS,
    gestureEnabled: true,
    gestureDirection: 'horizontal',
    transitionSpec: {
        open: {
            animation: 'timing',
            config: { duration: 250, easing: Easing.out(Easing.poly(4)) },
        },
        close: {
            animation: 'timing',
            config: { duration: 250, easing: Easing.in(Easing.poly(4)) },
        },
    },
};

// Transition Zoom (la page s'agrandit pour apparaître)
const zoomTransition = {
    headerShown: false,
    gestureEnabled: true,
    cardStyleInterpolator: ({ current }) => ({
        cardStyle: {
            opacity: current.progress.interpolate({
                inputRange: [0, 0.5, 1],
                outputRange: [0, 0.8, 1],
            }),
            transform: [
                {
                    scale: current.progress.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.85, 1], // Zoom de 85% à 100%
                        extrapolate: 'clamp',
                    }),
                },
            ],
        },
    }),
    transitionSpec: {
        open: {
            animation: 'timing',
            config: { duration: 300, easing: Easing.out(Easing.poly(4)) },
        },
        close: {
            animation: 'timing',
            config: { duration: 250, easing: Easing.in(Easing.poly(4)) },
        },
    },
};

// Transition modale (slide depuis le bas)
const modalTransition = {
    headerShown: false,
    gestureEnabled: true,
    gestureDirection: 'vertical',
    cardStyleInterpolator: CardStyleInterpolators.forModalPresentationIOS,
    transitionSpec: {
        open: {
            animation: 'timing',
            config: { duration: 320, easing: Easing.out(Easing.poly(4)) },
        },
        close: {
            animation: 'timing',
            config: { duration: 280, easing: Easing.in(Easing.poly(4)) },
        },
    },
    cardOverlayEnabled: true,
};

// Screens
import HomeScreen from '../screens/home/HomeScreen';
import SearchScreen from '../screens/search/SearchScreen';
import CreateTaskScreen from '../screens/tasks/CreateTaskScreen';
import ConversationsScreen from '../screens/messages/ConversationsScreen';
import ChatScreen from '../screens/messages/ChatScreen';
import useNotifications from '../hooks/useNotifications';
import { useConversations } from '../hooks/useMessages';
import ProfileScreen from '../screens/profile/ProfileScreen';
import EditProfileScreen from '../screens/profile/EditProfileScreen';
import VerificationScreen from '../screens/profile/VerificationScreen';
import WalletScreen from '../screens/profile/WalletScreen';
import DepositScreen from '../screens/profile/DepositScreen';
import WithdrawScreen from '../screens/profile/WithdrawScreen';
import NotificationsScreen from '../screens/notifications/NotificationsScreen';
import TaskListScreen from '../screens/tasks/TaskListScreen';
import TaskDetailScreen from '../screens/tasks/TaskDetailScreen';
import MyTasksScreen from '../screens/tasks/MyTasksScreen';
import ReportScreen from '../screens/report/ReportScreen';
import ReferralScreen from '../screens/profile/ReferralScreen';
import PublicProfileScreen from '../screens/profile/PublicProfileScreen';
import InfoScreen from '../screens/profile/InfoScreen';
import SettingsScreen from '../screens/profile/SettingsScreen';
import DeleteAccountScreen from '../screens/profile/DeleteAccountScreen';
import FavoritesScreen from '../screens/tasks/FavoritesScreen';
import AdminDashboardScreen from '../screens/admin/AdminDashboardScreen';

import colors from '../constants/colors';
import i18n from '../i18n';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

// ===========================================
// Stack navigators pour chaque section
// ===========================================

const HomeStack = () => (
    <Stack.Navigator screenOptions={smoothSlideTransition}>
        <Stack.Screen name="HomeMain" component={HomeScreen} />
        <Stack.Screen name="TaskList" component={TaskListScreen} />
    </Stack.Navigator>
);

const SearchStack = () => (
    <Stack.Navigator screenOptions={smoothSlideTransition}>
        <Stack.Screen name="SearchMain" component={SearchScreen} />
    </Stack.Navigator>
);

const CreateTaskStack = () => (
    <Stack.Navigator screenOptions={smoothSlideTransition}>
        <Stack.Screen name="CreateTaskMain" component={CreateTaskScreen} />
    </Stack.Navigator>
);

const MessagesStack = () => (
    <Stack.Navigator screenOptions={smoothSlideTransition}>
        <Stack.Screen name="Conversations" component={ConversationsScreen} />
    </Stack.Navigator>
);

const ProfileStack = () => (
    <Stack.Navigator screenOptions={smoothSlideTransition}>
        <Stack.Screen name="ProfileMain" component={ProfileScreen} />
        <Stack.Screen name="EditProfile" component={EditProfileScreen} />
        <Stack.Screen name="Verification" component={VerificationScreen} />
        <Stack.Screen name="Wallet" component={WalletScreen} />
        <Stack.Screen name="Deposit" component={DepositScreen} />
        <Stack.Screen name="Withdraw" component={WithdrawScreen} />
        <Stack.Screen name="Referral" component={ReferralScreen} />
        <Stack.Screen name="Info" component={InfoScreen} />
        <Stack.Screen name="Settings" component={SettingsScreen} />
        <Stack.Screen name="DeleteAccount" component={DeleteAccountScreen} />
    </Stack.Navigator>
);

// ===========================================
// Tab Navigator principal
// ===========================================

import { useTheme } from '../contexts/ThemeContext';

// ===========================================
// Root Navigator qui englobe tout
// ===========================================
const MainTabs = () => {
    const { colors } = useTheme();
    const insets = useSafeAreaInsets();
    const { width } = useWindowDimensions();
    const isDesktop = Platform.OS === 'web' && width > 768;
    const { unreadCount: unreadNotifs } = useNotifications();
    const { unreadMessagesCount } = useConversations();
    const styles = getStyles(colors, insets);

    return (
        <Tab.Navigator
            screenOptions={({ route }) => ({
                headerShown: false,
                tabBarIcon: ({ focused, color, size }) => {
                    let iconName;
                    switch (route.name) {
                        case 'Home': iconName = focused ? 'home' : 'home-outline'; break;
                        case 'Search': iconName = focused ? 'magnify' : 'magnify'; break;
                        case 'CreateTask': iconName = 'plus-circle'; break;
                        case 'Messages': iconName = focused ? 'message-text' : 'message-text-outline'; break;
                        case 'Profile': iconName = focused ? 'account' : 'account-outline'; break;
                        default: iconName = 'circle';
                    }

                    if (route.name === 'CreateTask') {
                        return (
                            <View style={styles.createButton}>
                                <MaterialCommunityIcons name={iconName} size={32} color="#FFFFFF" />
                            </View>
                        );
                    }

                    return <MaterialCommunityIcons name={iconName} size={size} color={color} />;
                },
                tabBarActiveTintColor: colors.primary,
                tabBarInactiveTintColor: colors.textLight,
                tabBarStyle: isDesktop ? { display: 'none' } : styles.tabBar,
                tabBarLabelStyle: styles.tabLabel,
            })}
        >
            <Tab.Screen
                name="Home"
                component={HomeStack}
                options={{ tabBarLabel: i18n.locale === 'wo' ? 'Kër' : 'Accueil' }}
            />
            <Tab.Screen
                name="Search"
                component={SearchStack}
                options={{ tabBarLabel: i18n.t('search.title') }}
            />
            <Tab.Screen
                name="CreateTask"
                component={CreateTaskStack}
                options={{
                    tabBarLabel: '',
                    tabBarStyle: { display: 'none' },
                }}
            />
            <Tab.Screen
                name="Messages"
                component={MessagesStack}
                options={{
                    tabBarLabel: i18n.t('messages.title'),
                    tabBarBadge: unreadMessagesCount > 0 ? unreadMessagesCount : null,
                    tabBarBadgeStyle: { backgroundColor: colors.secondary, color: colors.textOnSecondary, fontSize: 10 }
                }}
            />
            <Tab.Screen
                name="Profile"
                component={ProfileStack}
                options={{
                    tabBarLabel: i18n.t('profile.title'),
                    tabBarBadge: unreadNotifs > 0 ? unreadNotifs : null,
                    tabBarBadgeStyle: { backgroundColor: colors.accent || '#FF4D4D', color: '#FFF', fontSize: 10 }
                }}
                listeners={({ navigation }) => ({
                    tabPress: (e) => {
                        const state = navigation.getState();
                        if (state) {
                            const route = state.routes[state.index];
                            if (route.name === 'Profile') {
                                navigation.navigate('Profile', { screen: 'ProfileMain' });
                            }
                        }
                    },
                })}
            />
        </Tab.Navigator>
    );
};

const MainNavigator = () => (
    <Stack.Navigator screenOptions={smoothSlideTransition}>
        <Stack.Screen name="MainTabs" component={MainTabs} />
        {/* Écrans globaux accessibles de partout */}
        <Stack.Screen name="Chat" component={ChatScreen} options={modalTransition} />
        <Stack.Screen name="TaskDetail" component={TaskDetailScreen} options={zoomTransition} />
        <Stack.Screen name="Notifications" component={NotificationsScreen} />
        <Stack.Screen name="Report" component={ReportScreen} options={modalTransition} />
        <Stack.Screen name="MyTasks" component={MyTasksScreen} />
        <Stack.Screen name="Favorites" component={FavoritesScreen} />
        <Stack.Screen name="AdminDashboard" component={AdminDashboardScreen} />
        <Stack.Screen name="PublicProfile" component={PublicProfileScreen} />
    </Stack.Navigator>
);

const getStyles = (colors, insets) => StyleSheet.create({
    tabBar: {
        backgroundColor: colors.white,
        borderTopWidth: 1,
        borderTopColor: colors.divider,
        height: 64 + (insets.bottom > 0 ? insets.bottom : 8),
        paddingBottom: Math.max(insets.bottom, 8),
        paddingTop: 6,
        shadowColor: colors.black,
        shadowOffset: { width: 0, height: -1 },
        shadowOpacity: 0.04,
        shadowRadius: 4,
        elevation: 3,
    },
    tabLabel: {
        fontSize: 10,
        fontWeight: '600',
    },
    createButton: {
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 16,
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 6,
        elevation: 4,
    },
});

export default MainNavigator;
