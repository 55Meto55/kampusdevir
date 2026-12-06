'use client';

import React from 'react';
import { View, Text, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  icon?: string;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

const variantStyles: Record<string, ViewStyle> = {
  default: { backgroundColor: '#e3f2fd', borderColor: '#0d47a1' },
  success: { backgroundColor: '#e8f5e9', borderColor: '#2e7d32' },
  warning: { backgroundColor: '#fff8e1', borderColor: '#f57f17' },
  danger: { backgroundColor: '#fce4ec', borderColor: '#c62828' },
  info: { backgroundColor: '#e0f7fa', borderColor: '#006064' },
  outline: { backgroundColor: 'transparent', borderColor: '#0d47a1' },
};

const variantTextStyles: Record<string, TextStyle> = {
  default: { color: '#0d47a1' },
  success: { color: '#2e7d32' },
  warning: { color: '#f57f17' },
  danger: { color: '#c62828' },
  info: { color: '#006064' },
  outline: { color: '#0d47a1' },
};

const sizeStyles: Record<string, { container: ViewStyle; text: TextStyle }> = {
  sm: { container: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 }, text: { fontSize: 11 } },
  md: { container: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 }, text: { fontSize: 12 } },
  lg: { container: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10 }, text: { fontSize: 13 } },
};

export const Badge = ({
  children,
  variant = 'default',
  size = 'md',
  icon,
  style,
  textStyle,
}: BadgeProps) => (
  <View style={[styles.baseContainer, variantStyles[variant], sizeStyles[size].container, style]}>
    {icon && <Ionicons name={icon as any} size={size === 'sm' ? 10 : size === 'md' ? 12 : 14} color={variantTextStyles[variant].color} style={styles.icon} />}
    <Text style={[styles.baseText, variantTextStyles[variant], sizeStyles[size].text, textStyle]}>{children}</Text>
  </View>
);

const styles = StyleSheet.create({
  baseContainer: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1 },
  baseText: { fontFamily: 'SourceSans3_600SemiBold', fontWeight: '600' },
  icon: { marginRight: 2 },
});

export const StatusBadge = ({ status }: { status: 'available' | 'reserved' | 'completed' }) => {
  const config = {
    available: { label: 'Müsait', variant: 'success' as const, icon: 'checkmark-circle' as const },
    reserved: { label: 'Rezerve', variant: 'warning' as const, icon: 'time' as const },
    completed: { label: 'Tamamlandı', variant: 'default' as const, icon: 'checkmark-done-circle' as const },
  }[status];

  return <Badge variant={config.variant} icon={config.icon}>{config.label}</Badge>;
};

export const ShareTypeBadge = ({ type }: { type: 'free' | 'swap' }) => {
  const config = {
    free: { label: 'Ücretsiz', variant: 'success' as const, icon: 'gift' as const },
    swap: { label: 'Takas', variant: 'info' as const, icon: 'swap-horizontal' as const },
  }[type];

  return <Badge variant={config.variant} icon={config.icon}>{config.label}</Badge>;
};

export const TrustScoreBadge = ({ score }: { score: number }) => {
  let variant: BadgeProps['variant'] = 'default';
  if (score >= 120) variant = 'success';
  else if (score >= 100) variant = 'info';
  else if (score >= 80) variant = 'warning';
  else variant = 'danger';

  return <Badge variant={variant} icon="star" size="lg">Güven: {score}</Badge>;
};