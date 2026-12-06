'use client';

import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SHARE_TYPES, PICKUP_POINTS, type ShareType, type PickupPoint } from '@/constants';

interface FilterChipsProps {
  selectedShareType?: ShareType | 'all';
  onShareTypeChange: (type: ShareType | 'all') => void;
  selectedPickupPoint?: PickupPoint | 'all';
  onPickupPointChange: (point: PickupPoint | 'all') => void;
  showPickupPoints?: boolean;
}

export const FilterChips = ({
  selectedShareType = 'all',
  onShareTypeChange,
  selectedPickupPoint = 'all',
  onPickupPointChange,
  showPickupPoints = true,
}: FilterChipsProps) => {
  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsContainer}
      >
        <FilterChip
          label="Tümü"
          selected={selectedShareType === 'all'}
          onPress={() => onShareTypeChange('all')}
          icon="grid-outline"
        />
        {SHARE_TYPES.map(type => (
          <FilterChip
            key={type}
            label={type === 'free' ? 'Ücretsiz Hibe' : 'Takaslık'}
            selected={selectedShareType === type}
            onPress={() => onShareTypeChange(type)}
            icon={type === 'free' ? 'gift-outline' : 'swap-horizontal-outline'}
          />
        ))}
      </ScrollView>

      {showPickupPoints && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsContainer}
        >
          <FilterChip
            label="Tüm Noktalar"
            selected={selectedPickupPoint === 'all'}
            onPress={() => onPickupPointChange('all')}
            icon="location-outline"
            subtle
          />
          {PICKUP_POINTS.map(point => (
            <FilterChip
              key={point}
              label={point}
              selected={selectedPickupPoint === point}
              onPress={() => onPickupPointChange(point)}
              icon="navigate-outline"
              subtle
            />
          ))}
        </ScrollView>
      )}
    </View>
  );
};

interface FilterChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
  icon: string;
  subtle?: boolean;
}

const FilterChip = ({ label, selected, onPress, icon, subtle = false }: FilterChipProps) => (
  <TouchableOpacity
    onPress={onPress}
    style={[
      styles.chip,
      subtle && styles.chipSubtle,
      selected && (subtle ? styles.chipSubtleSelected : styles.chipSelected),
    ]}
    activeOpacity={0.85}
  >
    <Ionicons
      name={icon as any}
      size={14}
      color={selected ? (subtle ? '#0d47a1' : '#ffffff') : '#475569'}
    />
    <Text
      style={[
        styles.chipLabel,
        selected && (subtle ? styles.chipLabelSubtleSelected : styles.chipLabelSelected),
      ]}
    >
      {label}
    </Text>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  container: { gap: 10 },
  chipsContainer: { gap: 8, paddingHorizontal: 16, paddingBottom: 2 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#ffffff',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#dce4ef',
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  chipSubtle: {
    backgroundColor: '#f8fafc',
    paddingVertical: 7,
    paddingHorizontal: 12,
  },
  chipSelected: {
    backgroundColor: '#0d47a1',
    borderColor: '#0d47a1',
    elevation: 2,
    shadowColor: '#0d47a1',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  chipSubtleSelected: {
    backgroundColor: '#e8f0fe',
    borderColor: '#0d47a1',
  },
  chipLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
    fontFamily: 'SourceSans3_600SemiBold',
  },
  chipLabelSelected: { color: '#ffffff' },
  chipLabelSubtleSelected: { color: '#0d47a1', fontWeight: '700' },
});
