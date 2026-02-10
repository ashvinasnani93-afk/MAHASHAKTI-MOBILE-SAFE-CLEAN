// ==========================================
// GLOBAL ERROR BANNER COMPONENT
// Reusable error display banner
// ==========================================

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';

interface ErrorBannerProps {
  message: string;
  onDismiss?: () => void;
  type?: 'error' | 'warning' | 'info';
}

export default function ErrorBanner({ message, onDismiss, type = 'error' }: ErrorBannerProps) {
  const backgroundColor = {
    error: colors.error,
    warning: colors.warning,
    info: colors.primary,
  }[type];

  const iconName = {
    error: 'alert-circle',
    warning: 'warning',
    info: 'information-circle',
  }[type] as keyof typeof Ionicons.glyphMap;

  return (
    <View style={[styles.container, { backgroundColor: backgroundColor + '20' }]}>
      <View style={styles.content}>
        <Ionicons name={iconName} size={20} color={backgroundColor} />
        <Text style={[styles.message, { color: backgroundColor }]}>{message}</Text>
      </View>
      {onDismiss && (
        <TouchableOpacity onPress={onDismiss} style={styles.dismissButton}>
          <Ionicons name="close" size={20} color={backgroundColor} />
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    borderRadius: 8,
    borderWidth: 1,
  },
  content: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  message: {
    ...typography.bodySmall,
    flex: 1,
  },
  dismissButton: {
    padding: spacing.xs,
  },
});
