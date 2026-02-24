// ===========================================
// Configuration i18n — Français & Wolof
// ===========================================

import { I18n } from 'i18n-js';
import * as Localization from 'expo-localization';
import AsyncStorage from '@react-native-async-storage/async-storage';

import fr from './fr.json';
import wo from './wo.json';

const i18n = new I18n({ fr, wo });

// Langue par défaut : Français
i18n.defaultLocale = 'fr';
i18n.locale = 'fr';
i18n.enableFallback = true;

// Charger la langue sauvegardée
export const loadSavedLanguage = async () => {
    try {
        const savedLang = await AsyncStorage.getItem('app_language');
        if (savedLang) {
            i18n.locale = savedLang;
        }
    } catch (error) {
        console.log('Erreur chargement langue:', error);
    }
};

// Changer la langue
export const changeLanguage = async (lang) => {
    try {
        i18n.locale = lang;
        await AsyncStorage.setItem('app_language', lang);
    } catch (error) {
        console.log('Erreur changement langue:', error);
    }
};

// Obtenir la langue actuelle
export const getCurrentLanguage = () => i18n.locale;

export default i18n;
