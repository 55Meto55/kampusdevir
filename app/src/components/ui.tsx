import { type ReactNode, useRef } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  type TextStyle,
  View,
  type ViewStyle,
} from 'react-native';
import { colors, elevation, motion, radii, spacing, touch, typography } from '../theme';

export function AppText({
  variant = 'body',
  style,
  children,
  ...rest
}: {
  variant?: keyof typeof typography;
  style?: TextStyle;
  children: ReactNode;
} & React.ComponentProps<typeof Text>) {
  return (
    <Text {...rest} style={[typography[variant], style]}>
      {children}
    </Text>
  );
}

export function PrimaryButton({
  label,
  onPress,
  disabled,
  tone = 'ink',
  accessibilityHint,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  tone?: 'ink' | 'free' | 'swap' | 'danger';
  accessibilityHint?: string;
}) {
  const scale = useRef(new Animated.Value(1)).current;
  const bg =
    tone === 'free'
      ? colors.free
      : tone === 'swap'
        ? colors.swap
        : tone === 'danger'
          ? colors.danger
          : colors.ink;

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint={accessibilityHint}
        accessibilityState={{ disabled: !!disabled }}
        disabled={disabled}
        onPressIn={() =>
          Animated.timing(scale, {
            toValue: 0.98,
            duration: motion.short,
            useNativeDriver: true,
          }).start()
        }
        onPressOut={() =>
          Animated.timing(scale, {
            toValue: 1,
            duration: motion.short,
            useNativeDriver: true,
          }).start()
        }
        onPress={onPress}
        style={[
          styles.primaryBtn,
          { backgroundColor: bg, opacity: disabled ? 0.5 : 1 },
        ]}
      >
        <Text style={styles.primaryBtnText}>{label}</Text>
      </Pressable>
    </Animated.View>
  );
}

export function SecondaryButton({
  label,
  onPress,
  selected,
  disabled,
}: {
  label: string;
  onPress: () => void;
  selected?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected, disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.secondaryBtn,
        selected && styles.secondarySelected,
        disabled && { opacity: 0.5 },
      ]}
    >
      <Text style={[styles.secondaryText, selected && styles.secondaryTextSelected]}>
        {label}
      </Text>
    </Pressable>
  );
}

export function FilterChip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.chip, selected && styles.chipSelected]}
    >
      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text>
    </Pressable>
  );
}

export function Surface({
  children,
  style,
}: {
  children: ReactNode;
  style?: ViewStyle;
}) {
  return <View style={[styles.surface, style]}>{children}</View>;
}

export function Field({
  label,
  ...props
}: { label: string } & TextInputProps) {
  return (
    <View style={{ marginBottom: spacing.sm }}>
      <AppText variant="label" style={{ marginBottom: 6, color: colors.muted }}>
        {label}
      </AppText>
      <TextInput
        {...props}
        placeholderTextColor={colors.mutedSoft}
        accessibilityLabel={label}
        style={[styles.input, props.style]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  primaryBtn: {
    minHeight: touch.min,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    ...elevation.card,
  },
  primaryBtnText: {
    fontFamily: 'SourceSans3_700Bold',
    fontSize: 16,
    color: colors.white,
  },
  secondaryBtn: {
    minHeight: touch.min,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.line,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  secondarySelected: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  secondaryText: {
    fontFamily: 'SourceSans3_600SemiBold',
    fontSize: 15,
    color: colors.ink,
  },
  secondaryTextSelected: { color: colors.white },
  chip: {
    minHeight: 40,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  chipSelected: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  chipText: {
    fontFamily: 'SourceSans3_600SemiBold',
    fontSize: 12,
    color: colors.ink,
  },
  chipTextSelected: { color: colors.white },
  surface: {
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.line,
    padding: spacing.md,
    ...elevation.card,
  },
  input: {
    minHeight: touch.min,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radii.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: 'SourceSans3_400Regular',
    fontSize: 15,
    color: colors.ink,
  },
});
