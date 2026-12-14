// src/screens/AdmissionScreen.js
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  ScrollView,
  TouchableOpacity,
  Platform,
  Image,
  Modal,
  Pressable,
  ActivityIndicator,
  Switch,
  StatusBar,
  KeyboardAvoidingView,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import * as ImagePicker from 'expo-image-picker';
import Toast from 'react-native-toast-message';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import DateTimePicker from '@react-native-community/datetimepicker';
import { auth, db } from '../services/firebase';
import { sendEmailNotification, otpTemplate } from '../services/emailService';

const T = {
  primary: '#0D3B8E',
  primaryDark: '#092B68',
  primarySoft: '#EEF4FF',
  accent: '#F59E0B',
  accentSoft: '#FEF3C7',
  bg: '#F8FAFC',
  white: '#FFFFFF',
  inputBg: '#F1F5F9',
  ink: '#0F172A',
  subInk: '#64748B',
  placeholder: '#94A3B8',
  border: '#E2E8F0',
  danger: '#EF4444',
  success: '#10B981',
  successSoft: '#ECFDF5',
};

const BRANCHES = [
  { id: 'DIIT124', name: 'DIIT124 - Main Branch' },
  { id: 'DIIT125', name: 'DIIT125 - East Branch' },
];

const COURSES = [
  'ADCA+', 'ADCA', 'DCA', 'DCAA', 'DTP', 'CDTP', 'CCA', 'CAC',
  'CCC', 'O LEVEL', 'DBI', 'C', 'C++', 'Python', 'JavaScript',
  'TypeScript', 'Tally Prime with GST',
];

const CATEGORIES = ['GEN', 'OBC', 'SC', 'ST', 'EWS'];
const GENDERS = ['Male', 'Female', 'Other'];
const ADDR_FIELDS = ['village', 'postOffice', 'policeStation', 'district', 'state', 'pincode'];

const INITIAL_FORM = {
  branch: '',
  course: '',
  admissionDate: new Date().toISOString().split('T')[0],
  fullName: '',
  fatherName: '',
  motherName: '',
  dob: '',
  gender: '',
  aadhar: '',
  category: '',
  qualification: '',
  mobile: '',
  email: '',
  pincode: '',
  village: '',
  postOffice: '',
  policeStation: '',
  district: '',
  state: '',
  address: '',
  agreed: false,
};

const formatAddress = (src) =>
  `Vill: ${src.village || ''}, PO: ${src.postOffice || ''}, PS: ${src.policeStation || ''}, Dist: ${src.district || ''}, State: ${src.state || ''} - ${src.pincode || ''}`;

const buildToastItem = (icon, color, bg) => ({ text1, text2 }) => (
  <View style={[s.toastBox, { borderColor: color }]}>
    <View style={[s.toastIconWrap, { backgroundColor: bg }]}>
      <MaterialIcons name={icon} size={20} color={color} />
    </View>
    <View style={s.flex1}>
      {text1 ? <Text style={s.toastTitle}>{text1}</Text> : null}
      {text2 ? <Text style={s.toastSub}>{text2}</Text> : null}
    </View>
  </View>
);

const toastConfig = {
  success: buildToastItem('check-circle', T.success, T.successSoft),
  error: buildToastItem('error', T.danger, '#FEF2F2'),
};

function SectionHeader({ icon, title, rightLabel }) {
  return (
    <View style={s.sectionHeader}>
      <View style={s.rowCenter}>
        <View style={s.sectionIconBox}>
          <MaterialIcons name={icon} size={16} color={T.primary} />
        </View>
        <Text style={s.sectionTitle}>{title}</Text>
      </View>
      {rightLabel ? (
        <View style={s.pillBadge}>
          <Text style={s.pillBadgeText}>{rightLabel}</Text>
        </View>
      ) : null}
    </View>
  );
}

function Field({ label, required, style, children }) {
  return (
    <View style={[s.fieldWrap, style]}>
      <Text style={s.label}>
        {label}
        {required ? <Text style={s.req}> *</Text> : null}
      </Text>
      {children}
    </View>
  );
}

function InputField({ label, required, value, onChangeText, placeholder, style, ...rest }) {
  return (
    <Field label={label} required={required} style={style}>
      <TextInput
        style={[s.inputPill, rest.multiline && s.textarea]}
        placeholder={placeholder}
        placeholderTextColor={T.placeholder}
        value={value}
        onChangeText={onChangeText}
        {...rest}
      />
    </Field>
  );
}

function SelectField({ label, required, value, placeholder, icon, onPress, style }) {
  return (
    <Field label={label} required={required} style={style}>
      <TouchableOpacity style={[s.inputPill, s.selectRow]} onPress={onPress} activeOpacity={0.8}>
        <Text style={[s.selectText, !value && s.placeholderText]} numberOfLines={1}>
          {value || placeholder}
        </Text>
        <MaterialIcons name={icon} size={19} color={value ? T.primary : T.subInk} />
      </TouchableOpacity>
    </Field>
  );
}

function RowGroup({ children, style }) {
  return <View style={[s.row, style]}>{children}</View>;
}

function ActionButton({ label, icon, onPress, loading, style }) {
  return (
    <TouchableOpacity
      style={[s.amberBtn, style]}
      activeOpacity={0.85}
      onPress={onPress}
      disabled={loading}
    >
      {loading ? (
        <ActivityIndicator color={T.white} />
      ) : (
        <>
          <Text style={s.amberBtnText}>{label}</Text>
          {icon ? <MaterialIcons name={icon} size={18} color={T.white} /> : null}
        </>
      )}
    </TouchableOpacity>
  );
}

export default function AdmissionScreen({ route }) {
  const insets = useSafeAreaInsets();
  const statusHeight = insets?.top || (Platform.OS === 'ios' ? 44 : StatusBar.currentHeight || 24);
  const topOffset = statusHeight + 10;
  const bottomPad = Math.max(insets?.bottom || 0, 16) + 64;

  const [formData, setFormData] = useState(INITIAL_FORM);
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [otpExpiry, setOtpExpiry] = useState(0);
  const [otpInput, setOtpInput] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [emailVerified, setEmailVerified] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [otpLoading, setOtpLoading] = useState(false);
  const [autoAddress, setAutoAddress] = useState(false);
  const [photoUri, setPhotoUri] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [activeDropdown, setActiveDropdown] = useState(null);
  const [showPicker, setShowPicker] = useState(false);
  const [pickerMode, setPickerMode] = useState('admissionDate');
  const [tempDate, setTempDate] = useState(new Date());
  const [loading, setLoading] = useState(false);
  const [imgLoading, setImgLoading] = useState(false);
  const [submittedData, setSubmittedData] = useState(null);

  useEffect(() => {
    const prefillCourse = route?.params?.courseName;
    if (prefillCourse && COURSES.includes(prefillCourse)) {
      setFormData((prev) => ({ ...prev, course: prefillCourse }));
    }
  }, [route?.params?.courseName]);

  const showToast = useCallback(
    (type, text1, text2) => {
      Toast.show({ type, text1, text2, position: 'top', topOffset });
    },
    [topOffset]
  );

  const clearOtp = () => {
    setEmailVerified(false);
    setOtpSent(false);
    setGeneratedOtp('');
    setOtpInput('');
    setEmailError('');
  };

  const resetForm = () => {
    setSubmittedData(null);
    setPhotoUri(null);
    setAutoAddress(false);
    clearOtp();
    setFormData(INITIAL_FORM);
  };

  const updateField = (field, value) => {
    if (field === 'email') clearOtp();
    setFormData((prev) => {
      const next = { ...prev, [field]: value };
      if (autoAddress && ADDR_FIELDS.includes(field)) {
        next.address = formatAddress(next);
      }
      return next;
    });
  };

  const handleSendEmailOtp = async () => {
    const cleanEmail = formData.email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setEmailError('Enter a valid email address');
      showToast('error', 'Invalid Email', 'Please enter a valid email address');
      return;
    }

    try {
      setOtpLoading(true);
      setEmailError('');

      const existingSnap = await getDoc(doc(db, 'admissions', cleanEmail));
      if (existingSnap.exists()) {
        setEmailError('Email already exists');
        showToast('error', 'Email already exists');
        return;
      }

      const code = String(Math.floor(100000 + Math.random() * 900000));
      const studentName = formData.fullName.trim() || 'Student';

      const res = await sendEmailNotification(
        cleanEmail,
        'Email Verification OTP - Drishtee Computer Centre',
        otpTemplate(studentName, code)
      );

      if (!res?.ok) {
        showToast('error', 'OTP Failed', res?.message || 'Could not send OTP email');
        return;
      }

      setGeneratedOtp(code);
      setOtpExpiry(Date.now() + 2 * 60 * 1000);
      setOtpSent(true);
      setOtpInput('');
      showToast('success', 'OTP Sent', `Sent to ${cleanEmail}`);
    } catch (err) {
      showToast('error', 'Error', err?.message || 'Could not send OTP');
    } finally {
      setOtpLoading(false);
    }
  };

  const handleVerifyOtp = () => {
    const cleanCode = otpInput.trim();
    if (!cleanCode || cleanCode.length !== 6) {
      showToast('error', 'Invalid OTP', 'Enter the 6-digit OTP');
      return;
    }
    if (Date.now() > otpExpiry) {
      showToast('error', 'OTP Expired', 'Tap RESEND to get a new OTP');
      return;
    }
    if (cleanCode !== generatedOtp) {
      showToast('error', 'Wrong OTP', 'Entered OTP does not match');
      return;
    }

    setEmailVerified(true);
    showToast('success', 'Verified', 'Email verified successfully');
  };

  const toggleAutoAddress = (val) => {
    setAutoAddress(val);
    if (val) setFormData((prev) => ({ ...prev, address: formatAddress(prev) }));
  };

  const openDateChooser = (mode) => {
    setPickerMode(mode);
    const current = mode === 'admissionDate' ? formData.admissionDate : formData.dob;
    setTempDate(current ? new Date(current) : new Date());
    setShowPicker(true);
  };

  const handleDateChange = (_, selectedDate) => {
    setShowPicker(false);
    if (selectedDate) updateField(pickerMode, selectedDate.toISOString().split('T')[0]);
  };

  const uploadToCloudinary = (filePayload, previewUri) => {
    if (previewUri) setPhotoUri(previewUri);
    setImgLoading(true);
    setUploadProgress(0);

    const data = new FormData();
    if (Platform.OS === 'web') {
      data.append('file', filePayload);
    } else {
      const filename = previewUri.split('/').pop() || 'student_photo.jpg';
      const ext = /\.(\w+)$/.exec(filename)?.[1] || 'jpeg';
      data.append('file', { uri: previewUri, name: filename, type: `image/${ext}` });
    }
    data.append('upload_preset', 'hridesh99!');

    const xhr = new XMLHttpRequest();
    xhr.open('POST', 'https://api.cloudinary.com/v1_1/draowpiml/image/upload', true);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) setUploadProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      setImgLoading(false);
      if (xhr.status === 200) {
        const res = JSON.parse(xhr.responseText);
        if (res.secure_url) {
          setPhotoUri(res.secure_url);
          showToast('success', 'Photo uploaded');
        }
      } else {
        showToast('error', 'Upload Failed', 'Could not upload photo');
      }
    };
    xhr.onerror = () => {
      setImgLoading(false);
      showToast('error', 'Network Error', 'Photo upload failed');
    };
    xhr.send(data);
  };

  const handleFileUpload = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 50 * 1024) {
      showToast('error', 'File Too Large', 'Photo must be under 50KB');
      return;
    }
    uploadToCloudinary(file, URL.createObjectURL(file));
  };

  const openPicker = async () => {
    if (Platform.OS === 'web') {
      document.getElementById('photo-upload')?.click();
      return;
    }

    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      showToast('error', 'Permission Denied', 'Gallery access required');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.6,
    });

    const asset = result.assets?.[0];
    if (result.canceled || !asset) return;
    if (asset.fileSize && asset.fileSize > 50 * 1024) {
      showToast('error', 'File Too Large', 'Photo must be under 50KB');
      return;
    }
    uploadToCloudinary(null, asset.uri);
  };

  const handleSubmit = async () => {
    if (!formData.fullName || !formData.email || !formData.mobile || !formData.course || !formData.branch) {
      showToast('error', 'Missing Fields', 'Fill all mandatory (*) fields');
      return;
    }
    if (!emailVerified) {
      showToast('error', 'Email Not Verified', 'Verify your email with OTP first');
      return;
    }
    if (formData.mobile.length !== 10) {
      showToast('error', 'Invalid Mobile', 'Enter a 10-digit mobile number');
      return;
    }
    if (!photoUri) {
      showToast('error', 'Photo Required', 'Upload student photograph');
      return;
    }
    if (!formData.agreed) {
      showToast('error', 'Declaration Required', 'Accept the declaration box');
      return;
    }

    setLoading(true);
    const applicationId = 'DCC-' + Math.floor(100000 + Math.random() * 900000);
    const emailKey = formData.email.trim().toLowerCase();

    try {
      const docRef = doc(db, 'admissions', emailKey);
      const existing = await getDoc(docRef);
      if (existing.exists()) {
        setEmailError('Email already exists');
        showToast('error', 'Email already exists');
        return;
      }

      const finalRecord = {
        applicationId,
        name: formData.fullName.trim(),
        fatherName: formData.fatherName.trim(),
        motherName: formData.motherName.trim(),
        course: formData.course,
        branch: formData.branch,
        admissionDate: formData.admissionDate,
        dob: formData.dob,
        gender: formData.gender,
        aadharNo: formData.aadhar || '',
        category: formData.category,
        qualification: formData.qualification,
        mobile: formData.mobile,
        email: emailKey,
        emailVerified: true,
        uid: auth?.currentUser?.uid || null,
        pincode: formData.pincode,
        village: formData.village,
        post: formData.postOffice,
        thana: formData.policeStation,
        city: formData.district,
        state: formData.state,
        address: formData.address,
        photoUrl: photoUri,
        status: 'pending',
        createdAt: serverTimestamp(),
        appliedDate: new Date().toISOString(),
      };

      await setDoc(docRef, finalRecord);
      setSubmittedData(finalRecord);
      showToast('success', 'Admission Submitted', `Application ID: ${applicationId}`);
    } catch (error) {
      showToast('error', 'Submission Failed', error?.message || 'Try again');
    } finally {
      setLoading(false);
    }
  };

  const dropdownOptions = useMemo(() => {
    if (activeDropdown === 'branch') return BRANCHES.map((b) => ({ key: b.id, label: b.name, value: b.id }));
    if (activeDropdown === 'course') return COURSES.map((c) => ({ key: c, label: c, value: c }));
    if (activeDropdown === 'gender') return GENDERS.map((g) => ({ key: g, label: g, value: g }));
    if (activeDropdown === 'category') return CATEGORIES.map((cat) => ({ key: cat, label: cat, value: cat }));
    return [];
  }, [activeDropdown]);

  if (submittedData) {
    const rows = [
      ['Application ID', submittedData.applicationId, T.primary],
      ['Study Center', submittedData.branch, T.ink],
      ['Course', submittedData.course, T.accent],
      ['Student Name', submittedData.name, T.ink],
      ["Father's Name", submittedData.fatherName, T.ink],
      ['Mobile', submittedData.mobile, T.ink],
      ['Email', submittedData.email, T.success],
      ['Status', 'PENDING APPROVAL', T.accent],
    ];

    return (
      <SafeAreaView style={s.page} edges={['left', 'right', 'bottom']}>
        <StatusBar barStyle="dark-content" backgroundColor={T.bg} />
        <ScrollView contentContainerStyle={[s.scrollPad, { paddingTop: statusHeight + 16, paddingBottom: bottomPad }]}>
          <View style={s.receiptCard}>
            <View style={s.receiptTopBanner}>
              <View style={s.successCircle}>
                <MaterialIcons name="verified" size={30} color={T.success} />
              </View>
              <Text style={s.receiptTitle}>Admission Submitted!</Text>
              <Text style={s.receiptSub}>DRISHTEE COMPUTER CENTER • 2026-27</Text>
            </View>

            <View style={s.receiptBody}>
              <Image source={{ uri: submittedData.photoUrl }} style={s.receiptPhoto} />

              {rows.map(([k, v, color]) => (
                <View key={k} style={s.receiptRow}>
                  <Text style={s.receiptKey}>{k}</Text>
                  <Text style={[s.receiptVal, { color }]}>{v || '-'}</Text>
                </View>
              ))}

              <ActionButton
                label="Submit Another Admission"
                icon="arrow-forward"
                onPress={resetForm}
                style={{ marginTop: 18 }}
              />
            </View>
          </View>
        </ScrollView>
        <Toast config={toastConfig} topOffset={topOffset} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={s.page} edges={['left', 'right', 'bottom']}>
      <StatusBar barStyle="dark-content" backgroundColor={T.bg} />

      <KeyboardAvoidingView style={s.flex1} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={[s.scrollPad, { paddingTop: statusHeight + 12, paddingBottom: bottomPad }]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={s.topGreetingRow}>
            <View style={s.flex1}>
              <Text style={s.greetingTitle}>Admission Portal</Text>
              <Text style={s.greetingSub}>Start your tech journey with Drishtee</Text>
            </View>
            <View style={s.logoCircle}>
              <Image source={require('../../assets/logo.png')} style={s.logoImg} resizeMode="contain" />
            </View>
          </View>

          <View style={s.heroCard}>
            <View style={s.heroLeft}>
              <View style={s.sessionPill}>
                <Text style={s.sessionPillText}>SESSION 2026-27</Text>
              </View>
              <Text style={s.heroTitle}>Upgrade Your Skills{'\n'}Enroll Online Today</Text>
              <Text style={s.heroSub}>DRISHTEE COMPUTER CENTER</Text>
            </View>
            <View style={s.heroArtCircle}>
              <MaterialIcons name="school" size={38} color={T.white} />
            </View>
          </View>

          <View style={s.card}>
            <SectionHeader icon="portrait" title="Student Photograph" rightLabel="MAX 50KB" />
            <TouchableOpacity style={s.photoRowCard} onPress={openPicker} activeOpacity={0.85}>
              <View style={s.photoThumbWrap}>
                {photoUri ? (
                  <Image source={{ uri: photoUri }} style={s.photoThumb} />
                ) : (
                  <MaterialIcons name="person" size={30} color={T.primary} />
                )}
                {imgLoading && (
                  <View style={s.photoLoaderOverlay}>
                    <ActivityIndicator size="small" color={T.white} />
                  </View>
                )}
              </View>

              <View style={s.flex1}>
                <Text style={s.photoCardTitle}>
                  {imgLoading
                    ? `Uploading Photo (${uploadProgress}%)...`
                    : photoUri
                      ? 'Photograph Uploaded'
                      : 'Upload Passport Photo'}
                </Text>
                <Text style={s.photoCardSub}>
                  {photoUri ? 'Tap to replace student photo' : 'Clear front-facing JPG/PNG under 50KB'}
                </Text>
              </View>

              <View style={s.playActionBtn}>
                <MaterialIcons name={photoUri ? 'edit' : 'file-upload'} size={18} color={T.primary} />
              </View>
            </TouchableOpacity>

            {Platform.OS === 'web' && (
              <input
                id="photo-upload"
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                style={{ display: 'none' }}
              />
            )}
          </View>

          <View style={s.card}>
            <SectionHeader icon="menu-book" title="Center & Course" rightLabel="Required" />
            <RowGroup>
              <SelectField
                label="Study Center"
                required
                value={formData.branch}
                placeholder="Select Branch"
                icon="keyboard-arrow-down"
                onPress={() => setActiveDropdown('branch')}
                style={s.half}
              />
              <SelectField
                label="Select Course"
                required
                value={formData.course}
                placeholder="Choose Course"
                icon="keyboard-arrow-down"
                onPress={() => setActiveDropdown('course')}
                style={s.half}
              />
            </RowGroup>

            <SelectField
              label="Admission Date"
              required
              value={formData.admissionDate}
              placeholder="YYYY-MM-DD"
              icon="calendar-today"
              onPress={() => openDateChooser('admissionDate')}
              style={s.noSpace}
            />
          </View>

          <View style={s.card}>
            <SectionHeader icon="person-outline" title="Personal Details" />
            <InputField
              label="Student Full Name"
              required
              placeholder="Enter student full name"
              value={formData.fullName}
              onChangeText={(v) => updateField('fullName', v)}
            />

            <RowGroup>
              <InputField
                label="Father's Name"
                required
                placeholder="Father's name"
                value={formData.fatherName}
                onChangeText={(v) => updateField('fatherName', v)}
                style={s.half}
              />
              <InputField
                label="Mother's Name"
                required
                placeholder="Mother's name"
                value={formData.motherName}
                onChangeText={(v) => updateField('motherName', v)}
                style={s.half}
              />
            </RowGroup>

            <RowGroup>
              <SelectField
                label="Date of Birth"
                required
                value={formData.dob}
                placeholder="YYYY-MM-DD"
                icon="event"
                onPress={() => openDateChooser('dob')}
                style={s.half}
              />
              <SelectField
                label="Gender"
                required
                value={formData.gender}
                placeholder="Select"
                icon="keyboard-arrow-down"
                onPress={() => setActiveDropdown('gender')}
                style={s.half}
              />
            </RowGroup>

            <RowGroup>
              <SelectField
                label="Category"
                required
                value={formData.category}
                placeholder="Select"
                icon="keyboard-arrow-down"
                onPress={() => setActiveDropdown('category')}
                style={s.half}
              />
              <InputField
                label="Qualification"
                required
                placeholder="e.g. 12th, BA"
                value={formData.qualification}
                onChangeText={(v) => updateField('qualification', v)}
                style={s.half}
              />
            </RowGroup>

            <InputField
              label="Aadhaar Number (Optional)"
              placeholder="12-digit Aadhaar number"
              keyboardType="numeric"
              maxLength={12}
              value={formData.aadhar}
              onChangeText={(v) => updateField('aadhar', v)}
              style={s.noSpace}
            />
          </View>

          <View style={s.card}>
            <SectionHeader icon="verified-user" title="Contact & Verification" />
            <InputField
              label="Mobile Number"
              required
              placeholder="10-digit mobile number"
              keyboardType="phone-pad"
              maxLength={10}
              value={formData.mobile}
              onChangeText={(v) => updateField('mobile', v)}
            />

            <Field label="Email Address & OTP Verification" required style={s.noSpace}>
              <View style={s.rowGap8}>
                <TextInput
                  style={[s.inputPill, s.flex1, emailError && s.inputErr]}
                  placeholder="student@email.com"
                  placeholderTextColor={T.placeholder}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={formData.email}
                  onChangeText={(v) => updateField('email', v)}
                />
                <TouchableOpacity
                  style={[s.otpPillBtn, { backgroundColor: emailVerified ? T.success : T.primary }]}
                  onPress={handleSendEmailOtp}
                  disabled={otpLoading || emailVerified}
                >
                  {otpLoading ? (
                    <ActivityIndicator size="small" color={T.white} />
                  ) : (
                    <Text style={s.otpBtnText}>
                      {emailVerified ? 'Verified ✓' : otpSent ? 'Resend' : 'Send OTP'}
                    </Text>
                  )}
                </TouchableOpacity>
              </View>

              {emailError ? (
                <View style={s.inlineErrRow}>
                  <MaterialIcons name="info" size={14} color={T.danger} />
                  <Text style={s.inlineErrText}>{emailError}</Text>
                </View>
              ) : null}

              {otpSent && !emailVerified && (
                <View style={s.verifyBox}>
                  <TextInput
                    style={[s.inputPill, s.flex1, s.otpInputBox]}
                    placeholder="Enter 6-digit OTP"
                    placeholderTextColor={T.placeholder}
                    keyboardType="number-pad"
                    maxLength={6}
                    value={otpInput}
                    onChangeText={setOtpInput}
                  />
                  <TouchableOpacity style={s.verifyPillBtn} onPress={handleVerifyOtp}>
                    <Text style={s.otpBtnText}>Verify</Text>
                  </TouchableOpacity>
                </View>
              )}
            </Field>
          </View>

          <View style={s.card}>
            <SectionHeader icon="location-on" title="Residential Address" />
            <RowGroup>
              <InputField
                label="Pincode"
                required
                placeholder="6-digit"
                keyboardType="numeric"
                maxLength={6}
                value={formData.pincode}
                onChangeText={(v) => updateField('pincode', v)}
                style={s.pinCol}
              />
              <InputField
                label="Post Office"
                required
                placeholder="Post office"
                value={formData.postOffice}
                onChangeText={(v) => updateField('postOffice', v)}
                style={s.flex1}
              />
            </RowGroup>

            <InputField
              label="Village / Town"
              required
              placeholder="Enter village, mohalla, or town"
              value={formData.village}
              onChangeText={(v) => updateField('village', v)}
            />

            <RowGroup>
              <InputField
                label="Police Station"
                required
                placeholder="Police station"
                value={formData.policeStation}
                onChangeText={(v) => updateField('policeStation', v)}
                style={s.half}
              />
              <InputField
                label="District"
                required
                placeholder="District"
                value={formData.district}
                onChangeText={(v) => updateField('district', v)}
                style={s.half}
              />
            </RowGroup>

            <InputField
              label="State"
              required
              placeholder="State"
              value={formData.state}
              onChangeText={(v) => updateField('state', v)}
            />

            <View style={s.autoAddrBar}>
              <View style={s.rowCenter}>
                <MaterialIcons name="auto-fix-high" size={16} color={T.primary} />
                <Text style={s.autoAddrText}>Auto-generate full address</Text>
              </View>
              <Switch
                trackColor={{ false: '#CBD5E1', true: '#93C5FD' }}
                thumbColor={autoAddress ? T.primary : T.white}
                onValueChange={toggleAutoAddress}
                value={autoAddress}
              />
            </View>

            <InputField
              label="Permanent Address"
              placeholder="Complete residential address..."
              multiline
              numberOfLines={3}
              value={formData.address}
              onChangeText={(v) => updateField('address', v)}
              style={s.noSpace}
            />
          </View>

          <TouchableOpacity
            style={s.agreeCard}
            activeOpacity={0.85}
            onPress={() => setFormData((prev) => ({ ...prev, agreed: !prev.agreed }))}
          >
            <View style={[s.checkBox, formData.agreed && s.checkBoxActive]}>
              {formData.agreed && <MaterialIcons name="check" size={14} color={T.white} />}
            </View>
            <Text style={s.agreeText}>
              I confirm that all details provided above are accurate and I agree to follow the rules of Drishtee Computer Center.
            </Text>
          </TouchableOpacity>

          <ActionButton
            label="Submit Admission"
            icon="arrow-forward"
            onPress={handleSubmit}
            loading={loading}
          />
        </ScrollView>
      </KeyboardAvoidingView>

      {showPicker && (
        <DateTimePicker
          value={tempDate}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={handleDateChange}
        />
      )}

      <Modal
        transparent
        visible={activeDropdown !== null}
        animationType="fade"
        onRequestClose={() => setActiveDropdown(null)}
      >
        <Pressable style={s.modalBackdrop} onPress={() => setActiveDropdown(null)}>
          <View style={s.sheetCard}>
            <View style={s.sheetHandle} />
            <Text style={s.sheetTitle}>
              Select {activeDropdown ? activeDropdown.toUpperCase() : ''}
            </Text>
            <ScrollView showsVerticalScrollIndicator={false}>
              {dropdownOptions.map((opt) => {
                const selected = formData[activeDropdown] === opt.value;
                return (
                  <TouchableOpacity
                    key={opt.key}
                    style={[s.sheetItem, selected && s.sheetItemActive]}
                    onPress={() => {
                      updateField(activeDropdown, opt.value);
                      setActiveDropdown(null);
                    }}
                  >
                    <Text style={[s.sheetItemText, selected && s.sheetItemTextActive]}>
                      {opt.label}
                    </Text>
                    <MaterialIcons
                      name={selected ? 'check-circle' : 'chevron-right'}
                      size={20}
                      color={selected ? T.primary : T.subInk}
                    />
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>

      <Toast config={toastConfig} topOffset={topOffset} />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: T.bg },
  scrollPad: { paddingHorizontal: 16 },
  flex1: { flex: 1 },
  half: { flex: 1 },
  pinCol: { width: '38%' },
  noSpace: { marginBottom: 0 },
  row: { flexDirection: 'row', gap: 10 },
  rowCenter: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rowGap8: { flexDirection: 'row', alignItems: 'center', gap: 8 },

  topGreetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  greetingTitle: { fontSize: 22, fontWeight: '800', color: T.ink, letterSpacing: -0.3 },
  greetingSub: { fontSize: 12.5, color: T.subInk, marginTop: 2, fontWeight: '500' },
  logoCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: T.white,
    borderWidth: 1,
    borderColor: T.border,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  logoImg: { width: 32, height: 32 },

  heroCard: {
    backgroundColor: T.primary,
    borderRadius: 20,
    padding: 18,
    marginBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  heroLeft: { flex: 1 },
  sessionPill: {
    alignSelf: 'flex-start',
    backgroundColor: T.accent,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    marginBottom: 8,
  },
  sessionPillText: { fontSize: 10, fontWeight: '800', color: T.white, letterSpacing: 0.5 },
  heroTitle: { fontSize: 18, fontWeight: '800', color: T.white, lineHeight: 24 },
  heroSub: { fontSize: 11, fontWeight: '700', color: '#BFDBFE', marginTop: 6, letterSpacing: 0.4 },
  heroArtCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  card: {
    backgroundColor: T.white,
    borderRadius: 18,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: T.border,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionIconBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: T.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: T.ink },
  pillBadge: {
    backgroundColor: T.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  pillBadgeText: { fontSize: 10, fontWeight: '700', color: T.primary },

  photoRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: T.inputBg,
    borderRadius: 14,
    padding: 10,
    borderWidth: 1,
    borderColor: T.border,
  },
  photoThumbWrap: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: T.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  photoThumb: { width: '100%', height: '100%' },
  photoLoaderOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15,23,42,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoCardTitle: { fontSize: 13.5, fontWeight: '700', color: T.ink },
  photoCardSub: { fontSize: 11.5, color: T.subInk, marginTop: 2 },
  playActionBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: T.white,
    borderWidth: 1,
    borderColor: T.border,
    alignItems: 'center',
    justifyContent: 'center',
  },

  fieldWrap: { marginBottom: 11 },
  label: { fontSize: 12, fontWeight: '600', color: T.ink, marginBottom: 5 },
  req: { color: T.danger, fontWeight: '700' },
  inputPill: {
    minHeight: 44,
    backgroundColor: T.inputBg,
    borderRadius: 12,
    paddingHorizontal: 12,
    fontSize: 13.5,
    color: T.ink,
    borderWidth: 1,
    borderColor: T.border,
  },
  textarea: { minHeight: 76, textAlignVertical: 'top', paddingTop: 10 },
  selectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectText: { fontSize: 13.5, color: T.ink, fontWeight: '500', flex: 1, marginRight: 6 },
  placeholderText: { color: T.placeholder, fontWeight: '400' },

  otpPillBtn: {
    height: 44,
    paddingHorizontal: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  otpBtnText: { color: T.white, fontSize: 12.5, fontWeight: '700' },
  inputErr: { borderColor: T.danger },
  inlineErrRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 5 },
  inlineErrText: { color: T.danger, fontSize: 11.5, fontWeight: '500' },
  verifyBox: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
  otpInputBox: { letterSpacing: 3, fontWeight: '700' },
  verifyPillBtn: {
    height: 44,
    paddingHorizontal: 18,
    borderRadius: 12,
    backgroundColor: T.success,
    alignItems: 'center',
    justifyContent: 'center',
  },

  autoAddrBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: T.primarySoft,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 11,
    borderWidth: 1,
    borderColor: '#DBEAFE',
  },
  autoAddrText: { fontSize: 12.5, fontWeight: '600', color: T.primaryDark },

  agreeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: T.white,
    borderRadius: 14,
    padding: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: T.border,
  },
  checkBox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: T.subInk,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBoxActive: { backgroundColor: T.primary, borderColor: T.primary },
  agreeText: { flex: 1, fontSize: 12, color: T.subInk, lineHeight: 17 },

  amberBtn: {
    height: 48,
    borderRadius: 14,
    backgroundColor: T.accent,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  amberBtnText: { color: T.white, fontSize: 14.5, fontWeight: '800' },

  receiptCard: {
    backgroundColor: T.white,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: T.border,
  },
  receiptTopBanner: {
    backgroundColor: T.primary,
    padding: 20,
    alignItems: 'center',
  },
  successCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: T.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  receiptTitle: { fontSize: 19, fontWeight: '800', color: T.white },
  receiptSub: { fontSize: 11, fontWeight: '700', color: '#BFDBFE', marginTop: 4 },
  receiptBody: { padding: 16 },
  receiptPhoto: {
    width: 84,
    height: 84,
    borderRadius: 42,
    alignSelf: 'center',
    marginBottom: 14,
    borderWidth: 2,
    borderColor: T.border,
  },
  receiptRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: T.border,
  },
  receiptKey: { fontSize: 12.5, color: T.subInk, fontWeight: '500' },
  receiptVal: { fontSize: 13, fontWeight: '700' },

  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.45)',
    justifyContent: 'flex-end',
  },
  sheetCard: {
    backgroundColor: T.white,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 24,
    maxHeight: '65%',
  },
  sheetHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: T.border,
    alignSelf: 'center',
    marginBottom: 12,
  },
  sheetTitle: { fontSize: 14, fontWeight: '800', color: T.ink, marginBottom: 10 },
  sheetItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 13,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderBottomWidth: 1,
    borderBottomColor: T.border,
  },
  sheetItemActive: { backgroundColor: T.primarySoft },
  sheetItemText: { fontSize: 14, color: T.ink, fontWeight: '500' },
  sheetItemTextActive: { color: T.primary, fontWeight: '700' },

  toastBox: {
    width: '92%',
    backgroundColor: T.white,
    borderRadius: 14,
    borderWidth: 1,
    borderLeftWidth: 4,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  toastSuccess: { borderLeftColor: T.success },
  toastError: { borderLeftColor: T.danger },
  toastIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toastTitle: { fontSize: 13, fontWeight: '700', color: T.ink },
  toastSub: { fontSize: 11.5, color: T.subInk, marginTop: 1 },
});