'use client';

import React from 'react';
import { View, StyleSheet, ViewStyle, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  onPress?: () => void;
  elevation?: number;
  gradient?: boolean;
  padding?: number;
}

const shadowStyles = {
  0: {},
  1: { shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2, elevation: 1 },
  2: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 8, elevation: 2 },
  3: { shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.1, shadowRadius: 16, elevation: 3 },
  4: { shadowColor: '#000', shadowOffset: { width: 0, height: 12 }, shadowOpacity: 0.12, shadowRadius: 24, elevation: 4 },
};

export const Card = ({ children, style, onPress, elevation = 2, gradient = false, padding = 16 }: CardProps) => {
  const paddingStyle = { padding } as ViewStyle;
  const elevationStyle = shadowStyles[elevation as keyof typeof shadowStyles] || {};
  const baseStyle = [styles.card, paddingStyle, elevationStyle, style] as ViewStyle[];

  const content = <View style={baseStyle}>{children}</View>;

  if (onPress) {
    return (
      <TouchableOpacity activeOpacity={0.95} onPress={onPress} style={styles.touchable}>
        {content}
      </TouchableOpacity>
    );
  }

  if (gradient) {
    return <LinearGradient colors={['#fff', '#f5f9ff']} style={baseStyle}>{children}</LinearGradient>;
  }

  return content;
};

interface CardSectionProps {
  children: React.ReactNode;
  style?: ViewStyle;
  divider?: boolean;
}

export const CardSection = ({ children, style, divider = false }: CardSectionProps) => (
  <View style={[styles.section, style, divider && styles.divider] as ViewStyle[]}>{children}</View>
);

const styles = StyleSheet.create({
  touchable: {
    width: '100%',
  },
  card: {
    width: '100%',
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#f0f0f0',
  },
  section: {
    width: '100%',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 8,
  },
  divider: { borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
});