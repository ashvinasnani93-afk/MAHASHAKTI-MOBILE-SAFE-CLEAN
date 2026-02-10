// ==========================================
// NAVIGATION ARCHITECTURE - LOCKED
// 5 Tabs Only: Dashboard, Signals, Scanner, Trades, Settings
// ==========================================

import React from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../src/theme/colors';
import ErrorBoundary from '../src/components/ErrorBoundary';

export default function TabLayout() {
  return (
    <ErrorBoundary>
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.textSecondary,
          tabBarStyle: {
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
            borderTopWidth: 1,
            height: 60,
            paddingBottom: 8,
            paddingTop: 8,
          },
          headerStyle: {
            backgroundColor: colors.surface,
          },
          headerTintColor: colors.textPrimary,
          headerTitleStyle: {
            fontWeight: '700',
          },
        }}
      >
        {/* TAB 1: Dashboard */}
        <Tabs.Screen
          name="index"
          options={{
            title: 'Dashboard',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="home" size={size} color={color} />
            ),
          }}
        />
        
        {/* TAB 2: Signals */}
        <Tabs.Screen
          name="signals"
          options={{
            title: 'Signals',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="pulse" size={size} color={color} />
            ),
          }}
        />
        
        {/* TAB 3: Scanner (Intelligence Hub) */}
        <Tabs.Screen
          name="scanner"
          options={{
            title: 'Scanner',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="analytics" size={size} color={color} />
            ),
          }}
        />
        
        {/* TAB 4: Trades (Capital Control Hub) */}
        <Tabs.Screen
          name="trades"
          options={{
            title: 'Trades',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="briefcase" size={size} color={color} />
            ),
          }}
        />
        
        {/* TAB 5: Settings (System Control Hub) */}
        <Tabs.Screen
          name="settings"
          options={{
            title: 'Settings',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="settings" size={size} color={color} />
            ),
          }}
        />
        
        {/* HIDDEN SCREENS - Not in bottom tabs */}
        <Tabs.Screen
          name="option-chain"
          options={{
            href: null, // Hide from tab bar
            title: 'Option Chain',
          }}
        />
        <Tabs.Screen
          name="detail"
          options={{
            href: null, // Hide from tab bar
            title: 'Detail',
          }}
        />
      </Tabs>
    </ErrorBoundary>
  );
}
