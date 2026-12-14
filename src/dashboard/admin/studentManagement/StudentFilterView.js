// src/dashboard/admin/studentManagement/StudentFilterView.js
import React from "react";
import { Text, View, TextInput, TouchableOpacity, ScrollView, ActivityIndicator } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import MaterialIcons from "react-native-vector-icons/MaterialIcons";
import StudentCard from "./StudentCard";
import { GLASS, sharedStyles as s } from "./studentTheme";

export default function StudentFilterView({
  title,
  loading,
  loadingText,
  searchPlaceholder,
  searchTerm,
  onSearchChange,
  branchFilter,
  onBranchChange,
  stats,
  students,
  onDelete,
  onSave,
  navigation,
  emptyIcon,
  emptyText,
  children,
}) {
  if (loading) {
    return (
      <View style={s.center}>
        <ActivityIndicator size="large" color={GLASS.primary} />
        <Text style={s.loadingText}>{loadingText}</Text>
      </View>
    );
  }

  return (
    <LinearGradient
      colors={GLASS.pageGradient}
      start={{ x: 0, y: 0 }}
      end={{ x: 0, y: 1 }}
      style={s.flex1}
    >
      <ScrollView
        style={s.transparentScroll}
        contentContainerStyle={{ padding: 12, paddingBottom: 105, paddingTop: 50 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={s.glassCard}>
          <Text style={s.titleText}>{title}</Text>

          <View style={s.searchBox}>
            <MaterialIcons name="search" size={18} color={GLASS.sky} style={{ marginRight: 6 }} />
            <TextInput
              style={s.searchInput}
              placeholder={searchPlaceholder}
              placeholderTextColor={GLASS.placeholder}
              value={searchTerm}
              onChangeText={onSearchChange}
            />
          </View>

          <View style={s.branchTabsRow}>
            {["all", "Main", "East"].map((b) => {
              const isSelected = branchFilter === b;
              const countVal = b === "all" ? stats.all : b === "Main" ? stats.main : stats.east;
              return (
                <TouchableOpacity
                  key={b}
                  style={[s.branchTab, isSelected && s.activeBranchTab]}
                  onPress={() => onBranchChange(b)}
                  activeOpacity={0.8}
                >
                  <Text style={[s.branchTabText, isSelected && s.activeBranchTabText]}>
                    {b.toUpperCase()} ({countVal})
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View style={s.grid}>
          {students.length > 0 ? (
            students.map((item) => (
              <View key={item.id} style={s.cardWrapper}>
                <StudentCard
                  student={item}
                  onDelete={onDelete}
                  onSave={onSave}
                  navigation={navigation}
                />
              </View>
            ))
          ) : (
            <View style={s.emptyBox}>
              {emptyIcon && (
                <MaterialIcons name={emptyIcon} size={40} color="#93c5fd" style={{ marginBottom: 6 }} />
              )}
              <Text style={s.emptyText}>{emptyText}</Text>
            </View>
          )}
        </View>

        {children}
      </ScrollView>
    </LinearGradient>
  );
}