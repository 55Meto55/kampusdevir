'use client';

import { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  TouchableOpacity,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '@/lib/auth';
import { useDrafts } from '@/hooks/useDrafts';
import { cloudItemsRepo } from '@/lib/cloudRepo';
import { draftsRepo } from '@/lib/db';
import { Input } from '@/components/Input';
import { Button } from '@/components/Button';
import { Card, CardSection } from '@/components/Card';
import {
  SHARE_TYPES,
  PICKUP_POINTS,
  ITEM_CATEGORIES,
  type ShareType,
  type PickupPoint,
  type ItemCategory,
} from '@/constants';
import { Colors } from '@/constants/Colors';

export default function ShareScreen() {
  const { user } = useAuth();
  const { createDraft, updateDraft, drafts, isConnected } = useDrafts();

  const defaultPickup: PickupPoint =
    user?.preferred_pickup && (PICKUP_POINTS as readonly string[]).includes(user.preferred_pickup)
      ? (user.preferred_pickup as PickupPoint)
      : PICKUP_POINTS[0];

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ItemCategory>('Ders Kitabı');
  const [shareType, setShareType] = useState<ShareType>('free');
  const [pickupPoint, setPickupPoint] = useState<PickupPoint>(defaultPickup);
  const [imageUri, setImageUri] = useState<string | undefined>(undefined);
  const [submitting, setSubmitting] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [draftId, setDraftId] = useState<number | null>(null);

  useEffect(() => {
    if (!draftId && user?.preferred_pickup) {
      if ((PICKUP_POINTS as readonly string[]).includes(user.preferred_pickup)) {
        setPickupPoint(user.preferred_pickup as PickupPoint);
      }
    }
  }, [user?.preferred_pickup, draftId]);

  // Auto-save draft
  useEffect(() => {
    const timeout = setTimeout(async () => {
      if (title.trim() || description.trim() || imageUri) {
        try {
          if (draftId) {
            await updateDraft(draftId, {
              category,
              title,
              description,
              share_type: shareType,
              pickup_point: pickupPoint,
              image_uri: imageUri,
            });
          } else if (user) {
            const id = await createDraft({
              category,
              title,
              description,
              share_type: shareType,
              pickup_point: pickupPoint,
              image_uri: imageUri,
            });
            setDraftId(id);
          }
        } catch (e) {
          console.error('Auto-save failed:', e);
        }
      }
    }, 1200);
    return () => clearTimeout(timeout);
  }, [title, description, shareType, pickupPoint, imageUri, draftId, user, createDraft, updateDraft]);

  // Load existing draft if any
  useEffect(() => {
    if (drafts.length > 0 && !draftId) {
      const latest = drafts[0];
      setTitle(latest.title);
      setDescription(latest.description);
      setShareType(latest.share_type);
      setPickupPoint(latest.pickup_point);
      setImageUri(latest.image_uri);
      setDraftId(latest.id);
    }
  }, [drafts, draftId]);

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.82,
    });
    if (!result.canceled && result.assets[0]) {
      setImageUri(result.assets[0].uri);
    }
  };

  const takePhoto = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('İzin Gerekli', 'Fotoğraf çekebilmek için kamera izni vermeniz gerekiyor.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.82,
    });
    if (!result.canceled && result.assets[0]) {
      setImageUri(result.assets[0].uri);
    }
  };

  const removeImage = () => {
    setImageUri(undefined);
  };

  const handleSubmit = async () => {
    if (!title.trim()) {
      Alert.alert('Eksik Bilgi', 'Lütfen ilan için bir başlık girin.');
      return;
    }
    if (!description.trim()) {
      Alert.alert('Eksik Bilgi', 'Lütfen eşyanın durumunu anlatan kısa bir açıklama yazın.');
      return;
    }
    if (!user) {
      Alert.alert('Hata', 'Oturum bulunamadı.');
      return;
    }

    setSubmitting(true);
    try {
      if (!isConnected) {
        if (draftId) {
          await updateDraft(draftId, {
            category,
            title: title.trim(),
            description: description.trim(),
            share_type: shareType,
            pickup_point: pickupPoint,
            image_uri: imageUri,
            pending_publish: true,
          });
        } else {
          await draftsRepo.create({
            user_id: user.id,
            category,
            title: title.trim(),
            description: description.trim(),
            share_type: shareType,
            pickup_point: pickupPoint,
            image_uri: imageUri,
            pending_publish: true,
          });
        }
        setDraftId(null);
        Alert.alert(
          'Çevrimdışı Taslak Kaydedildi',
          'İnternet bağlantısı geldiğinde ilanınız otomatik olarak yayınlanacak.',
          [{ text: 'Tamam', onPress: () => router.replace('/(tabs)') }]
        );
      } else {
        await cloudItemsRepo.create({
          owner_id: user.id,
          title: title.trim(),
          description: description.trim(),
          category,
          share_type: shareType,
          status: 'available',
          pickup_point: pickupPoint,
          image_uri: imageUri,
        });
        if (draftId) {
          draftsRepo.delete(draftId);
          setDraftId(null);
        }
        Alert.alert('Tebrikler! 🎉', 'İlanınız kampüs vitrininde yayınlandı.', [
          { text: 'Keşfet’e Dön', onPress: () => router.replace('/(tabs)') },
        ]);
      }

      setTitle('');
      setDescription('');
      setCategory('Ders Kitabı');
      setShareType('free');
      setPickupPoint(defaultPickup);
      setImageUri(undefined);
    } catch (e: any) {
      Alert.alert('Hata', e?.message || 'İlan yayınlanamadı');
      console.error(e);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveDraft = async () => {
    if (!user) return;
    if (!title.trim() && !description.trim()) {
      Alert.alert('Bilgi', 'Taslak kaydetmek için en azından bir başlık veya açıklama girin.');
      return;
    }
    setSavingDraft(true);
    try {
      if (draftId) {
        await updateDraft(draftId, {
          title,
          description,
          share_type: shareType,
          pickup_point: pickupPoint,
          image_uri: imageUri,
          pending_publish: false,
        });
      } else {
        const id = await createDraft({
          title,
          description,
          share_type: shareType,
          pickup_point: pickupPoint,
          image_uri: imageUri,
        });
        setDraftId(id);
      }
      Alert.alert('Taslak Kaydedildi', 'İlan taslağınıza Profil sayfasından istediğiniz zaman ulaşabilirsiniz.');
    } catch {
      Alert.alert('Hata', 'Taslak kaydedilemedi.');
    } finally {
      setSavingDraft(false);
    }
  };

  const handleClearForm = () => {
    if (draftId) {
      draftsRepo.delete(draftId);
      setDraftId(null);
    }
    setTitle('');
    setDescription('');
    setShareType('free');
    setPickupPoint(defaultPickup);
    setImageUri(undefined);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.container}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Top Hero Header */}
          <LinearGradient
            colors={['#0d47a1', '#1565c0', '#1e88e5']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.heroBanner}
          >
            <View style={styles.heroIconWrap}>
              <Ionicons name="sparkles" size={24} color="#ffffff" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.heroTitle}>Yeni İlan Paylaş</Text>
              <Text style={styles.heroSubtitle}>
                Kullanmadığın ders kitabı, not veya ekipmanları kampüs arkadaşlarınla paylaş
              </Text>
            </View>
            {(title.length > 0 || description.length > 0 || imageUri) && (
              <TouchableOpacity onPress={handleClearForm} style={styles.clearBtn}>
                <Ionicons name="refresh" size={18} color="#ffffff" />
              </TouchableOpacity>
            )}
          </LinearGradient>

          {/* Photo Picker Card */}
          <Card style={styles.sectionCard}>
            <CardSection>
              <View style={styles.labelRow}>
                <Text style={styles.sectionLabel}>İlan Fotoğrafı</Text>
                <Text style={styles.optionalTag}>İsteğe Bağlı</Text>
              </View>

              {imageUri ? (
                <View style={styles.imagePreview}>
                  <Image source={{ uri: imageUri }} style={styles.image} resizeMode="cover" />
                  <View style={styles.imageOverlayBar}>
                    <TouchableOpacity onPress={pickImage} style={styles.changePhotoBtn}>
                      <Ionicons name="images-outline" size={16} color="#ffffff" />
                      <Text style={styles.changePhotoText}>Değiştir</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={removeImage} style={styles.removeImageBtn}>
                      <Ionicons name="trash-outline" size={16} color="#ffffff" />
                      <Text style={styles.changePhotoText}>Kaldır</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                <View style={styles.photoOptionsRow}>
                  <TouchableOpacity
                    onPress={takePhoto}
                    style={styles.photoOptionTile}
                    activeOpacity={0.85}
                  >
                    <View style={styles.photoOptionIcon}>
                      <Ionicons name="camera-outline" size={26} color={Colors.primary} />
                    </View>
                    <Text style={styles.photoOptionTitle}>Fotoğraf Çek</Text>
                    <Text style={styles.photoOptionSub}>Kamerayı Aç</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={pickImage}
                    style={styles.photoOptionTile}
                    activeOpacity={0.85}
                  >
                    <View style={styles.photoOptionIcon}>
                      <Ionicons name="images-outline" size={26} color={Colors.primary} />
                    </View>
                    <Text style={styles.photoOptionTitle}>Galeriden Seç</Text>
                    <Text style={styles.photoOptionSub}>Albümden Yükle</Text>
                  </TouchableOpacity>
                </View>
              )}
            </CardSection>
          </Card>

          {/* Details Card */}
          <Card style={styles.sectionCard}>
            <CardSection>
              <Input
                label="İlan Başlığı *"
                placeholder="Örn: Thomas Calculus 1-2 Ders Kitabı"
                value={title}
                onChangeText={setTitle}
                autoCapitalize="sentences"
                leftIcon="pricetag-outline"
              />
            </CardSection>

            <CardSection divider>
              <Input
                label="Detaylı Açıklama *"
                placeholder="Eşyanın temizlik durumu, baskı yılı veya takasta ne aradığınızı yazın..."
                value={description}
                onChangeText={setDescription}
                multiline
                numberOfLines={4}
                leftIcon="document-text-outline"
              />
            </CardSection>

            <CardSection divider>
              <Text style={styles.sectionLabel}>Kategori *</Text>
              <View style={styles.pickupGrid}>
                {ITEM_CATEGORIES.map(cat => {
                  const selected = category === cat;
                  return (
                    <TouchableOpacity
                      key={cat}
                      onPress={() => setCategory(cat)}
                      style={[styles.pickupChip, selected && styles.pickupChipActive]}
                      activeOpacity={0.85}
                    >
                      <Ionicons
                        name={selected ? 'pricetag' : 'pricetag-outline'}
                        size={14}
                        color={selected ? '#ffffff' : Colors.primary}
                      />
                      <Text style={[styles.pickupLabel, selected && styles.pickupLabelActive]}>
                        {cat}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </CardSection>

            <CardSection divider>
              <Text style={styles.sectionLabel}>Paylaşım Türü *</Text>
              <View style={styles.shareTypeButtons}>
                {SHARE_TYPES.map(type => {
                  const active = shareType === type;
                  return (
                    <TouchableOpacity
                      key={type}
                      onPress={() => setShareType(type)}
                      style={[styles.shareTypeCard, active && styles.shareTypeCardActive]}
                      activeOpacity={0.88}
                    >
                      <View
                        style={[
                          styles.shareTypeIconCircle,
                          active && styles.shareTypeIconCircleActive,
                        ]}
                      >
                        <Ionicons
                          name={type === 'free' ? 'gift-outline' : 'swap-horizontal-outline'}
                          size={20}
                          color={active ? '#ffffff' : Colors.primary}
                        />
                      </View>
                      <Text style={[styles.shareTypeLabel, active && styles.shareTypeLabelActive]}>
                        {type === 'free' ? 'Ücretsiz Hibe' : 'Takaslık'}
                      </Text>
                      <Text style={[styles.shareTypeHint, active && styles.shareTypeHintActive]}>
                        {type === 'free' ? 'Karşılıksız devret' : 'Başka eşyayla değiştir'}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </CardSection>

            <CardSection divider>
              <Text style={styles.sectionLabel}>Kampüs Teslim Noktası *</Text>
              <View style={styles.pickupGrid}>
                {PICKUP_POINTS.map(point => {
                  const selected = pickupPoint === point;
                  return (
                    <TouchableOpacity
                      key={point}
                      onPress={() => setPickupPoint(point)}
                      style={[styles.pickupChip, selected && styles.pickupChipActive]}
                      activeOpacity={0.85}
                    >
                      <Ionicons
                        name={selected ? 'location' : 'location-outline'}
                        size={16}
                        color={selected ? '#ffffff' : Colors.primary}
                      />
                      <Text style={[styles.pickupLabel, selected && styles.pickupLabelActive]}>
                        {point}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </CardSection>
          </Card>

          {!isConnected && (
            <View style={styles.offlineBanner}>
              <Ionicons name="cloud-offline-outline" size={20} color={Colors.warning} />
              <Text style={styles.offlineText}>
                Çevrimdışı moddasınız. İlanınız taslak olarak kaydedilir ve internet geldiğinde yayınlanır.
              </Text>
            </View>
          )}

          {/* Bottom Action Buttons (Fixed Layout - Full Clear Labels) */}
          <View style={styles.actionsContainer}>
            <Button
              variant="primary"
              size="lg"
              fullWidth
              loading={submitting}
              onPress={handleSubmit}
              leftIcon={<Ionicons name="paper-plane" size={18} color="#ffffff" />}
            >
              {submitting ? 'Yayınlanıyor...' : 'İlanı Hemen Yayınla'}
            </Button>

            <Button
              variant="secondary"
              size="md"
              fullWidth
              loading={savingDraft}
              onPress={handleSaveDraft}
              leftIcon={<Ionicons name="bookmark-outline" size={18} color={Colors.primary} />}
            >
              Taslak Olarak Kaydet
            </Button>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f4f7fb' },
  container: { flex: 1 },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 36,
    gap: 14,
  },
  heroBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 18,
    borderRadius: 20,
  },
  heroIconWrap: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#ffffff',
    fontFamily: 'SourceSans3_700Bold',
  },
  heroSubtitle: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.88)',
    marginTop: 2,
    lineHeight: 18,
    fontFamily: 'SourceSans3_400Regular',
  },
  clearBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionCard: {
    padding: 0,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#e6edf5',
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1e293b',
    fontFamily: 'SourceSans3_600SemiBold',
    marginBottom: 10,
  },
  optionalTag: {
    fontSize: 12,
    color: '#64748b',
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
    marginBottom: 10,
  },
  photoOptionsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  photoOptionTile: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#93c5fd',
    backgroundColor: '#f8fbff',
    gap: 6,
  },
  photoOptionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#e0edff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoOptionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0d47a1',
    fontFamily: 'SourceSans3_600SemiBold',
  },
  photoOptionSub: {
    fontSize: 12,
    color: '#64748b',
    fontFamily: 'SourceSans3_400Regular',
  },
  imagePreview: {
    position: 'relative',
    width: '100%',
    aspectRatio: 4 / 3,
    maxHeight: 260,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#e2e8f0',
  },
  image: { width: '100%', height: '100%' },
  imageOverlayBar: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    flexDirection: 'row',
    gap: 8,
  },
  changePhotoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(15,23,42,0.75)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
  },
  removeImageBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(198,40,40,0.88)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
  },
  changePhotoText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  shareTypeButtons: { flexDirection: 'row', gap: 12 },
  shareTypeCard: {
    flex: 1,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#dbe4f0',
    backgroundColor: '#f8fafc',
    gap: 4,
  },
  shareTypeCardActive: {
    borderColor: Colors.primary,
    backgroundColor: '#eff6ff',
  },
  shareTypeIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#dbeafe',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  shareTypeIconCircleActive: {
    backgroundColor: Colors.primary,
  },
  shareTypeLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1e293b',
    fontFamily: 'SourceSans3_700Bold',
  },
  shareTypeLabelActive: { color: Colors.primary },
  shareTypeHint: {
    fontSize: 12,
    color: '#64748b',
    fontFamily: 'SourceSans3_400Regular',
  },
  shareTypeHintActive: { color: '#1e40af' },
  pickupGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pickupChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1.2,
    borderColor: '#cbd5e1',
    backgroundColor: '#ffffff',
  },
  pickupChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  pickupLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
    fontFamily: 'SourceSans3_600SemiBold',
  },
  pickupLabelActive: { color: '#ffffff' },
  actionsContainer: {
    gap: 10,
    paddingTop: 4,
  },
  offlineBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    backgroundColor: '#fffbeb',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#fde68a',
  },
  offlineText: {
    fontSize: 13,
    color: '#92400e',
    fontFamily: 'SourceSans3_400Regular',
    flex: 1,
    lineHeight: 18,
  },
});
