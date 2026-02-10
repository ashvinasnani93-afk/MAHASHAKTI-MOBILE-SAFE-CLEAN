// ==========================================
// OPTION CHAIN SCREEN - ENHANCED (FINAL)
// ATM highlight, Explosion strike highlight
// OI change color coding, Volume spike badge
// Premium compression badge
// Strike click -> Strike Intelligence panel
// ==========================================

import React, { useCallback, useMemo, useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  ActivityIndicator, 
  FlatList, 
  ScrollView,
  Modal,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';
import { useOptionChainStore } from '../store/optionChainStore';
import { apiService } from '../services/api.service';
import { OptionChainData, SignalType } from '../types/api.types';
import { INDEX_SYMBOLS } from '../constants/nifty50';
import { useRenderCounter } from '../utils/performance';

// ==========================================
// ENHANCED OPTION DATA TYPE
// ==========================================
interface EnhancedOptionData extends OptionChainData {
  callOIChange?: number;
  callOIChangePct?: number;
  callVolumeSurge?: boolean;
  callPremiumCompressed?: boolean;
  callExplosive?: boolean;
  putOIChange?: number;
  putOIChangePct?: number;
  putVolumeSurge?: boolean;
  putPremiumCompressed?: boolean;
  putExplosive?: boolean;
}

// ==========================================
// STRIKE INTELLIGENCE MODAL
// ==========================================
interface StrikeIntelModalProps {
  visible: boolean;
  onClose: () => void;
  symbol: string;
  strike: number;
  optionType: 'CE' | 'PE';
  data: EnhancedOptionData | null;
  spot: number;
}

const StrikeIntelModal: React.FC<StrikeIntelModalProps> = ({
  visible,
  onClose,
  symbol,
  strike,
  optionType,
  data,
  spot,
}) => {
  const router = useRouter();
  
  if (!data) return null;
  
  const isCall = optionType === 'CE';
  const ltp = isCall ? data.callLTP : data.putLTP;
  const oi = isCall ? data.callOI : data.putOI;
  const oiChange = isCall ? data.callOIChange : data.putOIChange;
  const oiChangePct = isCall ? data.callOIChangePct : data.putOIChangePct;
  const isExplosive = isCall ? data.callExplosive : data.putExplosive;
  const isPremiumCompressed = isCall ? data.callPremiumCompressed : data.putPremiumCompressed;
  
  // Calculate moneyness
  const isITM = (isCall && strike < spot) || (!isCall && strike > spot);
  const isATM = Math.abs(strike - spot) <= 100;
  const moneyness = isATM ? 'ATM' : (isITM ? 'ITM' : 'OTM');
  
  const handleViewDetail = () => {
    onClose();
    router.push(`/detail?symbol=${symbol}&strike=${strike}&optionType=${optionType}&type=OPTION&source=OPTION_CHAIN`);
  };
  
  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={modalStyles.overlay}>
        <View style={modalStyles.container}>
          {/* Header */}
          <View style={modalStyles.header}>
            <View>
              <Text style={modalStyles.title}>{symbol} {strike} {optionType}</Text>
              <Text style={modalStyles.subtitle}>Strike Intelligence</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={modalStyles.closeButton}>
              <Ionicons name="close" size={24} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>
          
          {/* Badges */}
          <View style={modalStyles.badgeRow}>
            <View style={[modalStyles.badge, { backgroundColor: isCall ? colors.successBg : colors.errorBg }]}>
              <Text style={[modalStyles.badgeText, { color: isCall ? colors.success : colors.error }]}>
                {optionType}
              </Text>
            </View>
            <View style={[modalStyles.badge, { backgroundColor: colors.surfaceElevated }]}>
              <Text style={modalStyles.badgeText}>{moneyness}</Text>
            </View>
            {isExplosive && (
              <View style={[modalStyles.badge, { backgroundColor: colors.warningBg }]}>
                <Ionicons name="flash" size={12} color={colors.warning} />
                <Text style={[modalStyles.badgeText, { color: colors.warning }]}>EXPLOSIVE</Text>
              </View>
            )}
            {isPremiumCompressed && (
              <View style={[modalStyles.badge, { backgroundColor: colors.primaryBg }]}>
                <Text style={[modalStyles.badgeText, { color: colors.primary }]}>LOW PREMIUM</Text>
              </View>
            )}
          </View>
          
          {/* Data Grid */}
          <View style={modalStyles.dataGrid}>
            <View style={modalStyles.dataItem}>
              <Text style={modalStyles.dataLabel}>LTP</Text>
              <Text style={modalStyles.dataValue}>₹{ltp?.toFixed(2) || '-'}</Text>
            </View>
            <View style={modalStyles.dataItem}>
              <Text style={modalStyles.dataLabel}>OI</Text>
              <Text style={modalStyles.dataValue}>{formatNumber(oi || 0)}</Text>
            </View>
            <View style={modalStyles.dataItem}>
              <Text style={modalStyles.dataLabel}>OI Change</Text>
              <Text style={[
                modalStyles.dataValue,
                { color: (oiChange || 0) >= 0 ? colors.success : colors.error }
              ]}>
                {(oiChangePct || 0) >= 0 ? '+' : ''}{(oiChangePct || 0).toFixed(1)}%
              </Text>
            </View>
            <View style={modalStyles.dataItem}>
              <Text style={modalStyles.dataLabel}>Spot</Text>
              <Text style={modalStyles.dataValue}>₹{spot.toFixed(2)}</Text>
            </View>
          </View>
          
          {/* Analysis Note */}
          <View style={modalStyles.noteContainer}>
            <Ionicons name="information-circle" size={14} color={colors.primary} />
            <Text style={modalStyles.noteText}>
              {isExplosive 
                ? '⚡ High explosion potential detected. Low premium with significant OI/Volume activity.'
                : isPremiumCompressed
                  ? 'Low premium option - watch for gamma moves near expiry.'
                  : 'Standard option. Monitor OI changes for directional cues.'}
            </Text>
          </View>
          
          {/* Action Button */}
          <TouchableOpacity style={modalStyles.actionButton} onPress={handleViewDetail}>
            <Text style={modalStyles.actionButtonText}>View Full Analysis</Text>
            <Ionicons name="arrow-forward" size={18} color={colors.textPrimary} />
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

// ==========================================
// UTILITY FUNCTIONS
// ==========================================
const getSignalColor = (signal?: SignalType): string => {
  if (!signal) return colors.textSecondary;
  switch (signal) {
    case 'BUY':
    case 'STRONG_BUY':
      return colors.success;
    case 'SELL':
    case 'STRONG_SELL':
      return colors.error;
    case 'WAIT':
      return colors.wait;
    default:
      return colors.textSecondary;
  }
};

const formatNumber = (num: number): string => {
  if (num >= 10000000) return `${(num / 10000000).toFixed(1)}Cr`;
  if (num >= 100000) return `${(num / 100000).toFixed(1)}L`;
  if (num >= 1000) return `${(num / 1000).toFixed(0)}K`;
  return num.toString();
};

// ==========================================
// OPTIMIZED ROW COMPONENT
// ==========================================
interface OptionStrikeRowProps {
  row: EnhancedOptionData;
  onStrikePress: (strike: number, type: 'CE' | 'PE') => void;
}

const OptionStrikeRow = React.memo<OptionStrikeRowProps>(({ row, onStrikePress }) => {
  return (
    <View 
      style={[
        styles.tableRow,
        row.atmStrike && styles.atmRow
      ]}
    >
      {/* Call Side */}
      <TouchableOpacity 
        style={styles.callSection}
        onPress={() => onStrikePress(row.strike, 'CE')}
        activeOpacity={0.7}
      >
        {/* OI Change Color */}
        <View style={styles.oiCell}>
          <Text style={[
            styles.cellTextSmall,
            { color: (row.callOIChangePct || 0) >= 0 ? colors.success : colors.error }
          ]}>
            {(row.callOIChangePct || 0) >= 0 ? '+' : ''}{(row.callOIChangePct || 0).toFixed(0)}%
          </Text>
        </View>
        
        {/* LTP with badges */}
        <View style={styles.ltpCell}>
          <Text style={styles.cellText}>{row.callLTP.toFixed(1)}</Text>
          {/* Volume Surge Badge */}
          {row.callVolumeSurge && (
            <View style={styles.microBadge}>
              <Ionicons name="bar-chart" size={8} color={colors.success} />
            </View>
          )}
          {/* Premium Compression Badge */}
          {row.callPremiumCompressed && (
            <View style={[styles.microBadge, { backgroundColor: colors.primaryBg }]}>
              <Ionicons name="flash" size={8} color={colors.primary} />
            </View>
          )}
        </View>
        
        {/* Explosion indicator */}
        {row.callExplosive && (
          <View style={styles.explosiveDot} />
        )}
      </TouchableOpacity>

      {/* Strike */}
      <View style={styles.strikeSection}>
        <Text style={[
          styles.strikeText,
          row.atmStrike && styles.atmStrikeText
        ]}>
          {row.strike}
        </Text>
        {row.atmStrike && (
          <View style={styles.atmBadge}>
            <Text style={styles.atmBadgeText}>ATM</Text>
          </View>
        )}
      </View>

      {/* Put Side */}
      <TouchableOpacity 
        style={styles.putSection}
        onPress={() => onStrikePress(row.strike, 'PE')}
        activeOpacity={0.7}
      >
        {/* Explosion indicator */}
        {row.putExplosive && (
          <View style={styles.explosiveDot} />
        )}
        
        {/* LTP with badges */}
        <View style={styles.ltpCell}>
          {row.putPremiumCompressed && (
            <View style={[styles.microBadge, { backgroundColor: colors.primaryBg }]}>
              <Ionicons name="flash" size={8} color={colors.primary} />
            </View>
          )}
          {row.putVolumeSurge && (
            <View style={styles.microBadge}>
              <Ionicons name="bar-chart" size={8} color={colors.success} />
            </View>
          )}
          <Text style={styles.cellText}>{row.putLTP.toFixed(1)}</Text>
        </View>
        
        {/* OI Change Color */}
        <View style={styles.oiCell}>
          <Text style={[
            styles.cellTextSmall,
            { color: (row.putOIChangePct || 0) >= 0 ? colors.success : colors.error }
          ]}>
            {(row.putOIChangePct || 0) >= 0 ? '+' : ''}{(row.putOIChangePct || 0).toFixed(0)}%
          </Text>
        </View>
      </TouchableOpacity>
    </View>
  );
}, (prevProps, nextProps) => {
  return (
    prevProps.row.strike === nextProps.row.strike &&
    prevProps.row.callLTP === nextProps.row.callLTP &&
    prevProps.row.putLTP === nextProps.row.putLTP &&
    prevProps.row.callExplosive === nextProps.row.callExplosive &&
    prevProps.row.putExplosive === nextProps.row.putExplosive
  );
});

OptionStrikeRow.displayName = 'OptionStrikeRow';

// ==========================================
// MAIN COMPONENT
// ==========================================
export default function OptionChainScreen() {
  const renderCount = useRenderCounter('OptionChainScreen', 5);
  
  const router = useRouter();
  const params = useLocalSearchParams();
  const initialSymbol = (params.symbol as string) || 'NIFTY';
  
  // State
  const { 
    selectedSymbol, 
    optionChainData, 
    underlyingPrice,
    isLoading,
    setSelectedSymbol,
    setOptionChainData,
    setUnderlyingPrice,
    setLoading 
  } = useOptionChainStore();
  
  // Modal state
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedStrike, setSelectedStrike] = useState<number>(0);
  const [selectedOptionType, setSelectedOptionType] = useState<'CE' | 'PE'>('CE');
  const [selectedStrikeData, setSelectedStrikeData] = useState<EnhancedOptionData | null>(null);

  React.useEffect(() => {
    if (initialSymbol) {
      setSelectedSymbol(initialSymbol);
    }
  }, [initialSymbol]);

  const fetchOptionChain = useCallback(async () => {
    try {
      setLoading(true);
      const data = await apiService.getOptionChain(selectedSymbol);
      
      if (data && data.status && data.chain) {
        const chainArray: EnhancedOptionData[] = Object.keys(data.chain).map((strikeKey) => {
          const strikeData = data.chain[strikeKey];
          const strike = strikeData.strike / 100;
          
          // Calculate enhanced metrics
          const callLTP = strikeData.CE?.ltp || 0;
          const putLTP = strikeData.PE?.ltp || 0;
          const callOI = strikeData.CE?.oi || 0;
          const putOI = strikeData.PE?.oi || 0;
          const callOIChange = strikeData.CE?.oiChange || 0;
          const putOIChange = strikeData.PE?.oiChange || 0;
          
          // OI Change %
          const callOIChangePct = callOI > 0 ? (callOIChange / callOI) * 100 : 0;
          const putOIChangePct = putOI > 0 ? (putOIChange / putOI) * 100 : 0;
          
          // Premium compression (< 50)
          const callPremiumCompressed = callLTP > 0 && callLTP <= 50;
          const putPremiumCompressed = putLTP > 0 && putLTP <= 50;
          
          // Volume surge (simplified - would need historical data)
          const callVolumeSurge = (strikeData.CE?.volume || 0) > 100000;
          const putVolumeSurge = (strikeData.PE?.volume || 0) > 100000;
          
          // Explosive potential: Low premium + OI change > 5%
          const callExplosive = callPremiumCompressed && Math.abs(callOIChangePct) > 5;
          const putExplosive = putPremiumCompressed && Math.abs(putOIChangePct) > 5;
          
          return {
            strike,
            callLTP,
            callVolume: strikeData.CE?.volume || 0,
            callOI,
            callSignal: strikeData.CE?.signal as SignalType | undefined,
            callOIChange,
            callOIChangePct,
            callVolumeSurge,
            callPremiumCompressed,
            callExplosive,
            putLTP,
            putVolume: strikeData.PE?.volume || 0,
            putOI,
            putSignal: strikeData.PE?.signal as SignalType | undefined,
            putOIChange,
            putOIChangePct,
            putVolumeSurge,
            putPremiumCompressed,
            putExplosive,
            atmStrike: false,
          };
        });
        
        // Sort by strike
        chainArray.sort((a, b) => a.strike - b.strike);
        
        // Find ATM strike
        const spotPrice = data.spot;
        if (chainArray.length > 0 && spotPrice) {
          let closestIndex = 0;
          let minDiff = Math.abs(chainArray[0].strike - spotPrice);
          
          chainArray.forEach((item, index) => {
            const diff = Math.abs(item.strike - spotPrice);
            if (diff < minDiff) {
              minDiff = diff;
              closestIndex = index;
            }
          });
          
          chainArray[closestIndex].atmStrike = true;
        }
        
        // Filter ±15 strikes around ATM
        const atmIndex = chainArray.findIndex(item => item.atmStrike);
        const startIndex = Math.max(0, atmIndex - 15);
        const endIndex = Math.min(chainArray.length, atmIndex + 16);
        const filteredChain = chainArray.slice(startIndex, endIndex);
        
        setOptionChainData(filteredChain);
        setUnderlyingPrice(data.spot || 0);
      }
      
      setLoading(false);
    } catch (error) {
      console.error('Error fetching option chain:', error);
      setLoading(false);
    }
  }, [selectedSymbol, setOptionChainData, setUnderlyingPrice, setLoading]);

  React.useEffect(() => {
    fetchOptionChain();
    
    // Auto-refresh every 30 seconds
    const interval = setInterval(fetchOptionChain, 30000);
    return () => {
      clearInterval(interval);
      apiService.cancelAll();
    };
  }, [fetchOptionChain]);

  // Handle strike press
  const handleStrikePress = useCallback((strike: number, optionType: 'CE' | 'PE') => {
    const strikeData = optionChainData.find(item => item.strike === strike);
    if (strikeData) {
      setSelectedStrike(strike);
      setSelectedOptionType(optionType);
      setSelectedStrikeData(strikeData as EnhancedOptionData);
      setModalVisible(true);
    }
  }, [optionChainData]);

  // Memoized symbol button renderer
  const renderSymbolButton = useCallback((symbol: string) => (
    <TouchableOpacity
      key={symbol}
      style={[
        styles.symbolButton,
        selectedSymbol === symbol && styles.symbolButtonActive
      ]}
      onPress={() => setSelectedSymbol(symbol)}
    >
      <Text style={[
        styles.symbolButtonText,
        selectedSymbol === symbol && styles.symbolButtonTextActive
      ]}>
        {symbol}
      </Text>
    </TouchableOpacity>
  ), [selectedSymbol, setSelectedSymbol]);

  const keyExtractor = useCallback((item: EnhancedOptionData) => `strike-${item.strike}`, []);

  const renderItem = useCallback(({ item }: { item: EnhancedOptionData }) => {
    return <OptionStrikeRow row={item} onStrikePress={handleStrikePress} />;
  }, [handleStrikePress]);

  // Count explosive strikes
  const explosiveCount = useMemo(() => {
    return optionChainData.filter(item => (item as EnhancedOptionData).callExplosive || (item as EnhancedOptionData).putExplosive).length;
  }, [optionChainData]);

  // List Header
  const ListHeaderComponent = useMemo(() => (
    <View style={styles.tableHeader}>
      <View style={styles.callSection}>
        <Text style={styles.headerText}>OI Δ%</Text>
        <Text style={styles.headerText}>Call</Text>
      </View>
      <View style={styles.strikeSection}>
        <Text style={styles.headerText}>Strike</Text>
      </View>
      <View style={styles.putSection}>
        <Text style={styles.headerText}>Put</Text>
        <Text style={styles.headerText}>OI Δ%</Text>
      </View>
    </View>
  ), []);

  const ListEmptyComponent = useMemo(() => (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyText}>No option chain data available</Text>
    </View>
  ), []);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.headerBar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Option Chain</Text>
        {explosiveCount > 0 && (
          <View style={styles.explosiveCountBadge}>
            <Ionicons name="flash" size={12} color={colors.warning} />
            <Text style={styles.explosiveCountText}>{explosiveCount}</Text>
          </View>
        )}
      </View>
      
      {/* Symbol Selector */}
      <View style={styles.symbolSelector}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {INDEX_SYMBOLS.map(renderSymbolButton)}
        </ScrollView>
      </View>

      {/* Underlying Price & Legend */}
      <View style={styles.infoBar}>
        {underlyingPrice > 0 && (
          <View style={styles.spotContainer}>
            <Text style={styles.spotLabel}>Spot:</Text>
            <Text style={styles.spotPrice}>₹{underlyingPrice.toFixed(2)}</Text>
          </View>
        )}
        <View style={styles.legendContainer}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: colors.warning }]} />
            <Text style={styles.legendText}>Explosive</Text>
          </View>
          <View style={styles.legendItem}>
            <Ionicons name="flash" size={10} color={colors.primary} />
            <Text style={styles.legendText}>Low Premium</Text>
          </View>
          <View style={styles.legendItem}>
            <Ionicons name="bar-chart" size={10} color={colors.success} />
            <Text style={styles.legendText}>Vol Surge</Text>
          </View>
        </View>
      </View>

      {isLoading && optionChainData.length === 0 ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={optionChainData as EnhancedOptionData[]}
          renderItem={renderItem}
          keyExtractor={keyExtractor}
          ListHeaderComponent={ListHeaderComponent}
          ListEmptyComponent={ListEmptyComponent}
          removeClippedSubviews={true}
          maxToRenderPerBatch={10}
          updateCellsBatchingPeriod={50}
          initialNumToRender={15}
          windowSize={5}
          getItemLayout={(data, index) => ({
            length: 52,
            offset: 52 * index,
            index,
          })}
        />
      )}
      
      {/* Strike Intelligence Modal */}
      <StrikeIntelModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        symbol={selectedSymbol}
        strike={selectedStrike}
        optionType={selectedOptionType}
        data={selectedStrikeData}
        spot={underlyingPrice}
      />
    </View>
  );
}

// ==========================================
// MODAL STYLES
// ==========================================
const modalStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  container: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  title: {
    ...typography.h2,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  subtitle: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  closeButton: {
    padding: spacing.xs,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 4,
  },
  badgeText: {
    ...typography.caption,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  dataGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    backgroundColor: colors.surfaceElevated,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  dataItem: {
    width: '50%',
    paddingVertical: spacing.sm,
  },
  dataLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  dataValue: {
    ...typography.h3,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  noteContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.primaryBg,
    padding: spacing.md,
    borderRadius: 8,
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  noteText: {
    ...typography.bodySmall,
    color: colors.textPrimary,
    flex: 1,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    borderRadius: 12,
    gap: spacing.sm,
  },
  actionButtonText: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: '700',
  },
});

// ==========================================
// MAIN STYLES
// ==========================================
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backButton: {
    padding: spacing.xs,
    marginRight: spacing.sm,
  },
  headerTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    fontWeight: '700',
    flex: 1,
  },
  explosiveCountBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.warningBg,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  explosiveCountText: {
    ...typography.caption,
    color: colors.warning,
    fontWeight: '700',
  },
  symbolSelector: {
    backgroundColor: colors.surface,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
  },
  symbolButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginHorizontal: spacing.xs,
    borderRadius: 8,
    backgroundColor: colors.surfaceElevated,
  },
  symbolButtonActive: {
    backgroundColor: colors.primary,
  },
  symbolButtonText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  symbolButtonTextActive: {
    color: colors.textPrimary,
  },
  infoBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  spotContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  spotLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  spotPrice: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  legendContainer: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    ...typography.caption,
    color: colors.textSecondary,
    fontSize: 9,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceElevated,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
    borderBottomWidth: 2,
    borderBottomColor: colors.border,
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
    height: 52,
  },
  atmRow: {
    backgroundColor: colors.primaryBg,
    borderLeftWidth: 3,
    borderLeftColor: colors.primary,
  },
  callSection: {
    flex: 3,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  strikeSection: {
    flex: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  putSection: {
    flex: 3,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  headerText: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: '700',
  },
  oiCell: {
    minWidth: 40,
    alignItems: 'center',
  },
  ltpCell: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  cellText: {
    ...typography.bodySmall,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  cellTextSmall: {
    ...typography.caption,
    fontWeight: '600',
  },
  microBadge: {
    backgroundColor: colors.successBg,
    padding: 2,
    borderRadius: 4,
  },
  explosiveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.warning,
  },
  strikeText: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  atmStrikeText: {
    color: colors.primary,
    fontWeight: '700',
  },
  atmBadge: {
    backgroundColor: colors.primary,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginTop: 2,
  },
  atmBadgeText: {
    ...typography.caption,
    color: colors.textPrimary,
    fontWeight: '700',
    fontSize: 8,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: spacing.xxl,
  },
  emptyText: {
    ...typography.body,
    color: colors.textSecondary,
  },
});
