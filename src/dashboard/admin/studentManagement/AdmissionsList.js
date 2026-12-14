// src/dashboard/admin/studentManagement/AdmissionsList.js
import React, { useState, useMemo, useEffect } from "react";
import { StyleSheet, Text, View, TouchableOpacity } from "react-native";
import MaterialIcons from "react-native-vector-icons/MaterialIcons";
import { useAdmissions } from "./AdmissionProvider";
import { getActualStatus } from "./StudentCard";
import StudentFilterView from "./StudentFilterView";
import { BRANCH_MAP, GLASS } from "./studentTheme";

const PAGE_SIZE = 6;

export default function AdmissionsList({ navigation }) {
  const { admissions, loading, updateAdmission, deleteAdmission } = useAdmissions();
  const [branchFilter, setBranchFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const { filteredList, stats } = useMemo(() => {
    const counts = { all: 0, main: 0, east: 0 };
    const search = searchTerm.toLowerCase().trim();

    const admittedStudents = admissions.filter((item) => {
      const actStat = getActualStatus(item);
      return actStat === "accepted" || actStat === "done";
    });

    counts.all = admittedStudents.length;

    const list = admittedStudents.filter((item) => {
      const bCode = item.branch || item.centerCode;
      if (bCode === BRANCH_MAP.Main) counts.main++;
      if (bCode === BRANCH_MAP.East) counts.east++;

      return (
        (branchFilter === "all" || bCode === BRANCH_MAP[branchFilter]) &&
        (!search ||
          [item.name, item.fullName, item.regNo, item.phone, item.mobile, item.email].some((f) =>
            f?.toLowerCase().includes(search)
          ))
      );
    });

    return { filteredList: list, stats: counts };
  }, [admissions, branchFilter, searchTerm]);

  useEffect(() => {
    setCurrentPage(1);
  }, [branchFilter, searchTerm]);

  const totalPages = Math.max(1, Math.ceil(filteredList.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  const paginatedList = useMemo(() => {
    const startIndex = (safePage - 1) * PAGE_SIZE;
    return filteredList.slice(startIndex, startIndex + PAGE_SIZE);
  }, [filteredList, safePage]);

  return (
    <StudentFilterView
      title={`Admitted Students (${stats.all})`}
      loading={loading}
      loadingText="Loading records..."
      searchPlaceholder="Search students..."
      searchTerm={searchTerm}
      onSearchChange={setSearchTerm}
      branchFilter={branchFilter}
      onBranchChange={setBranchFilter}
      stats={stats}
      students={paginatedList}
      onDelete={deleteAdmission}
      onSave={updateAdmission}
      navigation={navigation}
      emptyText="No records found."
    >
      {filteredList.length > PAGE_SIZE && (
        <View style={styles.paginationBar}>
          <TouchableOpacity
            style={[styles.pageBtn, safePage <= 1 && styles.pageBtnDisabled]}
            onPress={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={safePage <= 1}
            activeOpacity={0.8}
          >
            <MaterialIcons
              name="chevron-left"
              size={16}
              color={safePage <= 1 ? GLASS.placeholder : GLASS.primary}
            />
            <Text style={[styles.pageBtnText, safePage <= 1 && styles.pageBtnTextDisabled]}>
              Prev
            </Text>
          </TouchableOpacity>

          <Text style={styles.pageInfo}>
            Page {safePage} of {totalPages}
          </Text>

          <TouchableOpacity
            style={[styles.pageBtn, safePage >= totalPages && styles.pageBtnDisabled]}
            onPress={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            disabled={safePage >= totalPages}
            activeOpacity={0.8}
          >
            <Text style={[styles.pageBtnText, safePage >= totalPages && styles.pageBtnTextDisabled]}>
              Next
            </Text>
            <MaterialIcons
              name="chevron-right"
              size={16}
              color={safePage >= totalPages ? GLASS.placeholder : GLASS.primary}
            />
          </TouchableOpacity>
        </View>
      )}
    </StudentFilterView>
  );
}

const styles = StyleSheet.create({
  paginationBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: GLASS.card,
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 12,
    shadowColor: "#1d4ed8",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  pageBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: GLASS.pill,
  },
  pageBtnDisabled: { backgroundColor: "#f8fafc", opacity: 0.55 },
  pageBtnText: { fontSize: 11.5, fontWeight: "700", color: GLASS.primary },
  pageBtnTextDisabled: { color: GLASS.placeholder },
  pageInfo: { fontSize: 11.5, fontWeight: "700", color: GLASS.sub },
});