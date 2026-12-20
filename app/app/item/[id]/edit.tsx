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
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '@/lib/auth';
import { cloudItemsRepo } from '@/lib/cloudRepo';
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

export default function EditItemScreen() {
  const { id } = useLocalSearchParams();
  const itemId = parseInt(id as string, 10);
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ItemCategory>('Diğer');
  const [shareType, setShareType] = useState<ShareType>('free');
  const [pickupPoint, setPickupPoint] = useState<PickupPoint>(PICKUP_POINTS[0]);
  const [imageUri, setImageUri] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const item = await cloudItemsRepo.findById(itemId);
        if (!active) return;
        if (!item) {
          Alert.alert('Bulunamadı', 'İlan bulunamadı.', [{ text: 'Tamam', onPress: () => router.back() }]);
          return;
        }
        if (user && item.owner_id !== user.id) {
          Alert.alert('Yetkisiz', 'Yalnızca kendi ilanınızı düzenleyebilirsiniz.', [
            { text: 'Tamam', onPress: () => router.back() },
          ]);
          return;
        }
        setTitle(item.title);
        setDescription(item.description);
        setCategory(
          item.category && (ITEM_CATEGORIES as readonly string[]).includes(item.category)
            ? (item.category as ItemCategory)
            : 'Diğer'
        );
        setShareType(item.share_type);
        setPickupPoint(item.pickup_point);
        setImageUri(item.image_uri || null);
      } catch (e: any) {
        Alert.alert('Hata', e?.message || 'İlan yüklenemedi.');
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [itemId, user]);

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

  const handleSave = async () => {
    if (!title.trim()) {
      Alert.alert('Eksik Bilgi', 'Lütfen ilan başlığı girin.');
      return;
    }
    if (!description.trim()) {
      Alert.alert('Eksik Bilgi', 'Lütfen açıklama girin.');
      return;
    }

    setSaving(true);
    try {
      await cloudItemsRepo.update(itemId, {
        title: title.trim(),
        description: description.trim(),
        category,
        share_type: shareType,
        pickup_point: pickupPoint,
        image_uri: imageUri ?? undefined,
      });
      Alert.alert('Güncellendi', 'İlan bilgileriniz başarıyla kaydedildi.', [
        { text: 'Tamam', onPress: () => router.back() },
      ]);
    } catch (e: any) {
      Alert.alert('Hata', e?.message || 'İlan güncellenemedi.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.topBar}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color="#0f172a" />
          </TouchableOpacity>
          <Text style={styles.topBarTitle}>İlanı Düzenle</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#0f172a" />
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>İlanı Düzenle</Text>
        <View style={{ width: 40 }} />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <Card style={styles.sectionCard}>
            <CardSection>
              <Text style={styles.sectionLabel}>İlan Fotoğrafı</Text>
              {imageUri ? (
                <View style={styles.imagePreview}>
                  <Image source={{ uri: imageUri }} style={styles.image} resizeMode="cover" />
                  <View style={styles.imageOverlayBar}>
                    <TouchableOpacity onPress={pickImage} style={styles.changePhotoBtn}>
                      <Ionicons name="images-outline" size={16} color="#ffffff" />
                      <Text style={styles.changePhotoText}>Değiştir</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => setImageUri(null)} style={styles.removeImageBtn}>
                      <Ionicons name="trash-outline" size={16} color="#ffffff" />
                      <Text style={styles.changePhotoText}>Kaldır</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                <TouchableOpacity onPress={pickImage} style={styles.addPhotoBox}>
                  <Ionicons name="images-outline" size={26} color={Colors.primary} />
                  <Text style={styles.addPhotoText}>Galeriden Fotoğraf Seç</Text>
                </TouchableOpacity>
              )}
            </CardSection>
          </Card>

          <Card style={styles.sectionCard}>
            <CardSection>
              <Input
                label="İlan Başlığı *"
                value={title}
                onChangeText={setTitle}
                leftIcon="pricetag-outline"
              />
            </CardSection>

            <CardSection divider>
              <Input
                label="Açıklama *"
                value={description}
                onChangeText={setDescription}
                multiline
                numberOfLines={4}
                leftIcon="document-text-outline"
              />
            </CardSection>

            <CardSection divider>
              <Text style={styles.sectionLabel}>Kategori *</Text>
              <View style={styles.chipWrap}>
                {ITEM_CATEGORIES.map(cat => {
                  const active = category === cat;
                  return (
                    <TouchableOpacity
                      key={cat}
                      onPress={() => setCategory(cat)}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>{cat}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </CardSection>

            <CardSection divider>
              <Text style={styles.sectionLabel}>Paylaşım Türü *</Text>
              <View style={styles.row}>
                {SHARE_TYPES.map(type => {
                  const active = shareType === type;
                  return (
                    <TouchableOpacity
                      key={type}
                      onPress={() => setShareType(type)}
                      style={[styles.typeBtn, active && styles.typeBtnActive]}
                    >
                      <Ionicons
                        name={type === 'free' ? 'gift-outline' : 'swap-horizontal-outline'}
                        size={18}
                        color={active ? '#ffffff' : Colors.primary}
                      />
                      <Text style={[styles.typeLabel, active && styles.typeLabelActive]}>
                        {type === 'free' ? 'Ücretsiz Hibe' : 'Takaslık'}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </CardSection>

            <CardSection divider>
              <Text style={styles.sectionLabel}>Kampüs Teslim Noktası *</Text>
              <View style={styles.chipWrap}>
                {PICKUP_POINTS.map(point => {
                  const active = pickupPoint === point;
                  return (
                    <TouchableOpacity
                      key={point}
                      onPress={() => setPickupPoint(point)}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Ionicons
                        name={active ? 'location' : 'location-outline'}
                        size={14}
                        color={active ? '#ffffff' : Colors.primary}
                      />
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>{point}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </CardSection>
          </Card>

          <Button
            variant="primary"
            size="lg"
            fullWidth
            loading={saving}
            onPress={handleSave}
            leftIcon={<Ionicons name="checkmark-circle" size={18} color="#ffffff" />}
          >
            {saving ? 'Kaydediliyor...' : 'Değişiklikleri Kaydet'}
          </Button>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f4f7fb' },
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0f172a',
    fontFamily: 'SourceSans3_700Bold',
  },
  scrollContent: { padding: 16, paddingBottom: 40, gap: 14 },
  sectionCard: {
    padding: 0,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#e6edf5',
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1e293b',
    fontFamily: 'SourceSans3_600SemiBold',
    marginBottom: 10,
  },
  imagePreview: {
    position: 'relative',
    width: '100%',
    aspectRatio: 4 / 3,
    maxHeight: 260,
    borderRadius: 14,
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
  changePhotoText: { color: '#ffffff', fontSize: 12, fontWeight: '700' },
  addPhotoBox: {
    height: 110,
    borderRadius: 14,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#93c5fd',
    backgroundColor: '#f8fbff',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  addPhotoText: { fontSize: 14, fontWeight: '600', color: Colors.primary },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1.2,
    borderColor: '#cbd5e1',
    backgroundColor: '#ffffff',
  },
  chipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipText: { fontSize: 13, fontWeight: '600', color: '#334155' },
  chipTextActive: { color: '#ffffff' },
  row: { flexDirection: 'row', gap: 10 },
  typeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#cbd5e1',
    backgroundColor: '#ffffff',
  },
  typeBtnActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  typeLabel: { fontSize: 14, fontWeight: '700', color: '#1e293b' },
  typeLabelActive: { color: '#ffffff' },
});
