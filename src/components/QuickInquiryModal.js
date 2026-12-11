// src/components/QuickInquiryModal.js
import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  Modal,
  Pressable,
  Alert,
  ActivityIndicator,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { COLORS } from '../constants/theme';
import { db } from '../services/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

const ACCENT = COLORS?.secondary || '#0284c7';
const INITIAL_FORM = { name: '', phone: '', message: '' };
const FIELDS = [
  { key: 'name', label: 'Full Name', placeholder: 'Enter your name' },
  {
    key: 'phone',
    label: 'Mobile Number',
    placeholder: '10-digit mobile number',
    keyboardType: 'phone-pad',
    maxLength: 10,
  },
  {
    key: 'message',
    label: 'Message (Optional)',
    placeholder: 'Courses, fees, batches...',
    multiline: true,
    numberOfLines: 2,
  },
];

export default function QuickInquiryModal() {
  const [visible, setVisible] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);
  const [loading, setLoading] = useState(false);

  const closeModal = () => {
    if (!loading) setVisible(false);
  };

  const setField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = async () => {
    const name = form.name.trim();
    const phone = form.phone.trim();

    if (!name || !phone) {
      return Alert.alert('Error', 'Please enter your name and phone number.');
    }
    if (phone.length < 10) {
      return Alert.alert('Error', 'Please enter a valid 10-digit mobile number.');
    }

    setLoading(true);
    try {
      await addDoc(collection(db, 'inquiries'), {
        name,
        phone,
        message: form.message.trim() || 'No specific query provided',
        status: 'pending',
        createdAt: serverTimestamp(),
      });

      Alert.alert('Success!', 'Thank you! Our counselor will call you back shortly.');
      setForm(INITIAL_FORM);
      setVisible(false);
    } catch (error) {
      console.error('Error submitting inquiry:', error);
      Alert.alert('Error', 'Failed to submit inquiry. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <TouchableOpacity
        style={styles.floatingBtn}
        activeOpacity={0.85}
        onPress={() => setVisible(true)}
      >
        <MaterialIcons name="headset-mic" size={16} color="#ffffff" />
        <Text style={styles.floatingText}>Enquiry</Text>
      </TouchableOpacity>

      <Modal
        animationType="fade"
        transparent
        visible={visible}
        onRequestClose={closeModal}
        statusBarTranslucent
      >
        <Pressable style={styles.overlay} onPress={closeModal}>
          <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
            <View style={styles.header}>
              <View>
                <Text style={styles.title}>Quick Enquiry</Text>
                <Text style={styles.subtitle}>Callback from Drishtee</Text>
              </View>
              <TouchableOpacity onPress={closeModal} style={styles.closeBtn}>
                <MaterialIcons name="close" size={16} color="#64748b" />
              </TouchableOpacity>
            </View>

            <View style={styles.form}>
              {FIELDS.map(({ key, label, placeholder, keyboardType, maxLength, multiline, numberOfLines }) => (
                <View key={key} style={styles.inputGroup}>
                  <Text style={styles.label}>{label}</Text>
                  <TextInput
                    style={[styles.input, multiline && styles.textArea]}
                    placeholder={placeholder}
                    placeholderTextColor="#94a3b8"
                    keyboardType={keyboardType}
                    maxLength={maxLength}
                    multiline={multiline}
                    numberOfLines={numberOfLines}
                    value={form[key]}
                    onChangeText={(val) => setField(key, val)}
                  />
                </View>
              ))}

              <TouchableOpacity
                style={[styles.submitBtn, loading && styles.disabledBtn]}
                activeOpacity={0.8}
                onPress={handleSubmit}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#ffffff" size="small" />
                ) : (
                  <>
                    <Text style={styles.submitText}>Request Callback</Text>
                    <MaterialIcons name="arrow-forward" size={15} color="#ffffff" />
                  </>
                )}
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  floatingBtn: {
    position: 'absolute',
    right: 14,
    bottom: 75,
    backgroundColor: ACCENT,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 11,
    borderRadius: 16,
    zIndex: 99,
    elevation: 5,
    shadowColor: ACCENT,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    gap: 4,
  },
  floatingText: { color: '#ffffff', fontWeight: '700', fontSize: 11 },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  sheet: {
    width: '100%',
    maxWidth: 360,
    marginTop: 20,
    backgroundColor: '#ffffff',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    elevation: 10,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  title: { fontSize: 15, fontWeight: '700', color: '#0f172a' },
  subtitle: { fontSize: 11, color: '#64748b', marginTop: 1 },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  form: { gap: 10 },
  inputGroup: { gap: 4 },
  label: { fontSize: 11, fontWeight: '600', color: '#334155' },
  input: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 8,
    fontSize: 12.5,
    color: '#0f172a',
  },
  textArea: { height: 62, textAlignVertical: 'top' },
  submitBtn: {
    backgroundColor: ACCENT,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: 10,
    marginTop: 4,
    gap: 5,
  },
  disabledBtn: { opacity: 0.7 },
  submitText: { color: '#ffffff', fontSize: 13, fontWeight: '700' },
});