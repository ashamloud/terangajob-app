// ResponsiveContainer — TerangaJob
// On desktop web: just render children full-width (WebShell handles layout)
// On mobile: render children as-is

import React from 'react';
import { View, StyleSheet, Platform } from 'react-native';

const ResponsiveContainer = ({ children }) => {
    // The WebShell component already handles all desktop layout.
    // ResponsiveContainer simply passes children through with flex: 1.
    return <View style={styles.full}>{children}</View>;
};

const styles = StyleSheet.create({
    full: {
        flex: 1,
    },
});

export default ResponsiveContainer;
