'use client';

import { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import mobileAds, { BannerAd, BannerAdSize, TestIds } from 'react-native-google-mobile-ads';

let initPromise: Promise<unknown> | null = null;

function ensureMobileAdsInitialized(): Promise<unknown> {
  if (!initPromise) {
    initPromise = mobileAds()
      .initialize()
      .catch(() => null);
  }
  return initPromise;
}

const PROD_BANNER_UNIT_ID =
  process.env.EXPO_PUBLIC_ADMOB_BANNER_ID || 'ca-app-pub-8588411837529501/8680230829';

const AD_UNIT_ID = __DEV__ ? TestIds.ADAPTIVE_BANNER : PROD_BANNER_UNIT_ID;

const MAX_RETRIES = 4;
const RETRY_DELAY_MS = 12000;

export function AdBanner() {
  const [sdkReady, setSdkReady] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [gaveUp, setGaveUp] = useState(false);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    let mounted = true;
    void ensureMobileAdsInitialized().then(() => {
      if (mounted) setSdkReady(true);
    });
    return () => {
      mounted = false;
      if (retryTimerRef.current) {
        clearTimeout(retryTimerRef.current);
      }
    };
  }, []);

  if (Platform.OS === 'web' || !sdkReady || gaveUp) {
    return null;
  }

  return (
    <View style={loaded ? styles.container : styles.loadingContainer}>
      <BannerAd
        key={`banner-${retryCount}`}
        unitId={AD_UNIT_ID}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        onAdLoaded={() => {
          setLoaded(true);
        }}
        onAdFailedToLoad={() => {
          setLoaded(false);
          if (retryCount < MAX_RETRIES) {
            if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
            retryTimerRef.current = setTimeout(() => {
              setRetryCount(prev => prev + 1);
            }, RETRY_DELAY_MS);
          } else {
            setGaveUp(true);
          }
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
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
