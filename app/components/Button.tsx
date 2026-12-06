'use client';

import React from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  View,
  ActivityIndicator,
  type ViewStyle,
  type TextStyle,
} from 'react-native';

interface ButtonProps extends React.ComponentPropsWithoutRef<typeof TouchableOpacity> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  children: React.ReactNode;
}

const styles = StyleSheet.create({
  baseContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    gap: 8,
    minHeight: 46,
  },
  baseText: {
    fontFamily: 'SourceSans3_600SemiBold',
    fontWeight: '700',
    textAlign: 'center',
  },
  fullWidth: { width: '100%' },
  disabled: { opacity: 0.55 },
  primaryContainer: {
    backgroundColor: '#0d47a1',
    elevation: 3,
    shadowColor: '#0d47a1',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 8,
  },
  primaryText: { color: '#ffffff' },
  secondaryContainer: {
    backgroundColor: '#e8f0fe',
    borderWidth: 1,
    borderColor: '#c5d9fc',
  },
  secondaryText: { color: '#0d47a1' },
  outlineContainer: {
    backgroundColor: '#ffffff',
    borderWidth: 1.5,
    borderColor: '#0d47a1',
  },
  outlineText: { color: '#0d47a1' },
  ghostContainer: { backgroundColor: 'transparent' },
  ghostText: { color: '#0d47a1' },
  dangerContainer: { backgroundColor: '#c62828' },
  dangerText: { color: '#ffffff' },
  sizeSm: { paddingVertical: 8, paddingHorizontal: 14, minHeight: 38 },
  sizeMd: { paddingVertical: 13, paddingHorizontal: 20, minHeight: 48 },
  sizeLg: { paddingVertical: 15, paddingHorizontal: 24, minHeight: 54 },
  textSm: { fontSize: 13 },
  textMd: { fontSize: 15 },
  textLg: { fontSize: 16 },
  iconWrap: { alignItems: 'center', justifyContent: 'center' },
});

const variants = {
  primary: { container: styles.primaryContainer, text: styles.primaryText },
  secondary: { container: styles.secondaryContainer, text: styles.secondaryText },
  outline: { container: styles.outlineContainer, text: styles.outlineText },
  ghost: { container: styles.ghostContainer, text: styles.ghostText },
  danger: { container: styles.dangerContainer, text: styles.dangerText },
};

const sizes = {
  sm: { container: styles.sizeSm, text: styles.textSm },
  md: { container: styles.sizeMd, text: styles.textMd },
  lg: { container: styles.sizeLg, text: styles.textLg },
};

export const Button = React.forwardRef<React.ElementRef<typeof TouchableOpacity>, ButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      fullWidth = false,
      loading = false,
      leftIcon,
      rightIcon,
      children,
      style,
      disabled,
      ...props
    },
    ref
  ) => {
    const { container: variantContainer, text: variantText } = variants[variant];
    const { container: sizeContainer, text: sizeText } = sizes[size];

    return (
      <TouchableOpacity
        ref={ref}
        style={
          [
            styles.baseContainer,
            variantContainer,
            sizeContainer,
            fullWidth && styles.fullWidth,
            disabled && styles.disabled,
            style,
          ] as ViewStyle[]
        }
        disabled={disabled || loading}
        activeOpacity={0.85}
        {...props}
      >
        {loading ? (
          <ActivityIndicator
            size="small"
            color={variant === 'primary' || variant === 'danger' ? '#ffffff' : '#0d47a1'}
          />
        ) : (
          <>
            {leftIcon ? <View style={styles.iconWrap}>{leftIcon}</View> : null}
            <Text numberOfLines={1} style={[styles.baseText, variantText, sizeText] as TextStyle[]}>
              {children}
            </Text>
            {rightIcon ? <View style={styles.iconWrap}>{rightIcon}</View> : null}
          </>
        )}
      </TouchableOpacity>
    );
  }
);

Button.displayName = 'Button';
