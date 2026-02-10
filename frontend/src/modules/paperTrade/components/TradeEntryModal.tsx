// ==========================================
// TRADE ENTRY MODAL v1
// Clean entry - NO SL/Target (Exit Engine later)
// Auto-fills LTP from real backend
// ==========================================

import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../../../theme/colors';
import { TradeEntryForm, TradeType, TradeDirection } from '../types/paperTrade.types';
import apiService from '../../../services/api.service';

interface Props {
  visible: boolean;
  onClose: () => void;
  onSubmit: (form: TradeEntryForm) => { success: boolean; error?: string };
  availableCapital: number;
}

const TRADE_TYPES: TradeType[] = ['STOCK', 'OPTION', 'COMMODITY'];
const DIRECTIONS: TradeDirection[] = ['BUY', 'SELL'];

// Common symbols for quick selection
const QUICK_SYMBOLS = ['NIFTY', 'BANKNIFTY', 'RELIANCE', 'TCS', 'INFY', 'HDFC'];

const TradeEntryModal: React.FC<Props> = ({ visible, onClose, onSubmit, availableCapital }) => {
  const [symbol, setSymbol] = useState('');
  const [tradeType, setTradeType] = useState<TradeType>('STOCK');
  const [direction, setDirection] = useState<TradeDirection>('BUY');
  const [entryPrice, setEntryPrice] = useState('');
  const [quantity, setQuantity] = useState('');
  const [strike, setStrike] = useState('');
  const [optionType, setOptionType] = useState<'CE' | 'PE'>('CE');
  const [isLoadingLTP, setIsLoadingLTP] = useState(false);
  const [ltpError, setLtpError] = useState<string | null>(null);
  
  const abortControllerRef = useRef<AbortController | null>(null);
  const ltpTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Calculate estimated value
  const estimatedValue = (parseFloat(entryPrice) || 0) * (parseInt(quantity) || 0);
  const isOverCapital = estimatedValue > availableCapital;

  // Reset form
  const resetForm = useCallback(() => {
    setSymbol('');
    setTradeType('STOCK');
    setDirection('BUY');
    setEntryPrice('');
    setQuantity('');
    setStrike('');
    setOptionType('CE');
    setLtpError(null);
  }, []);

  // Fetch LTP when symbol changes
  const fetchLTP = useCallback(async (sym: string) => {
    if (!sym || sym.length < 2) return;
    
    // Cancel previous request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    
    // Debounce
    if (ltpTimeoutRef.current) {
      clearTimeout(ltpTimeoutRef.current);
    }
    
    ltpTimeoutRef.current = setTimeout(async () => {
      abortControllerRef.current = new AbortController();
      setIsLoadingLTP(true);
      setLtpError(null);
      
      try {
        const response = await apiService.getLTP(sym.toUpperCase());
        const ltp = response?.ltp || response?.data?.ltp;
        
        if (ltp && typeof ltp === 'number') {
          setEntryPrice(ltp.toFixed(2));
          setLtpError(null);
        } else {
          setLtpError('LTP not found');
        }
      } catch (error: any) {
        if (error.name !== 'AbortError') {
          console.log('[TradeEntry] LTP fetch error:', error.message);
          setLtpError('Failed to fetch LTP');
        }
      } finally {
        setIsLoadingLTP(false);
      }
    }, 500);
  }, []);

  // Trigger LTP fetch on symbol change
  useEffect(() => {
    if (symbol.length >= 2) {
      fetchLTP(symbol);
    }
    
    return () => {
      if (ltpTimeoutRef.current) {
        clearTimeout(ltpTimeoutRef.current);
      }
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [symbol, fetchLTP]);

  // Handle quick symbol selection
  const handleQuickSymbol = (sym: string) => {
    setSymbol(sym);
  };

  // Handle submit
  const handleSubmit = useCallback(() => {
    // Validation
    if (!symbol.trim()) {
      Alert.alert('Error', 'Symbol is required');
      return;
    }
    if (!entryPrice || parseFloat(entryPrice) <= 0) {
      Alert.alert('Error', 'Valid entry price is required');
      return;
    }
    if (!quantity || parseInt(quantity) <= 0) {
      Alert.alert('Error', 'Valid quantity is required');
      return;
    }
    if (tradeType === 'OPTION' && (!strike || parseFloat(strike) <= 0)) {
      Alert.alert('Error', 'Strike price is required for options');
      return;
    }

    const form: TradeEntryForm = {
      symbol: symbol.toUpperCase(),
      tradeType,
      direction,
      entryPrice: parseFloat(entryPrice),
      quantity: parseInt(quantity),
      ...(tradeType === 'OPTION' && {
        strike: parseFloat(strike),
        optionType,
      }),
    };

    const result = onSubmit(form);
    
    if (result.success) {
      resetForm();
      onClose();
    } else {
      Alert.alert('Capital Limit', result.error || 'Cannot add trade');
    }
  }, [symbol, tradeType, direction, entryPrice, quantity, strike, optionType, onSubmit, onClose, resetForm]);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.overlay}
      >
        <View style={styles.container}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>New Paper Trade</Text>
            <TouchableOpacity onPress={onClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <Ionicons name="close" size={24} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>

          {/* Available Capital */}
          <View style={styles.capitalBanner}>
            <Text style={styles.capitalLabel}>Available Capital:</Text>
            <Text style={styles.capitalValue}>₹{availableCapital.toFixed(0)}</Text>
          </View>

          <ScrollView style={styles.form} showsVerticalScrollIndicator={false}>
            {/* Symbol Input */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Symbol *</Text>
              <View style={styles.symbolInputRow}>
                <TextInput
                  style={[styles.input, styles.symbolInput]}
                  value={symbol}
                  onChangeText={setSymbol}
                  placeholder="e.g., RELIANCE"
                  placeholderTextColor={colors.textTertiary}
                  autoCapitalize="characters"
                />
                {isLoadingLTP && (
                  <ActivityIndicator size="small" color={colors.primary} style={styles.ltpLoader} />
                )}
              </View>
              {ltpError && <Text style={styles.errorText}>{ltpError}</Text>}
              
              {/* Quick Symbols */}
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.quickSymbols}>
                {QUICK_SYMBOLS.map((sym) => (
                  <TouchableOpacity
                    key={sym}
                    style={[styles.quickSymbolBtn, symbol === sym && styles.quickSymbolActive]}
                    onPress={() => handleQuickSymbol(sym)}
                  >
                    <Text style={[styles.quickSymbolText, symbol === sym && styles.quickSymbolTextActive]}>
                      {sym}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* Trade Type */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Type *</Text>
              <View style={styles.buttonGroup}>
                {TRADE_TYPES.map((type) => (
                  <TouchableOpacity
                    key={type}
                    style={[
                      styles.typeBtn,
                      tradeType === type && styles.typeBtnActive,
                    ]}
                    onPress={() => setTradeType(type)}
                  >
                    <Text style={[
                      styles.typeBtnText,
                      tradeType === type && styles.typeBtnTextActive,
                    ]}>
                      {type}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Direction */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Side *</Text>
              <View style={styles.buttonGroup}>
                {DIRECTIONS.map((dir) => (
                  <TouchableOpacity
                    key={dir}
                    style={[
                      styles.dirBtn,
                      direction === dir && (dir === 'BUY' ? styles.buyBtnActive : styles.sellBtnActive),
                    ]}
                    onPress={() => setDirection(dir)}
                  >
                    <Ionicons 
                      name={dir === 'BUY' ? 'arrow-up' : 'arrow-down'} 
                      size={16} 
                      color={direction === dir ? colors.textPrimary : colors.textSecondary} 
                    />
                    <Text style={[
                      styles.dirBtnText,
                      direction === dir && styles.dirBtnTextActive,
                    ]}>
                      {dir}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Option Fields */}
            {tradeType === 'OPTION' && (
              <>
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Strike Price *</Text>
                  <TextInput
                    style={styles.input}
                    value={strike}
                    onChangeText={setStrike}
                    placeholder="e.g., 25000"
                    placeholderTextColor={colors.textTertiary}
                    keyboardType="numeric"
                  />
                </View>
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Option Type *</Text>
                  <View style={styles.buttonGroup}>
                    <TouchableOpacity
                      style={[
                        styles.typeBtn,
                        optionType === 'CE' && styles.ceBtnActive,
                      ]}
                      onPress={() => setOptionType('CE')}
                    >
                      <Text style={[
                        styles.typeBtnText,
                        optionType === 'CE' && styles.typeBtnTextActive,
                      ]}>CALL (CE)</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.typeBtn,
                        optionType === 'PE' && styles.peBtnActive,
                      ]}
                      onPress={() => setOptionType('PE')}
                    >
                      <Text style={[
                        styles.typeBtnText,
                        optionType === 'PE' && styles.typeBtnTextActive,
                      ]}>PUT (PE)</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </>
            )}

            {/* Entry Price */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Entry Price * (auto-filled from LTP)</Text>
              <TextInput
                style={styles.input}
                value={entryPrice}
                onChangeText={setEntryPrice}
                placeholder="e.g., 2500.50"
                placeholderTextColor={colors.textTertiary}
                keyboardType="decimal-pad"
              />
            </View>

            {/* Quantity */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Quantity *</Text>
              <TextInput
                style={styles.input}
                value={quantity}
                onChangeText={setQuantity}
                placeholder="e.g., 50"
                placeholderTextColor={colors.textTertiary}
                keyboardType="number-pad"
              />
            </View>

            {/* Estimated Value */}
            {estimatedValue > 0 && (
              <View style={[styles.estimateBox, isOverCapital && styles.estimateBoxError]}>
                <Text style={styles.estimateLabel}>Estimated Value</Text>
                <Text style={[styles.estimateValue, isOverCapital && styles.estimateValueError]}>
                  ₹{estimatedValue.toFixed(0)}
                </Text>
                {isOverCapital && (
                  <Text style={styles.capitalWarning}>⚠ Exceeds available capital!</Text>
                )}
              </View>
            )}
          </ScrollView>

          {/* Submit Button */}
          <TouchableOpacity 
            style={[styles.submitBtn, isOverCapital && styles.submitBtnDisabled]} 
            onPress={handleSubmit}
            disabled={isOverCapital}
          >
            <Ionicons name="add-circle" size={20} color={colors.textPrimary} />
            <Text style={styles.submitText}>Add Trade</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'flex-end',
  },
  container: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  capitalBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.primaryBg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  capitalLabel: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  capitalValue: {
    ...typography.body,
    color: colors.success,
    fontWeight: '700',
  },
  form: {
    padding: spacing.md,
  },
  inputGroup: {
    marginBottom: spacing.md,
  },
  label: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  input: {
    backgroundColor: colors.background,
    borderRadius: 8,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    ...typography.body,
    color: colors.textPrimary,
    borderWidth: 1,
    borderColor: colors.border,
  },
  symbolInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  symbolInput: {
    flex: 1,
  },
  ltpLoader: {
    position: 'absolute',
    right: 12,
  },
  errorText: {
    ...typography.caption,
    color: colors.error,
    marginTop: 4,
  },
  quickSymbols: {
    marginTop: spacing.sm,
  },
  quickSymbolBtn: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    backgroundColor: colors.background,
    borderRadius: 6,
    marginRight: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border,
  },
  quickSymbolActive: {
    backgroundColor: colors.primaryBg,
    borderColor: colors.primary,
  },
  quickSymbolText: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  quickSymbolTextActive: {
    color: colors.primary,
  },
  buttonGroup: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  typeBtn: {
    flex: 1,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    backgroundColor: colors.background,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  typeBtnActive: {
    backgroundColor: colors.primaryBg,
    borderColor: colors.primary,
  },
  ceBtnActive: {
    backgroundColor: colors.successBg,
    borderColor: colors.success,
  },
  peBtnActive: {
    backgroundColor: colors.errorBg,
    borderColor: colors.error,
  },
  typeBtnText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  typeBtnTextActive: {
    color: colors.primary,
  },
  dirBtn: {
    flex: 1,
    flexDirection: 'row',
    paddingVertical: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    backgroundColor: colors.background,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  buyBtnActive: {
    backgroundColor: colors.successBg,
    borderColor: colors.success,
  },
  sellBtnActive: {
    backgroundColor: colors.errorBg,
    borderColor: colors.error,
  },
  dirBtnText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  dirBtnTextActive: {
    color: colors.textPrimary,
  },
  estimateBox: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: 8,
    padding: spacing.md,
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  estimateBoxError: {
    backgroundColor: colors.errorBg,
  },
  estimateLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  estimateValue: {
    ...typography.h3,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  estimateValueError: {
    color: colors.error,
  },
  capitalWarning: {
    ...typography.caption,
    color: colors.error,
    marginTop: spacing.xs,
    fontWeight: '600',
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    marginHorizontal: spacing.md,
    marginBottom: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: 12,
    gap: spacing.sm,
  },
  submitBtnDisabled: {
    backgroundColor: colors.textSecondary,
    opacity: 0.5,
  },
  submitText: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: '700',
  },
});

export default TradeEntryModal;
