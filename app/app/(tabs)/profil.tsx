'use client';

import { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  TouchableOpacity,
  Image,
  RefreshControl,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '@/lib/auth';
import { useDrafts } from '@/hooks/useDrafts';
import { useMyItems } from '@/hooks/useItems';
import { Card, CardSection } from '@/components/Card';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { StatusBadge, ShareTypeBadge, CompositeTrustBadge } from '@/components/Badge';
import { PICKUP_POINTS } from '@/constants';
import { Colors } from '@/constants/Colors';
import { formatRelativeTime } from '@/lib/utils';
import type { Item } from '@/types';

const CLASS_YEARS = [
  'Hazırlık',
  '1. Sınıf',
  '2. Sınıf',
  '3. Sınıf',
  '4. Sınıf',
  'Yüksek Lisans',
  'Doktora',
];

const QUICK_DEPARTMENTS = [
  'Bilgisayar Mühendisliği',
  'Elektrik-Elektronik Müh.',
  'Makine Mühendisliği',
  'Mimarlık ve Tasarım',
  'İşletme / İktisat',
  'Eğitim Fakültesi',
  'Tıp / Sağlık Bilimleri',
];

export default function ProfileScreen() {
  const { user, updateProfile, refreshUser, logout, deleteAccount } = useAuth();
  const { drafts, publishDraft, deleteDraft, isConnected } = useDrafts();
  const { items: myItems, refetch: refetchItems } = useMyItems();

  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState(user?.display_name || '');
  const [editAvatar, setEditAvatar] = useState<string | null>(user?.avatar_uri ?? null);
  const [editDepartment, setEditDepartment] = useState(user?.department || '');
  const [editClassYear, setEditClassYear] = useState(user?.class_year || '');
  const [editPickup, setEditPickup] = useState(user?.preferred_pickup || PICKUP_POINTS[0]);
  const [editBio, setEditBio] = useState(user?.bio || '');
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!editing && user) {
      setEditName(user.display_name || '');
      setEditAvatar(user.avatar_uri ?? null);
      setEditDepartment(user.department || '');
      setEditClassYear(user.class_year || '');
      setEditPickup(user.preferred_pickup || PICKUP_POINTS[0]);
      setEditBio(user.bio || '');
    }
  }, [user, editing]);

  useFocusEffect(
    useCallback(() => {
      void refetchItems();
      void refreshUser();
    }, [refetchItems, refreshUser])
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([refetchItems(), refreshUser()]);
    setRefreshing(false);
  }, [refetchItems, refreshUser]);

  const startEditing = () => {
    setEditName(user?.display_name || '');
    setEditAvatar(user?.avatar_uri ?? null);
    setEditDepartment(user?.department || '');
    setEditClassYear(user?.class_year || '');
    setEditPickup(user?.preferred_pickup || PICKUP_POINTS[0]);
    setEditBio(user?.bio || '');
    setEditing(true);
  };

  const handleSaveProfile = async () => {
    if (editName.trim().length < 2) {
      Alert.alert('Eksik Bilgi', 'Görünen adınız en az 2 karakter olmalıdır.');
      return;
    }
    setSaving(true);
    try {
      await updateProfile({
        display_name: editName.trim(),
        avatar_uri: editAvatar,
        department: editDepartment.trim() || null,
        class_year: editClassYear || null,
        preferred_pickup: editPickup || null,
        bio: editBio.trim() || null,
      });
      setEditing(false);
      Alert.alert('Profil Güncellendi', 'Kampüs profil bilgileriniz başarıyla kaydedildi.');
    } catch (e: any) {
      Alert.alert('Hata', e?.message || 'Profil kaydedilemedi.');
    } finally {
      setSaving(false);
    }
  };

  const pickAvatarFromGallery = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      setEditAvatar(result.assets[0].uri);
    }
  };

  const takeAvatarPhoto = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('İzin Gerekli', 'Kamera kullanmak için izin vermelisiniz.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      setEditAvatar(result.assets[0].uri);
    }
  };

  const handleAvatarMenu = () => {
    Alert.alert('Profil Fotoğrafı', 'Profil fotoğrafınızı nasıl güncellemek istersiniz?', [
      { text: 'Galeriden Seç', onPress: pickAvatarFromGallery },
      { text: 'Fotoğraf Çek', onPress: takeAvatarPhoto },
      ...(editAvatar
        ? [{ text: 'Fotoğrafı Kaldır', style: 'destructive' as const, onPress: () => setEditAvatar(null) }]
        : []),
      { text: 'Vazgeç', style: 'cancel' },
    ]);
  };

  const handlePublishDraft = async (draftId: number) => {
    try {
      await publishDraft(draftId);
      Alert.alert('Yayınlandı', 'Taslak ilanınız kampüs vitrininde yayınlandı.');
      void refetchItems();
    } catch {
      Alert.alert('Hata', 'Taslak yayınlanamadı.');
    }
  };

  const handleDeleteDraft = (draftId: number) => {
    Alert.alert('Taslağı Sil', 'Bu taslağı silmek istediğinizden emin misiniz?', [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Sil', style: 'destructive', onPress: () => deleteDraft(draftId) },
    ]);
  };

  const handleSecurityInfo = () => {
    Alert.alert(
      'Hesap Güvenliği (.edu.tr)',
      `• Doğrulanmış E-posta: ${user?.edu_email}\n• Kampüs Alan Adı: ${user?.university_domain}\n• Verileriniz Supabase RLS (Row-Level Security) politikaları ile korunmaktadır.\n• Teslimatları her zaman gündüz saatlerinde kampüs ortak noktalarında gerçekleştirin.`
    );
  };

  const handleAboutInfo = () => {
    Alert.alert(
      'KampüsDevir v1.1.0 — Pala Stüdyo',
      'Pala Stüdyo tarafından geliştirilen; üniversite öğrencileri arasında ders kitabı, not ve ekipmanların güvenli şekilde ücretsiz paylaşılmasını veya takas edilmesini sağlayan kampüs dayanışma platformu.',
      [
        {
          text: 'Gizlilik Politikası',
          onPress: () =>
            void Linking.openURL(
              'https://github.com/55Meto55/kampusdevir/blob/master/docs/gizlilik-politikasi.md'
            ),
        },
        { text: 'Kapat', style: 'cancel' },
      ]
    );
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Hesabı Kalıcı Olarak Sil (KVKK)',
      'Hesabınız, paylaştığınız tüm ilanlar, talepler ve sohbet geçmişiniz kalıcı olarak silinecektir. Bu işlem geri alınamaz.',
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Devam Et',
          style: 'destructive',
          onPress: () => {
            Alert.alert(
              'Son Onay',
              'Hesabınızı kalıcı olarak silmek istediğinizden kesinlikle emin misiniz?',
              [
                { text: 'İptal', style: 'cancel' },
                {
                  text: 'Evet, Hesabımı Sil',
                  style: 'destructive',
                  onPress: async () => {
                    try {
                      await deleteAccount();
                      Alert.alert('Hesap Silindi', 'Tüm verileriniz KVKK kapsamında kalıcı olarak silindi.');
                    } catch (e: any) {
                      Alert.alert('Hata', e?.message || 'Hesap silinemedi. Lütfen tekrar deneyin.');
                    }
                  },
                },
              ]
            );
          },
        },
      ]
    );
  };

  const handleLogout = () => {
    Alert.alert('Çıkış Yap', 'Hesabınızdan çıkış yapmak istediğinizden emin misiniz?', [
      { text: 'İptal', style: 'cancel' },
      { text: 'Çıkış Yap', style: 'destructive', onPress: logout },
    ]);
  };

  const activeAvatar = editing ? editAvatar : user?.avatar_uri;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[Colors.primary]} />
        }
      >
        {/* Top Hero Profile Card */}
        <LinearGradient
          colors={['#0d47a1', '#1565c0', '#1e88e5']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroCard}
        >
          <View style={styles.heroTopRow}>
            <TouchableOpacity
              onPress={editing ? handleAvatarMenu : startEditing}
              style={styles.avatarContainer}
              activeOpacity={0.85}
            >
              {activeAvatar ? (
                <Image source={{ uri: activeAvatar }} style={styles.avatarImg} />
              ) : (
                <View style={styles.avatarFallback}>
                  <Text style={styles.avatarInitial}>
                    {user?.display_name?.charAt(0).toUpperCase() || 'Ö'}
                  </Text>
                </View>
              )}
              <View style={styles.cameraBadge}>
                <Ionicons name="camera" size={14} color={Colors.primary} />
              </View>
            </TouchableOpacity>

            <View style={styles.heroInfo}>
              <Text style={styles.heroName}>{user?.display_name || 'Öğrenci'}</Text>
              <View style={styles.verifiedRow}>
                <Ionicons name="checkmark-circle" size={15} color="#86efac" />
                <Text style={styles.heroEmail}>{user?.edu_email || ''}</Text>
              </View>

              {(user?.department || user?.class_year) && (
                <View style={styles.deptBadge}>
                  <Ionicons name="school-outline" size={13} color="#ffffff" />
                  <Text style={styles.deptBadgeText}>
                    {[user?.department, user?.class_year].filter(Boolean).join(' • ')}
                  </Text>
                </View>
              )}
            </View>
          </View>

          {user?.bio ? <Text style={styles.heroBio}>“{user.bio}”</Text> : null}

          {user?.preferred_pickup ? (
            <View style={styles.heroPickupRow}>
              <Ionicons name="location" size={14} color="#bfdbfe" />
              <Text style={styles.heroPickupText}>
                Varsayılan Teslim Noktası: {user.preferred_pickup}
              </Text>
            </View>
          ) : null}

          {/* Stats Strip */}
          <View style={styles.statsStrip}>
            <View style={styles.statBox}>
              <Text style={styles.statNumber}>{myItems.length}</Text>
              <Text style={styles.statLabel}>İlanlarım</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statBox}>
              <Text style={styles.statNumber}>{user?.completed_deliveries ?? 0}</Text>
              <Text style={styles.statLabel}>Teslim</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statBox}>
              <Text style={styles.statNumber}>{user?.trust_score ?? 100}</Text>
              <Text style={styles.statLabel}>Güven Puanı</Text>
            </View>
          </View>

          <CompositeTrustBadge
            eduEmail={user?.edu_email}
            trustScore={user?.trust_score ?? 100}
            completedDeliveries={user?.completed_deliveries ?? 0}
            openReportsCount={user?.open_reports_count ?? 0}
            compact
          />

          {!editing && (
            <TouchableOpacity
              onPress={startEditing}
              style={styles.editHeroBtn}
              activeOpacity={0.88}
            >
              <Ionicons name="create-outline" size={18} color={Colors.primary} />
              <Text style={styles.editHeroBtnText}>Profil Bilgilerini Düzenle</Text>
            </TouchableOpacity>
          )}
        </LinearGradient>

        {/* Detailed Profile Edit Card */}
        {editing && (
          <Card style={styles.editFormCard}>
            <CardSection divider>
              <View style={styles.editHeaderRow}>
                <View>
                  <Text style={styles.editFormTitle}>Detaylı Profil Düzenleme</Text>
                  <Text style={styles.editFormSub}>
                    Kampüs arkadaşlarının sizi daha iyi tanıması için bilgilerinizi tamamlayın
                  </Text>
                </View>
              </View>
            </CardSection>

            <CardSection divider>
              <TouchableOpacity
                onPress={handleAvatarMenu}
                style={styles.photoEditBar}
                activeOpacity={0.85}
              >
                <Ionicons name="camera-outline" size={20} color={Colors.primary} />
                <Text style={styles.photoEditText}>
                  {editAvatar ? 'Profil Fotoğrafını Değiştir / Kaldır' : 'Profil Fotoğrafı Ekle'}
                </Text>
                <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
              </TouchableOpacity>

              <Input
                label="Ad Soyad *"
                placeholder="Adınız ve Soyadınız"
                value={editName}
                onChangeText={setEditName}
                autoCapitalize="words"
                leftIcon="person-outline"
                containerStyle={{ marginTop: 12 }}
              />
            </CardSection>

            <CardSection divider>
              <Input
                label="Fakülte / Bölüm"
                placeholder="Örn: Bilgisayar Mühendisliği"
                value={editDepartment}
                onChangeText={setEditDepartment}
                autoCapitalize="words"
                leftIcon="school-outline"
              />
              <Text style={styles.quickSelectHint}>Hızlı Bölüm Seçimi:</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.horizontalChips}
              >
                {QUICK_DEPARTMENTS.map(dept => {
                  const active = editDepartment === dept;
                  return (
                    <TouchableOpacity
                      key={dept}
                      onPress={() => setEditDepartment(dept)}
                      style={[styles.miniChip, active && styles.miniChipActive]}
                    >
                      <Text style={[styles.miniChipText, active && styles.miniChipTextActive]}>
                        {dept}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </CardSection>

            <CardSection divider>
              <Text style={styles.fieldLabel}>Sınıf / Dönem</Text>
              <View style={styles.wrapChips}>
                {CLASS_YEARS.map(yr => {
                  const active = editClassYear === yr;
                  return (
                    <TouchableOpacity
                      key={yr}
                      onPress={() => setEditClassYear(active ? '' : yr)}
                      style={[styles.choiceChip, active && styles.choiceChipActive]}
                    >
                      <Text style={[styles.choiceChipText, active && styles.choiceChipTextActive]}>
                        {yr}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </CardSection>

            <CardSection divider>
              <Text style={styles.fieldLabel}>Varsayılan Kampüs Teslim Noktası</Text>
              <Text style={styles.fieldSubLabel}>
                Yeni ilan paylaşırken bu teslim noktası otomatik seçilir
              </Text>
              <View style={styles.wrapChips}>
                {PICKUP_POINTS.map(pt => {
                  const active = editPickup === pt;
                  return (
                    <TouchableOpacity
                      key={pt}
                      onPress={() => setEditPickup(pt)}
                      style={[styles.choiceChip, active && styles.choiceChipActive]}
                    >
                      <Ionicons
                        name="location-outline"
                        size={14}
                        color={active ? '#ffffff' : Colors.primary}
                      />
                      <Text style={[styles.choiceChipText, active && styles.choiceChipTextActive]}>
                        {pt}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </CardSection>

            <CardSection divider>
              <Input
                label="Hakkımda & Paylaşım Notu"
                placeholder="Örn: Mühendislik kitaplarını alt dönemlerle paylaşıyorum, çizim ekipmanları takasına açığım..."
                value={editBio}
                onChangeText={setEditBio}
                multiline
                numberOfLines={3}
                maxLength={220}
                leftIcon="chatbubble-ellipses-outline"
                helperText={`${editBio.length}/220 karakter`}
              />
            </CardSection>

            <CardSection>
              <View style={styles.editActionButtons}>
                <Button
                  variant="primary"
                  size="lg"
                  fullWidth
                  loading={saving}
                  onPress={handleSaveProfile}
                  leftIcon={<Ionicons name="checkmark-circle" size={19} color="#ffffff" />}
                >
                  Değişiklikleri Kaydet
                </Button>
                <Button
                  variant="outline"
                  size="md"
                  fullWidth
                  disabled={saving}
                  onPress={() => setEditing(false)}
                >
                  Vazgeç
                </Button>
              </View>
            </CardSection>
          </Card>
        )}

        {/* My Items */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Yayınladığım İlanlar</Text>
          <Text style={styles.sectionCount}>{myItems.length} ilan</Text>
        </View>

        {myItems.length === 0 ? (
          <Card style={styles.emptyCard}>
            <View style={styles.emptyState}>
              <View style={styles.emptyIconCircle}>
                <Ionicons name="cube-outline" size={32} color={Colors.primary} />
              </View>
              <Text style={styles.emptyTitle}>Henüz aktif ilanınız yok</Text>
              <Text style={styles.emptyText}>
                Kullanmadığınız ders kitaplarını veya ekipmanları paylaşarak başlayın
              </Text>
              <Button
                variant="primary"
                onPress={() => router.push('/(tabs)/paylas')}
                style={{ marginTop: 8 }}
              >
                Yeni İlan Oluştur
              </Button>
            </View>
          </Card>
        ) : (
          <View style={styles.itemsList}>
            {myItems.map(item => (
              <MyItemCard key={item.id} item={item} />
            ))}
          </View>
        )}

        {/* Drafts */}
        {drafts.length > 0 && (
          <>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Kayıtlı Taslaklar</Text>
              <Text style={styles.sectionCount}>{drafts.length} taslak</Text>
            </View>
            <View style={styles.draftsList}>
              {drafts.map(draft => (
                <DraftCard
                  key={draft.id}
                  draft={draft}
                  onPublish={() => handlePublishDraft(draft.id)}
                  onDelete={() => handleDeleteDraft(draft.id)}
                  isConnected={isConnected}
                />
              ))}
            </View>
          </>
        )}

        {/* Settings & Support */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Ayarlar & Destek</Text>
        </View>
        <Card style={styles.settingsCard}>
          <SettingsRow
            icon="notifications-outline"
            title="Bildirimler"
            subtitle="Talep, teslimat ve kampüs duyuruları"
            onPress={() => router.push('/bildirimler')}
          />
          <SettingsRow
            icon="help-buoy-outline"
            title="Yardım & Destek (SSS)"
            subtitle="Nasıl çalışır, sıkça sorulan sorular ve iletişim"
            onPress={() => router.push('/yardim')}
          />
          <SettingsRow
            icon="shield-checkmark-outline"
            title="Hesap Güvenliği"
            subtitle=".edu.tr doğrulaması ve güvenli teslim kuralları"
            onPress={handleSecurityInfo}
          />
          <SettingsRow
            icon="document-text-outline"
            title="KVKK & Topluluk Kuralları"
            subtitle="Kişisel verilerin korunması ve kampüs kuralları"
            onPress={() => router.push('/kvkk')}
          />
          <SettingsRow
            icon="information-circle-outline"
            title="Uygulama Hakkında"
            subtitle="KampüsDevir v1.1.0 • Pala Stüdyo • Gizlilik Politikası"
            onPress={handleAboutInfo}
          />
          <TouchableOpacity onPress={handleLogout} style={styles.logoutButton} activeOpacity={0.8}>
            <View style={styles.logoutIconBox}>
              <Ionicons name="log-out-outline" size={20} color={Colors.danger} />
            </View>
            <Text style={styles.logoutText}>Hesaptan Çıkış Yap</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={handleDeleteAccount} style={styles.logoutButton} activeOpacity={0.8}>
            <View style={styles.logoutIconBox}>
              <Ionicons name="trash-outline" size={20} color={Colors.danger} />
            </View>
            <Text style={styles.logoutText}>Hesabımı Kalıcı Olarak Sil (KVKK)</Text>
          </TouchableOpacity>
        </Card>

        <View style={styles.footer}>
          <Text style={styles.footerText}>KampüsDevir — Kampüs içi güvenli paylaşım ağı</Text>
          <Text style={styles.footerText}>Sadece .edu.tr doğrulamalı öğrenciler için</Text>
          <Text style={[styles.footerText, { fontWeight: '700', color: '#0d47a1', marginTop: 4 }]}>
            Pala Stüdyo © 2026
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const MyItemCard = ({ item }: { item: Item & { status: string } }) => (
  <Card style={styles.itemCard} onPress={() => router.push(`/item/${item.id}`)}>
    <CardSection>
      <View style={styles.myItemRow}>
        {item.image_uri ? (
          <Image source={{ uri: item.image_uri }} style={styles.myItemThumb} resizeMode="cover" />
        ) : (
          <View style={styles.myItemThumbFallback}>
            <Ionicons name="cube-outline" size={24} color={Colors.primary} />
          </View>
        )}
        <View style={styles.myItemInfo}>
          <View style={styles.myItemHeader}>
            <Text style={styles.myItemTitle} numberOfLines={1}>
              {item.title}
            </Text>
            <StatusBadge status={item.status as any} />
          </View>
          <Text style={styles.myItemDesc} numberOfLines={1}>
            {item.description}
          </Text>
          <View style={styles.myItemMeta}>
            <ShareTypeBadge type={item.share_type} />
            <Text style={styles.myItemPickup}>{item.pickup_point}</Text>
            <Text style={styles.myItemTime}>{formatRelativeTime(item.created_at)}</Text>
          </View>
        </View>
      </View>
    </CardSection>
  </Card>
);

const DraftCard = ({
  draft,
  onPublish,
  onDelete,
  isConnected,
}: {
  draft: any;
  onPublish: () => void;
  onDelete: () => void;
  isConnected: boolean;
}) => (
  <Card style={styles.draftCard}>
    <CardSection>
      <View style={styles.draftRow}>
        <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
          <Text style={styles.draftTitle} numberOfLines={1}>
            {draft.title || 'Başlıksız Taslak'}
          </Text>
          <Text style={styles.draftDesc} numberOfLines={1}>
            {draft.description || 'Açıklama eklenmemiş'}
          </Text>
          <View style={styles.draftMeta}>
            <ShareTypeBadge type={draft.share_type} />
            <Text style={styles.myItemPickup} numberOfLines={1}>
              {draft.pickup_point}
            </Text>
          </View>
        </View>
        <View style={styles.draftActions}>
          <Button
            variant={isConnected ? 'primary' : 'outline'}
            size="sm"
            onPress={onPublish}
            disabled={!isConnected}
          >
            {isConnected ? 'Yayınla' : 'Bekliyor'}
          </Button>
          <TouchableOpacity onPress={onDelete} style={styles.deleteDraftBtn}>
            <Ionicons name="trash-outline" size={18} color={Colors.danger} />
          </TouchableOpacity>
        </View>
      </View>
    </CardSection>
  </Card>
);

const SettingsRow = ({
  icon,
  title,
  subtitle,
  onPress,
}: {
  icon: string;
  title: string;
  subtitle: string;
  onPress: () => void;
}) => (
  <TouchableOpacity onPress={onPress} style={styles.settingsRow} activeOpacity={0.75}>
    <View style={styles.settingsIconBox}>
      <Ionicons name={icon as any} size={21} color={Colors.primary} />
    </View>
    <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
      <Text style={styles.settingsTitle} numberOfLines={1}>
        {title}
      </Text>
      <Text style={styles.settingsSubtitle} numberOfLines={2}>
        {subtitle}
      </Text>
    </View>
    <Ionicons name="chevron-forward" size={20} color="#94a3b8" />
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f7fb' },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 40,
    gap: 16,
  },
  heroCard: {
    borderRadius: 22,
    padding: 20,
    gap: 14,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  avatarContainer: {
    position: 'relative',
    width: 76,
    height: 76,
    borderRadius: 38,
  },
  avatarImg: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 2.5,
    borderColor: 'rgba(255,255,255,0.85)',
  },
  avatarFallback: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: 'rgba(255,255,255,0.22)',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    fontSize: 30,
    fontWeight: '800',
    color: '#ffffff',
    fontFamily: 'SourceSans3_700Bold',
  },
  cameraBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
  },
  heroInfo: {
    flex: 1,
    gap: 4,
  },
  heroName: {
    fontSize: 21,
    fontWeight: '800',
    color: '#ffffff',
    fontFamily: 'SourceSans3_700Bold',
  },
  verifiedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  heroEmail: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.9)',
    fontFamily: 'SourceSans3_400Regular',
  },
  deptBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    marginTop: 2,
  },
  deptBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#ffffff',
  },
  heroBio: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.92)',
    fontStyle: 'italic',
    lineHeight: 19,
    backgroundColor: 'rgba(0,0,0,0.14)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  heroPickupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  heroPickupText: {
    fontSize: 12,
    color: '#dbeafe',
    fontWeight: '600',
  },
  statsStrip: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: 16,
    paddingVertical: 12,
    alignItems: 'center',
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  statDivider: {
    width: 1,
    height: 28,
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  statNumber: {
    fontSize: 19,
    fontWeight: '800',
    color: '#ffffff',
    fontFamily: 'SourceSans3_700Bold',
  },
  statLabel: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.85)',
    fontFamily: 'SourceSans3_400Regular',
  },
  editHeroBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#ffffff',
    paddingVertical: 12,
    borderRadius: 14,
  },
  editHeroBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.primary,
    fontFamily: 'SourceSans3_700Bold',
  },
  editFormCard: {
    padding: 0,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#cbd5e1',
  },
  editHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  editFormTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0f172a',
    fontFamily: 'SourceSans3_700Bold',
  },
  editFormSub: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  photoEditBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#eff6ff',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 12,
  },
  photoEditText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primary,
  },
  quickSelectHint: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 10,
    marginBottom: 6,
  },
  horizontalChips: {
    gap: 8,
    paddingVertical: 2,
  },
  miniChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  miniChipActive: {
    backgroundColor: '#dbeafe',
    borderColor: Colors.primary,
  },
  miniChipText: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '600',
  },
  miniChipTextActive: {
    color: Colors.primary,
    fontWeight: '700',
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 8,
  },
  fieldSubLabel: {
    fontSize: 12,
    color: '#64748b',
    marginTop: -4,
    marginBottom: 10,
  },
  wrapChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  choiceChip: {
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
  choiceChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  choiceChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  choiceChipTextActive: {
    color: '#ffffff',
  },
  editActionButtons: {
    gap: 10,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 4,
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0f172a',
    fontFamily: 'SourceSans3_700Bold',
  },
  sectionCount: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '600',
  },
  emptyCard: {
    padding: 24,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#e6edf5',
  },
  emptyState: { alignItems: 'center', gap: 8 },
  emptyIconCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#e0edff',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1e293b',
    fontFamily: 'SourceSans3_600SemiBold',
  },
  emptyText: {
    fontSize: 13,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 19,
  },
  itemsList: { gap: 10 },
  itemCard: {
    padding: 0,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e6edf5',
  },
  myItemRow: { flexDirection: 'row', gap: 12, alignItems: 'center', width: '100%' },
  myItemThumb: {
    width: 92,
    height: 69,
    borderRadius: 12,
    backgroundColor: '#e2e8f0',
    flexShrink: 0,
  },
  myItemThumbFallback: {
    width: 92,
    height: 69,
    borderRadius: 12,
    backgroundColor: '#e0edff',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  myItemInfo: { flex: 1, minWidth: 0, gap: 4 },
  myItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  myItemTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0f172a',
    flex: 1,
    minWidth: 0,
  },
  myItemDesc: { fontSize: 13, color: '#64748b' },
  myItemMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    rowGap: 4,
    columnGap: 8,
    flexWrap: 'wrap',
    marginTop: 2,
  },
  myItemPickup: { fontSize: 12, color: '#64748b', flexShrink: 1 },
  myItemTime: { fontSize: 11, color: '#94a3b8' },
  draftsList: { gap: 10 },
  draftCard: {
    padding: 0,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e6edf5',
  },
  draftRow: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  draftTitle: { fontSize: 15, fontWeight: '700', color: '#0f172a' },
  draftDesc: { fontSize: 13, color: '#64748b' },
  draftMeta: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  draftActions: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 0 },
  deleteDraftBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#fef2f2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingsCard: {
    padding: 0,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#e6edf5',
    overflow: 'hidden',
  },
  settingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderColor: '#f1f5f9',
  },
  settingsIconBox: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: '#eff6ff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingsTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0f172a',
    fontFamily: 'SourceSans3_600SemiBold',
  },
  settingsSubtitle: {
    fontSize: 12,
    color: '#64748b',
    fontFamily: 'SourceSans3_400Regular',
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 15,
    paddingHorizontal: 16,
  },
  logoutIconBox: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: '#fef2f2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutText: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.danger,
    fontFamily: 'SourceSans3_600SemiBold',
  },
  footer: { paddingTop: 12, paddingBottom: 8, alignItems: 'center', gap: 3 },
  footerText: { fontSize: 12, color: '#94a3b8', fontFamily: 'SourceSans3_400Regular' },
});
