// ===========================================
// MainNavigator.js — TerangaJob
// Tab navigator principal + stack navigators
// ===========================================

import React from 'react';
import { StyleSheet, View } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// Screens
import HomeScreen from '../screens/home/HomeScreen';
import SearchScreen from '../screens/search/SearchScreen';
import CreateTaskScreen from '../screens/tasks/CreateTaskScreen';
import ConversationsScreen from '../screens/messages/ConversationsScreen';
import ChatScreen from '../screens/messages/ChatScreen';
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

import colors from '../constants/colors';
import i18n from '../i18n';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

// ===========================================
// Stack navigators pour chaque section
// ===========================================

const HomeStack = () => (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="HomeMain" component={HomeScreen} />
        <Stack.Screen name="TaskList" component={TaskListScreen} />
    </Stack.Navigator>
);

const SearchStack = () => (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="SearchMain" component={SearchScreen} />
    </Stack.Navigator>
);

const CreateTaskStack = () => (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="CreateTaskMain" component={CreateTaskScreen} />
    </Stack.Navigator>
);

const MessagesStack = () => (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Conversations" component={ConversationsScreen} />
    </Stack.Navigator>
);

const ProfileStack = () => (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="ProfileMain" component={ProfileScreen} />
        <Stack.Screen name="EditProfile" component={EditProfileScreen} />
        <Stack.Screen name="Verification" component={VerificationScreen} />
        <Stack.Screen name="Wallet" component={WalletScreen} />
        <Stack.Screen name="Deposit" component={DepositScreen} />
        <Stack.Screen name="Withdraw" component={WithdrawScreen} />
        <Stack.Screen name="Referral" component={ReferralScreen} />
        <Stack.Screen name="Info" component={InfoScreen} />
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
                tabBarStyle: styles.tabBar,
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
                options={{ tabBarLabel: i18n.t('messages.title') }}
            />
            <Tab.Screen
                name="Profile"
                component={ProfileStack}
                options={{ tabBarLabel: i18n.t('profile.title') }}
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
    <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="MainTabs" component={MainTabs} />
        {/* Écrans globaux accessibles de partout sans erreur de navigation */}
        <Stack.Screen name="Chat" component={ChatScreen} />
        <Stack.Screen name="TaskDetail" component={TaskDetailScreen} />
        <Stack.Screen name="Notifications" component={NotificationsScreen} />
        <Stack.Screen name="Report" component={ReportScreen} />
        <Stack.Screen name="MyTasks" component={MyTasksScreen} />
        <Stack.Screen name="PublicProfile" component={PublicProfileScreen} />
    </Stack.Navigator>
);

const getStyles = (colors, insets) => StyleSheet.create({
    tabBar: {
        backgroundColor: colors.white,
        borderTopWidth: 1,
        borderTopColor: colors.divider,
        height: 70 + (insets.bottom > 0 ? insets.bottom : 10),
        paddingBottom: Math.max(insets.bottom, 12),
        paddingTop: 8,
        shadowColor: colors.black,
        shadowOffset: { width: 0, height: -2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 10,
    },
    tabLabel: {
        fontSize: 11,
        fontWeight: '600',
    },
    createButton: {
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 20,
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 8,
    },
});

export default MainNavigator;
