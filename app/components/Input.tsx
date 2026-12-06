'use client';

import React from 'react';
import { TextInput, View, Text, StyleSheet, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface InputProps extends Omit<React.ComponentPropsWithoutRef<typeof TextInput>, 'disabled'> {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: string;
  rightIcon?: string;
  onRightIconPress?: () => void;
  containerStyle?: ViewStyle;
  disabled?: boolean;
}

export const Input = React.forwardRef<TextInput, InputProps>(
  (
    {
      label,
      error,
      helperText,
      leftIcon,
      rightIcon,
      onRightIconPress,
      containerStyle,
      style,
      disabled,
      multiline,
      ...props
    },
    ref
  ) => {
    const hasError = !!error;

    return (
      <View style={[styles.container, containerStyle]}>
        {label && <Text style={styles.label}>{label}</Text>}
        <View
          style={[
            styles.inputWrapper,
            multiline && styles.inputWrapperMultiline,
            hasError && styles.inputError,
            disabled && styles.inputDisabled,
          ]}
        >
          {leftIcon && (
            <Ionicons
              name={leftIcon as any}
              size={20}
              color="#64748b"
              style={[styles.icon, multiline && styles.iconMultiline]}
            />
          )}
          <TextInput
            ref={ref}
            multiline={multiline}
            placeholderTextColor="#94a3b8"
            style={[
              styles.input,
              multiline && styles.inputMultiline,
              leftIcon && styles.inputWithLeftIcon,
              rightIcon && styles.inputWithRightIcon,
              hasError && styles.inputErrorText,
              style,
            ]}
            editable={!disabled}
            {...props}
          />
          {rightIcon && (
            <Ionicons
              name={rightIcon as any}
              size={20}
              color="#64748b"
              style={[styles.icon, multiline && styles.iconMultiline]}
              onPress={onRightIconPress}
            />
          )}
        </View>
        {error && <Text style={styles.errorText}>{error}</Text>}
        {helperText && !error && <Text style={styles.helperText}>{helperText}</Text>}
      </View>
    );
  }
);

Input.displayName = 'Input';

const styles = StyleSheet.create({
  container: { gap: 6 },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1e293b',
    fontFamily: 'SourceSans3_600SemiBold',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 14,
    borderWidth: 1.2,
    borderColor: '#dbe3ee',
    paddingHorizontal: 14,
    minHeight: 52,
  },
  inputWrapperMultiline: {
    alignItems: 'flex-start',
    paddingVertical: 12,
    minHeight: 112,
  },
  inputError: { borderColor: '#c62828' },
  inputDisabled: { backgroundColor: '#f1f5f9' },
  input: {
    flex: 1,
    fontSize: 15,
    color: '#0f172a',
    fontFamily: 'SourceSans3_400Regular',
    paddingVertical: 10,
  },
  inputMultiline: {
    minHeight: 88,
    paddingTop: 0,
    textAlignVertical: 'top',
  },
  inputWithLeftIcon: { paddingLeft: 8 },
  inputWithRightIcon: { paddingRight: 8 },
  inputErrorText: { color: '#c62828' },
  icon: { marginHorizontal: 2 },
  iconMultiline: { marginTop: 3 },
  errorText: {
    fontSize: 12,
    color: '#c62828',
    fontFamily: 'SourceSans3_400Regular',
  },
  helperText: {
    fontSize: 12,
    color: '#64748b',
    fontFamily: 'SourceSans3_400Regular',
  },
});
