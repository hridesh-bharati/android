// src/screens/AccountScreen.js
import React, { useContext, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
  Share,
  Linking,
  StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { AuthContext } from '../context/AuthContext';

const GRADIENT = ['#0f172a', '#004db1', '#0284c7'];
const PRIMARY = '#004db1';
const TEXT_DARK = '#0f172a';
const TEXT_MUTED = '#64748b';
const SURFACE = '#ffffff';
const BG = '#f4f6f9';
const BORDER = '#e2e8f0';
const SUPPORT_EMAIL = 'hridesh027@gmail.com';

function AccountRow({
  icon,
  badgeBg = PRIMARY,
  title,
  subtitle,
  metaTag,
  onPress,
  isFirst = false,
}) {
  return (
    <TouchableOpacity
      style={[styles.row, isFirst && styles.firstRow]}
      onPress={onPress}
      activeOpacity={0.72}
    >
      <View style={[styles.iconBadge, { backgroundColor: badgeBg }]}>
        <MaterialIcons name={icon} size={18} color="#ffffff" />
      </View>

      <View style={styles.rowBody}>
        <View style={styles.titleRow}>
          <Text style={styles.rowTitle} numberOfLines={1}>
            {title}
          </Text>
          {metaTag ? (
            <View style={styles.metaPill}>
              <Text style={styles.metaText}>{metaTag}</Text>
            </View>
          ) : null}
        </View>
        {subtitle ? (
          <Text style={styles.rowSub} numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>

      <MaterialIcons name="chevron-right" size={20} color="#94a3b8" />
    </TouchableOpacity>
  );
}

export default function AccountScreen() {
  const navigation = useNavigation();
  const { user } = useContext(AuthContext) || {};

  const currentEmail = user?.email || 'student.drishtee@gmail.com';
  const displayName = user?.name || user?.displayName || 'Drishtee Student';
  const studentId = user?.studentId || user?.rollNo || 'DIIT124-GUEST';

  const [showEmailModal, setShowEmailModal] = useState(false);
  const [newEmailInput, setNewEmailInput] = useState('');
  const [emailReason, setEmailReason] = useState('');
  const [pendingEmailReq, setPendingEmailReq] = useState('');
  const [lastInfoExport, setLastInfoExport] = useState('Not requested yet');

  const handleSubmitEmailRequest = () => {
    const trimmed = newEmailInput.trim();
    const isValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);

    if (!isValid) {
      Alert.alert('Invalid Email', 'Please enter a valid new email address.');
      return;
    }

    setPendingEmailReq(trimmed);
    setShowEmailModal(false);

    const subject = encodeURIComponent('Request to Change Registered Email');
    const body = encodeURIComponent(
      [
        'Hello Drishtee Support,',
        '',
        `Student Name: ${displayName}`,
        `Student ID: ${studentId}`,
        `Current Email: ${currentEmail}`,
        `Requested New Email: ${trimmed}`,
        `Reason: ${emailReason.trim() || 'Account email update'}`,
      ].join('\n')
    );

    setNewEmailInput('');
    setEmailReason('');

    Alert.alert(
      'Request Prepared',
      `Email change request noted for ${trimmed}. Open your mail app to send it to helpdesk?`,
      [
        { text: 'Done', style: 'cancel' },
        {
          text: 'Send Email',
          onPress: () =>
            Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`).catch(
              () => Alert.alert('Mail App Unavailable', `Send request to ${SUPPORT_EMAIL}`)
            ),
        },
      ]
    );
  };

  const handleRequestAccountInfo = async () => {
    const summary = [
      'DRISHTEE COMPUTER CENTRE — ACCOUNT SUMMARY',
      `Name: ${displayName}`,
      `Student ID: ${studentId}`,
      `Email Address: ${currentEmail}`,
      `Pending Email Request: ${pendingEmailReq || 'None'}`,
      'Center: Nichlaul, Maharajganj (UP) • Regd. No: 14/2025',
    ].join('\n');

    setLastInfoExport(new Date().toLocaleDateString());

    try {
      await Share.share({
        title: 'Drishtee Account Summary',
        message: summary,
      });
    } catch (_) {
      Alert.alert('Account Summary', summary);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <LinearGradient
          colors={GRADIENT}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroCard}
        >
          <View style={styles.circleDecor} />

          <View style={styles.heroTop}>
            <View style={styles.avatar}>
              <Text style={styles.avatarLetter}>
                {displayName.charAt(0).toUpperCase()}
              </Text>
            </View>

            <View style={styles.heroMeta}>
              <Text style={styles.heroName} numberOfLines={1}>
                {displayName}
              </Text>
              <Text style={styles.heroEmail} numberOfLines={1}>
                {currentEmail}
              </Text>
              <View style={styles.idBadge}>
                <MaterialIcons name="badge" size={12} color="#e0f2fe" />
                <Text style={styles.idText}>{studentId}</Text>
              </View>
            </View>
          </View>

          <View style={styles.heroStrip}>
            <MaterialIcons name="verified-user" size={14} color="#7dd3fc" />
            <Text style={styles.heroStripText}>
              Registered profile details & account requests
            </Text>
          </View>
        </LinearGradient>

        <Text style={styles.sectionLabel}>EMAIL & ACCOUNT IDENTITY</Text>
        <View style={styles.groupCard}>
          <AccountRow
            isFirst
            icon="alternate-email"
            badgeBg="#0284c7"
            title="Registered Email"
            subtitle={currentEmail}
            metaTag="Primary"
            onPress={() =>
              Alert.alert(
                'Registered Email',
                `Email: ${currentEmail}\nStudent ID: ${studentId}`
              )
            }
          />
          <AccountRow
            icon="mark-email-unread"
            badgeBg="#0d9488"
            title="Request Email Change"
            subtitle={
              pendingEmailReq
                ? `Pending review: ${pendingEmailReq}`
                : 'Submit a request to update your registered email'
            }
            metaTag={pendingEmailReq ? 'Pending' : 'Request'}
            onPress={() => setShowEmailModal(true)}
          />
        </View>

        <Text style={styles.sectionLabel}>RECORDS & ACCOUNT DATA</Text>
        <View style={styles.groupCard}>
          <AccountRow
            isFirst
            icon="description"
            badgeBg="#0891b2"
            title="Export Account Summary"
            subtitle={`Share profile & ID summary • Last exported: ${lastInfoExport}`}
            metaTag="Share"
            onPress={handleRequestAccountInfo}
          />
          <AccountRow
            icon="verified-user"
            badgeBg="#10b981"
            title="Certificate Verification"
            subtitle="Check official course & diploma records"
            onPress={() => navigation.navigate('Verification')}
          />
        </View>
      </ScrollView>

      <Modal
        visible={showEmailModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowEmailModal(false)}
      >
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>Request Email Change</Text>
            <Text style={styles.sheetSub}>Current email: {currentEmail}</Text>

            <TextInput
              style={styles.input}
              placeholder="New email address"
              placeholderTextColor="#94a3b8"
              keyboardType="email-address"
              autoCapitalize="none"
              value={newEmailInput}
              onChangeText={setNewEmailInput}
            />

            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Reason for email change (optional)"
              placeholderTextColor="#94a3b8"
              multiline
              value={emailReason}
              onChangeText={setEmailReason}
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setShowEmailModal(false)}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.saveBtn}
                onPress={handleSubmitEmailRequest}
              >
                <Text style={styles.saveText}>Prepare Request</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG },
  scroll: { flex: 1 },
  content: { paddingTop: 60, paddingHorizontal: 14, paddingBottom: 32 },
  heroCard: {
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
    overflow: 'hidden',
    position: 'relative',
  },
  circleDecor: {
    position: 'absolute',
    top: -36,
    right: -30,
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: 'rgba(255, 255, 255, 0.10)',
  },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: { fontSize: 22, fontWeight: '900', color: PRIMARY },
  heroMeta: { flex: 1 },
  heroName: { fontSize: 17, fontWeight: '800', color: '#ffffff' },
  heroEmail: { fontSize: 12, color: '#e0f2fe', marginTop: 2 },
  idBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
  },
  idText: { fontSize: 10.5, fontWeight: '700', color: '#ffffff' },
  heroStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 14,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.16)',
  },
  heroStripText: { fontSize: 11.5, color: '#e0f2fe', flex: 1 },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: TEXT_MUTED,
    letterSpacing: 0.7,
    marginBottom: 6,
    marginLeft: 4,
  },
  groupCard: {
    backgroundColor: SURFACE,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BORDER,
    marginBottom: 14,
    overflow: 'hidden',
  },
  firstRow: { borderTopWidth: 0 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12.5,
    paddingHorizontal: 14,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  iconBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  rowBody: { flex: 1, paddingRight: 8 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rowTitle: { fontSize: 14, fontWeight: '700', color: TEXT_DARK },
  metaPill: {
    backgroundColor: '#eff6ff',
    borderWidth: 1,
    borderColor: '#bfdbfe',
    paddingHorizontal: 7,
    paddingVertical: 1.5,
    borderRadius: 6,
  },
  metaText: { fontSize: 10, fontWeight: '700', color: PRIMARY },
  rowSub: { fontSize: 11.5, color: TEXT_MUTED, marginTop: 2, lineHeight: 16 },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    padding: 18,
  },
  sheet: {
    backgroundColor: SURFACE,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: BORDER,
  },
  sheetTitle: { fontSize: 17, fontWeight: '800', color: TEXT_DARK },
  sheetSub: { fontSize: 12, color: TEXT_MUTED, marginTop: 4, marginBottom: 12 },
  input: {
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13.5,
    color: TEXT_DARK,
    backgroundColor: '#ffffff',
    marginBottom: 10,
  },
  textArea: { minHeight: 68, textAlignVertical: 'top' },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 4 },
  cancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: '#f1f5f9',
  },
  cancelText: { fontSize: 12.5, fontWeight: '700', color: TEXT_MUTED },
  saveBtn: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: PRIMARY,
  },
  saveText: { fontSize: 12.5, fontWeight: '700', color: '#ffffff' },
});