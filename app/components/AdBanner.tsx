'use client';

import { useState, useEffect } from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import mobileAds, { BannerAd, BannerAdSize, TestIds } from 'react-native-google-mobile-ads';

let adsInitialized = false;

const PROD_BANNER_UNIT_ID =
  process.env.EXPO_PUBLIC_ADMOB_BANNER_ID || 'ca-app-pub-8588411837529501/8680230829';

const AD_UNIT_ID = __DEV__ ? TestIds.ADAPTIVE_BANNER : PROD_BANNER_UNIT_ID;

export function AdBanner() {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    if (Platform.OS === 'web' || adsInitialized) return;
    adsInitialized = true;
    void mobileAds()
      .initialize()
      .catch(() => {});
  }, []);

  if (Platform.OS === 'web' || hidden) {
    return null;
  }

  return (
    <View style={styles.container}>
      <BannerAd
        unitId={AD_UNIT_ID}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        requestOptions={{ requestNonPersonalizedAdsOnly: true }}
        onAdFailedToLoad={() => setHidden(true)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f4f7fb',
    paddingVertical: 4,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
  },
});
