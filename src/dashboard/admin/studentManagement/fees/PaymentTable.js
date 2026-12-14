// src/dashboard/admin/studentManagement/fees/PaymentTable.js
import React from "react";
import { StyleSheet, Text, View, TouchableOpacity, Modal, Pressable, Alert } from "react-native";
import MaterialIcons from "react-native-vector-icons/MaterialIcons";
import { deletePayment, FEE_GLASS } from "./FeeServices";

export default function PaymentTable({ payments = [], student }) {
  const [deleteModalVisible, setDeleteModalVisible] = React.useState(false);
  const [selectedPaymentId, setSelectedPaymentId] = React.useState(null);

  const confirmDelete = (pid) => {
    setSelectedPaymentId(pid);
    setDeleteModalVisible(true);
  };

  const handleDeleteAction = async () => {
    const studentIdentifier =
      typeof student === "string" ? student : student?.email || student?.id;
    if (!studentIdentifier || !selectedPaymentId) return;

    try {
      await deletePayment(studentIdentifier, selectedPaymentId);
      setDeleteModalVisible(false);
      setSelectedPaymentId(null);
    } catch (error) {
      Alert.alert("Error", error.message);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <MaterialIcons name="receipt-long" size={20} color={FEE_GLASS.primary} />
          <Text style={styles.sectionTitle}>Recent Transactions</Text>
        </View>
        <Text style={styles.countBadge}>{payments.length} Payments</Text>
      </View>

      {payments.length > 0 ? (
        payments.map((p, index) => {
          const isOnline =
            p.method?.toLowerCase().includes("online") || p.method?.toLowerCase().includes("upi");
          const iconName = isOnline ? "qr-code-scanner" : "payments";
          const iconBg = isOnline ? FEE_GLASS.tint : FEE_GLASS.successSoft;
          const iconColor = isOnline ? FEE_GLASS.sky : FEE_GLASS.success;

          return (
            <View key={p.id || index} style={styles.transactionCard}>
              <View style={[styles.iconContainer, { backgroundColor: iconBg }]}>
                <MaterialIcons name={iconName} size={20} color={iconColor} />
              </View>

              <View style={styles.detailsContainer}>
                <Text style={styles.noteText} numberOfLines={1}>
                  {p.note} {p.otherType ? `(${p.otherType})` : ""}
                </Text>
                <Text style={styles.dateText}>
                  Paid on {p.depositDate || p.date} •{" "}
                  <Text style={styles.methodLabel}>{p.method || "Cash"}</Text>
                </Text>
                {p.dueDate && <Text style={styles.dueText}>Due: {p.dueDate}</Text>}
              </View>

              <View style={styles.rightContainer}>
                <Text style={styles.amountText}>+₹{p.amount}</Text>
                <TouchableOpacity
                  onPress={() => confirmDelete(p.id)}
                  style={styles.deleteBtn}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  activeOpacity={0.75}
                >
                  <MaterialIcons name="delete-outline" size={18} color={FEE_GLASS.danger} />
                </TouchableOpacity>
              </View>
            </View>
          );
        })
      ) : (
        <View style={styles.emptyBox}>
          <MaterialIcons name="receipt-long" size={36} color="#93c5fd" style={{ marginBottom: 8 }} />
          <Text style={styles.emptyText}>No transaction records found.</Text>
        </View>
      )}

      <Modal
        transparent
        visible={deleteModalVisible}
        animationType="fade"
        onRequestClose={() => setDeleteModalVisible(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setDeleteModalVisible(false)}>
          <View style={styles.modalContent} onStartShouldSetResponder={() => true}>
            <Text style={styles.modalTitle}>Delete Payment</Text>
            <Text style={styles.modalBodyText}>
              Are you sure you want to delete this payment permanently?
            </Text>

            <View style={styles.modalActionRow}>
              <TouchableOpacity
                style={styles.cancelModalBtn}
                onPress={() => setDeleteModalVisible(false)}
                activeOpacity={0.8}
              >
                <Text style={styles.cancelModalBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.confirmModalBtn}
                onPress={handleDeleteAction}
                activeOpacity={0.8}
              >
                <Text style={styles.confirmModalBtnText}>Confirm</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: "transparent", marginTop: 6 },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 8, flex: 1 },
  sectionTitle: { fontSize: 14, fontWeight: "800", color: FEE_GLASS.ink, letterSpacing: 0.2 },
  countBadge: {
    fontSize: 10,
    fontWeight: "700",
    color: FEE_GLASS.primary,
    backgroundColor: FEE_GLASS.pill,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  transactionCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: FEE_GLASS.card,
    borderRadius: 18,
    padding: 12,
    marginBottom: 10,
    shadowColor: "#1d4ed8",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  iconContainer: {
    width: 42,
    height: 42,
    borderRadius: 21,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  detailsContainer: { flex: 1, marginRight: 8 },
  noteText: { fontSize: 13, fontWeight: "700", color: FEE_GLASS.ink, marginBottom: 3 },
  dateText: { fontSize: 10.5, color: FEE_GLASS.muted, fontWeight: "500" },
  methodLabel: { fontWeight: "700", color: FEE_GLASS.sub },
  dueText: { fontSize: 9.5, color: FEE_GLASS.danger, fontWeight: "600", marginTop: 2 },
  rightContainer: { alignItems: "flex-end", justifyContent: "center" },
  amountText: { fontSize: 14, fontWeight: "800", color: FEE_GLASS.success, marginBottom: 4 },
  deleteBtn: { padding: 2 },
  emptyBox: {
    backgroundColor: FEE_GLASS.card,
    borderRadius: 18,
    padding: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyText: { color: FEE_GLASS.muted, fontWeight: "600", fontSize: 12 },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.48)",
    justifyContent: "center",
    alignItems: "center",
    padding: 16,
  },
  modalContent: {
    width: "100%",
    maxWidth: 320,
    backgroundColor: FEE_GLASS.white,
    borderRadius: 22,
    padding: 20,
    elevation: 10,
  },
  modalTitle: { fontSize: 16, fontWeight: "800", color: FEE_GLASS.ink, marginBottom: 8 },
  modalBodyText: { fontSize: 13, color: FEE_GLASS.sub, marginBottom: 20, fontWeight: "500" },
  modalActionRow: { flexDirection: "row", justifyContent: "flex-end", gap: 10 },
  cancelModalBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: FEE_GLASS.tab,
  },
  cancelModalBtnText: { fontSize: 12, fontWeight: "700", color: FEE_GLASS.sub },
  confirmModalBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: FEE_GLASS.danger,
  },
  confirmModalBtnText: { fontSize: 12, fontWeight: "700", color: FEE_GLASS.white },
});