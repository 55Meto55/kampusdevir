import { Redirect, Tabs } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useAppBootstrap } from '../../src/hooks/useAppBootstrap';
import { colors, touch } from '../../src/theme';

function TabLabel({ label, focused }: { label: string; focused: boolean }) {
  return (
    <View style={styles.tabItem}>
      <View style={[styles.indicator, focused && styles.indicatorOn]} />
      <Text
        style={[styles.tabText, { color: focused ? colors.ink : colors.mutedSoft }]}
        accessibilityElementsHidden
        importantForAccessibility="no"
      >
        {label}
      </Text>
    </View>
  );
}

export default function TabsLayout() {
  const { ready, needsAuth, needsProfile, error } = useAppBootstrap();

  if (error) {
    return (
      <View style={styles.gate}>
        <Text style={{ color: colors.danger, fontFamily: 'SourceSans3_600SemiBold' }}>
          {error}
        </Text>
      </View>
    );
  }

  if (!ready) {
    return (
      <View style={styles.gate}>
        <ActivityIndicator color={colors.ink} />
      </View>
    );
  }

  if (needsAuth) {
    return <Redirect href="/auth" />;
  }

  if (needsProfile) {
    return <Redirect href="/onboarding" />;
  }

  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.canvas },
        headerTintColor: colors.ink,
        headerTitleStyle: { fontFamily: 'SourceSans3_700Bold', fontSize: 17 },
        headerShadowVisible: false,
        tabBarStyle: {
          backgroundColor: colors.white,
          borderTopColor: colors.line,
          borderTopWidth: 1,
          height: 72,
          paddingTop: 0,
        },
        tabBarActiveTintColor: colors.ink,
        tabBarInactiveTintColor: colors.mutedSoft,
        tabBarShowLabel: true,
        sceneStyle: { backgroundColor: colors.canvas },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Keşfet',
          tabBarAccessibilityLabel: 'Keşfet',
          tabBarLabel: ({ focused }) => <TabLabel label="Keşfet" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="paylas"
        options={{
          title: 'Paylaş',
          tabBarAccessibilityLabel: 'Paylaş',
          tabBarLabel: ({ focused }) => <TabLabel label="Paylaş" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="hareketler"
        options={{
          title: 'Hareketler',
          tabBarAccessibilityLabel: 'Hareketler',
          tabBarLabel: ({ focused }) => <TabLabel label="Hareketler" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="profil"
        options={{
          title: 'Profil',
          tabBarAccessibilityLabel: 'Profil',
          tabBarLabel: ({ focused }) => <TabLabel label="Profil" focused={focused} />,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  gate: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.canvas,
  },
  tabItem: {
    alignItems: 'center',
    justifyContent: 'flex-start',
    minHeight: touch.min,
    minWidth: 64,
    paddingTop: 4,
  },
  indicator: {
    width: 44,
    height: 2,
    borderRadius: 1,
    backgroundColor: 'transparent',
    marginBottom: 10,
  },
  indicatorOn: { backgroundColor: colors.ink },
  tabText: {
    fontFamily: 'SourceSans3_600SemiBold',
    fontSize: 12,
    lineHeight: 16,
  },
});
