// ==========================================
// SETTINGS SCREEN (System Control Hub)
// Risk Control + Behavior Analytics + Config
// ==========================================

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';
import { RiskControlScreen, useRiskControlStore } from '../modules/riskControl';
import { BehaviorAnalyticsScreen } from '../modules/behaviorAnalytics';
import { usePaperTradeStore } from '../modules/paperTrade';
import { useShallow } from 'zustand/shallow';

// Render counter
let renderCount = 0;

type SettingsTab = 'RISK' | 'BEHAVIOR' | 'CONFIG' | 'INFO';

export default function SettingsScreen() {
  renderCount++;
  
  const [activeTab, setActiveTab] = useState<SettingsTab>('RISK');
  const [isEditing, setIsEditing] = useState(false);
  
  // Risk control store
  const { settings, updateSettings, resetSettings } = useRiskControlStore(
    useShallow((state) => ({
      settings: state.settings,
      updateSettings: state.updateSettings,
      resetSettings: state.resetSettings,
    }))
  );
  
  // Paper trade store
  const { resetAllTrades, setTotalCapital, totalCapital } = usePaperTradeStore(
    useShallow((state) => ({
      resetAllTrades: state.resetAllTrades,
      setTotalCapital: state.setTotalCapital,
      totalCapital: state.totalCapital,
    }))
  );
  
  // Local state for editing
  const [editedSettings, setEditedSettings] = useState(settings);
  
  // Handle save settings
  const handleSaveSettings = useCallback(() => {
    updateSettings(editedSettings);
    setTotalCapital(editedSettings.defaultCapital);
    setIsEditing(false);
    Alert.alert('Success', 'Settings saved successfully');
  }, [editedSettings, updateSettings, setTotalCapital]);
  
  // Handle reset paper trade
  const handleResetPaperTrade = useCallback(() => {
    Alert.alert(
      'Reset Paper Trade',
      'This will delete ALL your paper trades. Are you sure?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset All',
          style: 'destructive',
          onPress: () => {
            resetAllTrades();
            Alert.alert('Done', 'All paper trades have been reset');
          },
        },
      ]
    );
  }, [resetAllTrades]);
  
  // Handle reset settings
  const handleResetSettings = useCallback(() => {
    Alert.alert(
      'Reset Settings',
      'Reset all risk settings to default values?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          onPress: () => {
            resetSettings();
            setEditedSettings({
              defaultCapital: 100000,
              maxRiskPerTradePercent: 5,
              maxDailyLossPercent: 3,
              maxCapitalUsagePercent: 80,
              overtradeHourlyLimit: 5,
              overtradeDailyLimit: 10,
            });
            Alert.alert('Done', 'Settings reset to defaults');
          },
        },
      ]
    );
  }, [resetSettings]);
  
  // Render tabs
  const renderTabContent = () => {
    switch (activeTab) {
      case 'RISK':
        return <RiskControlScreen />;
      
      case 'BEHAVIOR':
        return <BehaviorAnalyticsScreen />;
      
      case 'CONFIG':
        return (
          <ScrollView style={styles.configContainer} showsVerticalScrollIndicator={false}>
            {/* Capital Settings */}
            <View style={styles.configSection}>
              <Text style={styles.configSectionTitle}>Capital Settings</Text>
              
              <View style={styles.configItem}>
                <Text style={styles.configLabel}>Default Capital (₹)</Text>
                <TextInput
                  style={styles.configInput}
                  value={editedSettings.defaultCapital.toString()}
                  onChangeText={(v) => setEditedSettings(prev => ({ 
                    ...prev, 
                    defaultCapital: parseInt(v) || 0 
                  }))}
                  keyboardType="number-pad"
                  editable={isEditing}
                />
              </View>
              
              <View style={styles.configItem}>
                <Text style={styles.configLabel}>Max Risk Per Trade (%)</Text>
                <TextInput
                  style={styles.configInput}
                  value={editedSettings.maxRiskPerTradePercent.toString()}
                  onChangeText={(v) => setEditedSettings(prev => ({ 
                    ...prev, 
                    maxRiskPerTradePercent: parseFloat(v) || 0 
                  }))}
                  keyboardType="decimal-pad"
                  editable={isEditing}
                />
              </View>
            </View>
            
            {/* Risk Limits */}
            <View style={styles.configSection}>
              <Text style={styles.configSectionTitle}>Risk Limits</Text>
              
              <View style={styles.configItem}>
                <Text style={styles.configLabel}>Max Daily Loss (%)</Text>
                <TextInput
                  style={styles.configInput}
                  value={editedSettings.maxDailyLossPercent.toString()}
                  onChangeText={(v) => setEditedSettings(prev => ({ 
                    ...prev, 
                    maxDailyLossPercent: parseFloat(v) || 0 
                  }))}
                  keyboardType="decimal-pad"
                  editable={isEditing}
                />
              </View>
              
              <View style={styles.configItem}>
                <Text style={styles.configLabel}>Max Capital Usage (%)</Text>
                <TextInput
                  style={styles.configInput}
                  value={editedSettings.maxCapitalUsagePercent.toString()}
                  onChangeText={(v) => setEditedSettings(prev => ({ 
                    ...prev, 
                    maxCapitalUsagePercent: parseFloat(v) || 0 
                  }))}
                  keyboardType="decimal-pad"
                  editable={isEditing}
                />
              </View>
            </View>
            
            {/* Overtrade Limits */}
            <View style={styles.configSection}>
              <Text style={styles.configSectionTitle}>Overtrade Limits</Text>
              
              <View style={styles.configItem}>
                <Text style={styles.configLabel}>Hourly Trade Limit</Text>
                <TextInput
                  style={styles.configInput}
                  value={editedSettings.overtradeHourlyLimit.toString()}
                  onChangeText={(v) => setEditedSettings(prev => ({ 
                    ...prev, 
                    overtradeHourlyLimit: parseInt(v) || 0 
                  }))}
                  keyboardType="number-pad"
                  editable={isEditing}
                />
              </View>
              
              <View style={styles.configItem}>
                <Text style={styles.configLabel}>Daily Trade Limit</Text>
                <TextInput
                  style={styles.configInput}
                  value={editedSettings.overtradeDailyLimit.toString()}
                  onChangeText={(v) => setEditedSettings(prev => ({ 
                    ...prev, 
                    overtradeDailyLimit: parseInt(v) || 0 
                  }))}
                  keyboardType="number-pad"
                  editable={isEditing}
                />
              </View>
            </View>
            
            {/* Action Buttons */}
            <View style={styles.actionSection}>
              {isEditing ? (
                <View style={styles.editActions}>
                  <TouchableOpacity 
                    style={[styles.actionBtn, styles.cancelBtn]}
                    onPress={() => {
                      setEditedSettings(settings);
                      setIsEditing(false);
                    }}
                  >
                    <Text style={styles.cancelBtnText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={[styles.actionBtn, styles.saveBtn]}
                    onPress={handleSaveSettings}
                  >
                    <Ionicons name="checkmark" size={18} color={colors.textPrimary} />
                    <Text style={styles.saveBtnText}>Save</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <TouchableOpacity 
                  style={[styles.actionBtn, styles.editBtn]}
                  onPress={() => setIsEditing(true)}
                >
                  <Ionicons name="create" size={18} color={colors.primary} />
                  <Text style={styles.editBtnText}>Edit Settings</Text>
                </TouchableOpacity>
              )}
            </View>
            
            {/* Danger Zone */}
            <View style={styles.dangerSection}>
              <Text style={styles.dangerTitle}>Danger Zone</Text>
              
              <TouchableOpacity 
                style={styles.dangerBtn}
                onPress={handleResetSettings}
              >
                <Ionicons name="refresh" size={18} color={colors.warning} />
                <Text style={styles.dangerBtnText}>Reset Settings to Default</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.dangerBtn, styles.dangerBtnCritical]}
                onPress={handleResetPaperTrade}
              >
                <Ionicons name="trash" size={18} color={colors.error} />
                <Text style={[styles.dangerBtnText, { color: colors.error }]}>
                  Reset All Paper Trades
                </Text>
              </TouchableOpacity>
            </View>
            
            {/* Bottom padding */}
            <View style={{ height: 40 }} />
          </ScrollView>
        );
      
      case 'INFO':
        return (
          <View style={styles.infoContainer}>
            <View style={styles.infoSection}>
              <Text style={styles.infoLabel}>Backend URL</Text>
              <Text style={styles.infoValue}>{process.env.EXPO_PUBLIC_BACKEND_URL}</Text>
            </View>
            <View style={styles.infoSection}>
              <Text style={styles.infoLabel}>Version</Text>
              <Text style={styles.infoValue}>2.0.0 (Phase 3)</Text>
            </View>
            <View style={styles.infoSection}>
              <Text style={styles.infoLabel}>Current Capital</Text>
              <Text style={styles.infoValue}>₹{totalCapital.toLocaleString()}</Text>
            </View>
            <View style={styles.infoSection}>
              <Text style={styles.infoLabel}>Architecture</Text>
              <Text style={styles.infoValue}>5-Tab Locked</Text>
            </View>
          </View>
        );
    }
  };
  
  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Tab Switcher - 4 tabs: Risk, Behavior, Config, Info */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'RISK' && styles.tabActive]}
          onPress={() => setActiveTab('RISK')}
        >
          <Ionicons 
            name="shield" 
            size={14} 
            color={activeTab === 'RISK' ? colors.textPrimary : colors.textSecondary} 
          />
          <Text style={[styles.tabText, activeTab === 'RISK' && styles.tabTextActive]}>
            Risk
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'BEHAVIOR' && styles.tabActive]}
          onPress={() => setActiveTab('BEHAVIOR')}
        >
          <Ionicons 
            name="analytics" 
            size={14} 
            color={activeTab === 'BEHAVIOR' ? colors.textPrimary : colors.textSecondary} 
          />
          <Text style={[styles.tabText, activeTab === 'BEHAVIOR' && styles.tabTextActive]}>
            Behavior
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'CONFIG' && styles.tabActive]}
          onPress={() => setActiveTab('CONFIG')}
        >
          <Ionicons 
            name="options" 
            size={14} 
            color={activeTab === 'CONFIG' ? colors.textPrimary : colors.textSecondary} 
          />
          <Text style={[styles.tabText, activeTab === 'CONFIG' && styles.tabTextActive]}>
            Config
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'INFO' && styles.tabActive]}
          onPress={() => setActiveTab('INFO')}
        >
          <Ionicons 
            name="information-circle" 
            size={14} 
            color={activeTab === 'INFO' ? colors.textPrimary : colors.textSecondary} 
          />
          <Text style={[styles.tabText, activeTab === 'INFO' && styles.tabTextActive]}>
            Info
          </Text>
        </TouchableOpacity>
      </View>
      
      {/* Tab Content */}
      <View style={styles.content}>
        {renderTabContent()}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: 8,
    padding: 4,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    borderRadius: 6,
    gap: 4,
  },
  tabActive: {
    backgroundColor: colors.primary,
  },
  tabText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  tabTextActive: {
    color: colors.textPrimary,
  },
  content: {
    flex: 1,
  },
  // Config styles
  configContainer: {
    flex: 1,
    padding: spacing.md,
  },
  configSection: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  configSectionTitle: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: spacing.md,
  },
  configItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  configLabel: {
    ...typography.body,
    color: colors.textPrimary,
    flex: 1,
  },
  configInput: {
    ...typography.body,
    color: colors.textPrimary,
    backgroundColor: colors.surfaceElevated,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 8,
    minWidth: 100,
    textAlign: 'right',
  },
  actionSection: {
    marginBottom: spacing.md,
  },
  editActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    borderRadius: 10,
    gap: spacing.xs,
  },
  editBtn: {
    backgroundColor: colors.primaryBg,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  editBtnText: {
    ...typography.body,
    color: colors.primary,
    fontWeight: '600',
  },
  saveBtn: {
    backgroundColor: colors.success,
  },
  saveBtnText: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  cancelBtn: {
    backgroundColor: colors.surfaceElevated,
  },
  cancelBtnText: {
    ...typography.body,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  dangerSection: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.error,
  },
  dangerTitle: {
    ...typography.bodySmall,
    color: colors.error,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: spacing.md,
  },
  dangerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    gap: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  dangerBtnCritical: {
    borderBottomWidth: 0,
  },
  dangerBtnText: {
    ...typography.body,
    color: colors.warning,
  },
  // Info styles
  infoContainer: {
    flex: 1,
    padding: spacing.md,
  },
  infoSection: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  infoLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  infoValue: {
    ...typography.body,
    color: colors.textPrimary,
  },
});
