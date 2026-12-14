// src/dashboard/admin/studentManagement/AdmissionProvider.js
import React, { createContext, useContext, useEffect, useState, useMemo } from "react";
import { collection, onSnapshot, query, orderBy, doc, updateDoc, deleteDoc } from "firebase/firestore";
import { Alert } from "react-native";
import { db } from "../../../services/firebase";

const AdmissionContext = createContext(null);

export function useAdmissions() {
  const context = useContext(AdmissionContext);
  if (!context) throw new Error("useAdmissions must be used within an AdmissionProvider");
  return context;
}

export default function AdmissionProvider({ children }) {
  const [admissions, setAdmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isMounted = true;
    const q = query(collection(db, "admissions"), orderBy("createdAt", "desc"));

    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        if (!isMounted) return;
        setAdmissions(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setError(null);
        setLoading(false);
      },
      (err) => {
        if (!isMounted) return;
        setError(err?.message || "Sync failed");
        setLoading(false);
      }
    );

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  const updateAdmission = async (id, updatedData) => {
    try {
      await updateDoc(doc(db, "admissions", id), updatedData);
    } catch (err) {
      Alert.alert("Error", "Database update failed");
      throw err;
    }
  };

  const deleteAdmission = async (id) => {
    if (!id) return;
    try {
      await deleteDoc(doc(db, "admissions", id));
    } catch (err) {
      Alert.alert("Error", "Delete failed");
      throw err;
    }
  };

  const value = useMemo(
    () => ({ admissions, loading, error, updateAdmission, deleteAdmission }),
    [admissions, loading, error]
  );

  return (
    <AdmissionContext.Provider value={value}>
      {typeof children === "function" ? children(value) : children}
    </AdmissionContext.Provider>
  );
}