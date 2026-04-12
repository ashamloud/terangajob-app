// ===========================================
// OnboardingScreen.js — TerangaJob
// Écran de bienvenue au premier lancement
// ===========================================

import React, { useState, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    Animated,
    Image,
    Platform,
    useWindowDimensions,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../../contexts/ThemeContext';



const ONBOARDING_KEY = '@terangajob_onboarding_done';

const OnboardingScreen = ({ navigation }) => {
    const { colors, isDark } = useTheme();
    const insets = useSafeAreaInsets();
    const { width: screenWidth } = useWindowDimensions();
    const isDesktop = Platform.OS === 'web' && screenWidth > 768;
    const slideWidth = isDesktop ? Math.min(screenWidth, 500) : screenWidth;
    const [currentIndex, setCurrentIndex] = useState(0);
    const flatListRef = useRef(null);
    const scrollX = useRef(new Animated.Value(0)).current;

    const styles = getStyles(colors, insets, isDesktop);

    const SLIDES = [
        {
            id: '1',
            icon: 'briefcase-check',
            title: 'Am nga talent? Am nga liggéey!',
            titleWo: 'Am nga talent? Am nga liggéey!',
            subtitle: 'Pas besoin de diplôme, ici ton savoir-faire suffit. Étudiants, diplômés ou débrouillards, tout le monde gagne sa vie !',
            subtitleWo: 'Fi sa xam-xam mooy sa diplôme. Étudiants wala diplômés, ñépp am nañ fi palaas ngir liggéey.',
            color: colors.primary,
        },
        {
            id: '2',
            icon: 'cash-multiple',
            title: 'Wuti sa xalis tranquillement',
            titleWo: 'Wuti sa xalis tranquillement',
            subtitle: 'Trouve des petits jobs pour payer tes études, aider tes parents ou lancer ton propre business.',
            subtitleWo: 'Wut liggéey yu dëppook sa xam-xam ngir fey say jang wala tàmbali sa mbir bop.',
            color: colors.accent,
        },
        {
            id: '3',
            icon: 'shield-check',
            title: 'Fey bi sûr na, kénn du la lëf!',
            titleWo: 'Fey bi sûr na, kénn du la lëf!',
            subtitle: 'Ton argent est bien gardé. Une fois le travail fini, tu reçois ton cash par Wave, Orange Money ou Free Money sans souci.',
            subtitleWo: 'Say fey ñu ko aar ba nga paré. Fey bi dinga ko jot ci Wave, Orange Wala Free Money, loolu sûr na.',
            color: colors.success,
        },
    ];

    const handleNext = () => {
        if (currentIndex < SLIDES.length - 1) {
            flatListRef.current?.scrollToIndex({ index: currentIndex + 1 });
            setCurrentIndex(currentIndex + 1);
        } else {
            completeOnboarding();
        }
    };

    const handleSkip = () => {
        completeOnboarding();
    };

    const completeOnboarding = async () => {
        try {
            await AsyncStorage.setItem(ONBOARDING_KEY, 'true');
        } catch (_) { }
        navigation.replace('Login');
    };

    const onViewableItemsChanged = useRef(({ viewableItems }) => {
        if (viewableItems.length > 0) {
            setCurrentIndex(viewableItems[0].index || 0);
        }
    }).current;

    const renderSlide = ({ item }) => (
        <View style={[styles.slide, { width: slideWidth }]}>
            <View style={[styles.iconCircle, { backgroundColor: item.color + '18' }]}>
                {item.id === '1' ? (
                    <Image
                        source={require('../../../assets/favicon.png')}
                        style={{ width: 110, height: 110 }}
                        resizeMode="contain"
                    />
                ) : item.id === '3' ? (
                    <View style={{ flexDirection: 'row', gap: 15, alignItems: 'center' }}>
                        <Image
                            source={{ uri: 'https://paydunya.com/refont/images/icon_pydu/partners/wave.png' }}
                            style={{ width: 55, height: 55 }}
                            resizeMode="contain"
                        />
                        <Image
                            source={{ uri: 'https://paydunya.com/refont/images/icon_pydu/partners/om.png' }}
                            style={{ width: 55, height: 55, borderRadius: 10 }}
                            resizeMode="contain"
                        />
                    </View>
                ) : (
                    <MaterialCommunityIcons name={item.icon} size={72} color={item.color} />
                )}
            </View>
            <Text style={styles.slideTitle}>{item.title}</Text>
            <Text style={styles.slideSubtitle}>{item.subtitle}</Text>
        </View>
    );

    const isLast = currentIndex === SLIDES.length - 1;

    return (
        <View style={styles.container}>
            <StatusBar style={isDark ? 'light' : 'dark'} />

            <View style={styles.innerContainer}>
                {/* Skip */}
                {!isLast && (
                    <TouchableOpacity style={styles.skipButton} onPress={handleSkip}>
                        <Text style={styles.skipText}>Passer</Text>
                    </TouchableOpacity>
                )}

                {/* Slides */}
                <FlatList
                    ref={flatListRef}
                    data={SLIDES}
                    keyExtractor={(item) => item.id}
                    renderItem={renderSlide}
                    horizontal
                    pagingEnabled
                    showsHorizontalScrollIndicator={false}
                    snapToInterval={slideWidth}
                    decelerationRate="fast"
                    style={{ maxWidth: slideWidth, flexGrow: 0 }}
                    onScroll={Animated.event(
                        [{ nativeEvent: { contentOffset: { x: scrollX } } }],
                        { useNativeDriver: false }
                    )}
                    onViewableItemsChanged={onViewableItemsChanged}
                    viewabilityConfig={{ viewAreaCoveragePercentThreshold: 50 }}
                />

                {/* Dots + Button */}
                <View style={styles.footer}>
                    <View style={styles.dots}>
                        {SLIDES.map((_, index) => {
                            const inputRange = [
                                (index - 1) * slideWidth,
                                index * slideWidth,
                                (index + 1) * slideWidth,
                            ];
                            const dotWidth = scrollX.interpolate({
                                inputRange,
                                outputRange: [8, 24, 8],
                                extrapolate: 'clamp',
                            });
                            const dotOpacity = scrollX.interpolate({
                                inputRange,
                                outputRange: [0.3, 1, 0.3],
                                extrapolate: 'clamp',
                            });
                            return (
                                <Animated.View
                                    key={index}
                                    style={[
                                        styles.dot,
                                        {
                                            width: dotWidth,
                                            opacity: dotOpacity,
                                            backgroundColor: colors.primary,
                                        },
                                    ]}
                                />
                            );
                        })}
                    </View>

                    <TouchableOpacity style={styles.nextButton} onPress={handleNext}>
                        {isLast ? (
                            <Text style={styles.nextButtonText}>Commencer</Text>
                        ) : (
                            <MaterialCommunityIcons name="arrow-right" size={24} color="#FFFFFF" />
                        )}
                    </TouchableOpacity>
                </View>
            </View>
        </View>
    );
};

// Vérifier si l'onboarding a déjà été vu
export const hasSeenOnboarding = async () => {
    try {
        const value = await AsyncStorage.getItem(ONBOARDING_KEY);
        return value === 'true';
    } catch (_) {
        return false;
    }
};

const getStyles = (colors, insets = { top: 0, bottom: 0 }, isDesktop = false) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.white,
        alignItems: isDesktop ? 'center' : 'stretch',
        justifyContent: isDesktop ? 'center' : 'flex-start',
    },
    innerContainer: {
        flex: isDesktop ? undefined : 1,
        width: '100%',
        maxWidth: isDesktop ? 500 : undefined,
        alignItems: 'center',
        justifyContent: isDesktop ? 'center' : undefined,
        ...(isDesktop ? {
            backgroundColor: colors.surface,
            borderRadius: 28,
            paddingVertical: 40,
            paddingBottom: 30,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 8 },
            shadowOpacity: 0.08,
            shadowRadius: 24,
            elevation: 6,
            borderWidth: 1,
            borderColor: colors.divider,
        } : {}),
    },
    skipButton: {
        position: 'absolute',
        top: isDesktop ? 16 : Math.max(insets.top, 20) + 14,
        right: 20,
        zIndex: 10,
        paddingHorizontal: 16,
        paddingVertical: 8,
    },
    skipText: {
        fontSize: 15,
        fontWeight: '600',
        color: colors.textSecondary,
    },
    slide: {
        flex: isDesktop ? undefined : 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 40,
        paddingVertical: isDesktop ? 30 : 0,
    },
    iconCircle: {
        width: 140,
        height: 140,
        borderRadius: 70,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 40,
    },
    slideTitle: {
        fontSize: 28,
        fontWeight: '800',
        color: colors.textPrimary,
        textAlign: 'center',
        marginBottom: 16,
    },
    slideSubtitle: {
        fontSize: 16,
        color: colors.textSecondary,
        textAlign: 'center',
        lineHeight: 24,
    },
    footer: {
        paddingHorizontal: 20,
        paddingBottom: isDesktop ? 10 : Math.max(insets.bottom, 20) + 20,
        paddingTop: isDesktop ? 20 : 0,
        alignItems: 'center',
        width: '100%',
    },
    dots: {
        flexDirection: 'row',
        marginBottom: 30,
        gap: 6,
    },
    dot: {
        height: 8,
        borderRadius: 4,
    },
    nextButton: {
        backgroundColor: colors.primary,
        width: isDesktop ? 300 : '100%',
        height: 56,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 6,
    },
    nextButtonText: {
        fontSize: 17,
        fontWeight: '700',
        color: '#FFFFFF',
    },
});

export default OnboardingScreen;
