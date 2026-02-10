// ==========================================
// REAL-TIME PRICE COMPONENT
// Shows live LTP with change highlighting
// ==========================================

import React, { memo, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing } from '../../theme/colors';
import { usePriceChange } from '../../hooks/useWebSocket';

interface RealTimePriceProps {
  token: string;
  symbol?: string;
  showChange?: boolean;
  showPercent?: boolean;
  size?: 'small' | 'medium' | 'large';
  fallbackPrice?: number;
}

const RealTimePrice: React.FC<RealTimePriceProps> = memo(({
  token,
  symbol,
  showChange = true,
  showPercent = true,
  size = 'medium',
  fallbackPrice,
}) => {
  const { price, direction, isHighlighted, change } = usePriceChange(token);
  const flashAnim = useRef(new Animated.Value(0)).current;
  
  // Flash animation on price change
  useEffect(() => {
    if (isHighlighted) {
      Animated.sequence([
        Animated.timing(flashAnim, {
          toValue: 1,
          duration: 150,
          useNativeDriver: false,
        }),
        Animated.timing(flashAnim, {
          toValue: 0,
          duration: 350,
          useNativeDriver: false,
        }),
      ]).start();
    }
  }, [isHighlighted]);
  
  const displayPrice = price || fallbackPrice;
  const percentChange = displayPrice && fallbackPrice && fallbackPrice > 0
    ? ((displayPrice - fallbackPrice) / fallbackPrice) * 100
    : 0;
  
  const flashColor = direction === 'up' 
    ? colors.success 
    : direction === 'down' 
      ? colors.error 
      : 'transparent';
  
  const backgroundColor = flashAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['transparent', flashColor + '30'],
  });
  
  const styles = getStyles(size);
  
  if (!displayPrice) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>--</Text>
      </View>
    );
  }
  
  return (
    <Animated.View style={[styles.container, { backgroundColor }]}>
      {/* Price */}
      <Text style={[
        styles.price,
        direction === 'up' && styles.priceUp,
        direction === 'down' && styles.priceDown,
      ]}>
        ₹{displayPrice.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
      </Text>
      
      {/* Change */}
      {showChange && change !== 0 && (
        <View style={styles.changeRow}>
          <Ionicons 
            name={direction === 'up' ? 'caret-up' : 'caret-down'} 
            size={size === 'small' ? 10 : 12} 
            color={direction === 'up' ? colors.success : colors.error} 
          />
          <Text style={[
            styles.changeText,
            direction === 'up' ? styles.changeUp : styles.changeDown,
          ]}>
            {Math.abs(change).toFixed(2)}
          </Text>
          
          {showPercent && (
            <Text style={[
              styles.percentText,
              direction === 'up' ? styles.changeUp : styles.changeDown,
            ]}>
              ({percentChange >= 0 ? '+' : ''}{percentChange.toFixed(2)}%)
            </Text>
          )}
        </View>
      )}
    </Animated.View>
  );
});

// ==========================================
// SIZE-BASED STYLES
// ==========================================
const getStyles = (size: 'small' | 'medium' | 'large') => StyleSheet.create({
  container: {
    padding: size === 'small' ? 2 : spacing.xs,
    borderRadius: 4,
  },
  price: {
    ...typography.body,
    fontSize: size === 'small' ? 14 : size === 'large' ? 24 : 18,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  priceUp: {
    color: colors.success,
  },
  priceDown: {
    color: colors.error,
  },
  changeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginTop: 2,
  },
  changeText: {
    fontSize: size === 'small' ? 10 : 12,
    fontWeight: '600',
  },
  percentText: {
    fontSize: size === 'small' ? 9 : 11,
    fontWeight: '500',
  },
  changeUp: {
    color: colors.success,
  },
  changeDown: {
    color: colors.error,
  },
  loadingText: {
    ...typography.body,
    color: colors.textSecondary,
  },
});

export default RealTimePrice;
