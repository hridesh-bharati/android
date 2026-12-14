// src/dashboard/admin/studentManagement/NewAdmissions.jsx
import React, { useState, useMemo } from "react";
import { useAdmissions } from "./AdmissionProvider";
import { getActualStatus } from "./StudentCard";
import StudentFilterView from "./StudentFilterView";
import { BRANCH_MAP } from "./studentTheme";

export default function NewAdmissions({ navigation }) {
  const { admissions, loading, updateAdmission, deleteAdmission } = useAdmissions();
  const [branchFilter, setBranchFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");

  const { filteredList, stats } = useMemo(() => {
    const counts = { all: 0, main: 0, east: 0 };
    const search = searchTerm.toLowerCase().trim();

    const pendingStudents = admissions.filter((item) => getActualStatus(item) === "pending");
    counts.all = pendingStudents.length;

    const list = pendingStudents.filter((item) => {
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

  return (
    <StudentFilterView
      title={`New Applications (${filteredList.length})`}
      loading={loading}
      loadingText="Loading new applications..."
      searchPlaceholder="Search applicants..."
      searchTerm={searchTerm}
      onSearchChange={setSearchTerm}
      branchFilter={branchFilter}
      onBranchChange={setBranchFilter}
      stats={stats}
      students={filteredList}
      onDelete={deleteAdmission}
      onSave={updateAdmission}
      navigation={navigation}
      emptyIcon="inbox"
      emptyText="No pending admission requests."
    />
  );
}