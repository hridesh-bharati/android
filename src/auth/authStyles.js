// src/auth/authStyles.js
import { StyleSheet } from 'react-native';

export const AUTH_THEMES = {
  login: {
    gradTop: '#3b49df',
    gradMid: '#2589d8',
    gradBottom: '#38bdf8',
    accentPink: '#ff1e56',
  },
  signup: {
    gradTop: '#2d3bd6',
    gradMid: '#1d76c8',
    gradBottom: '#22d3ee',
    accentPink: '#ff1e56',
  },
  forgot: {
    gradTop: '#4c3fe2',
    gradMid: '#2563eb',
    gradBottom: '#38bdf8',
    accentPink: '#ff1e56',
  },
};

export const AUTH_COLORS = {
  gradTop: '#3b49df',
  gradMid: '#2589d8',
  gradBottom: '#38bdf8',
  accentPink: '#ff1e56',
  white: '#ffffff',
  whiteSoft: 'rgba(255, 255, 255, 0.86)',
  whiteMuted: 'rgba(255, 255, 255, 0.65)',
  underline: 'rgba(255, 255, 255, 0.45)',
  underlineActive: '#ffffff',
  waveLight: 'rgba(255, 255, 255, 0.09)',
  waveDark: 'rgba(15, 23, 42, 0.08)',
};

export const authStyles = StyleSheet.create({
  wrapper: { flex: 1 },
  flex: { flex: 1 },
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 28,
    paddingTop: 54,
    paddingBottom: 36,
  },

  curveTopRight: {
    position: 'absolute',
    top: -90,
    right: -110,
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: AUTH_COLORS.waveLight,
  },
  curveMidLeft: {
    position: 'absolute',
    top: 170,
    left: -140,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: AUTH_COLORS.waveDark,
  },
  curveBottomRight: {
    position: 'absolute',
    bottom: -110,
    right: -90,
    width: 290,
    height: 290,
    borderRadius: 145,
    backgroundColor: AUTH_COLORS.waveLight,
  },

  headerContainer: {
    alignItems: 'center',
    marginBottom: 42,
    zIndex: 1,
  },
  systemTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: AUTH_COLORS.white,
    letterSpacing: 1.8,
    textAlign: 'center',
  },
  brandSubtitle: {
    fontSize: 13,
    fontWeight: '600',
    color: AUTH_COLORS.whiteSoft,
    marginTop: 6,
    letterSpacing: 0.8,
    textAlign: 'center',
  },

  form: {
    gap: 20,
    zIndex: 1,
  },
  inputGroup: {
    gap: 4,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: AUTH_COLORS.whiteSoft,
    letterSpacing: 0.2,
  },
  fieldLabelActive: {
    color: AUTH_COLORS.white,
    fontWeight: '700',
  },
  underlineInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: AUTH_COLORS.underline,
    paddingBottom: 6,
  },
  underlineActive: {
    borderBottomWidth: 1.5,
    borderBottomColor: AUTH_COLORS.underlineActive,
  },
  textInput: {
    flex: 1,
    fontSize: 15,
    color: AUTH_COLORS.white,
    paddingVertical: 6,
    paddingRight: 8,
    fontWeight: '500',
  },

  forgotPassContainer: {
    alignSelf: 'flex-end',
    marginTop: -6,
  },
  forgotPassText: {
    fontSize: 12.5,
    color: AUTH_COLORS.whiteSoft,
    fontWeight: '600',
  },

  submitButton: {
    height: 48,
    borderRadius: 24,
    backgroundColor: AUTH_COLORS.accentPink,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 10,
    elevation: 5,
  },
  submitButtonText: {
    color: AUTH_COLORS.white,
    fontSize: 13.5,
    fontWeight: '800',
    letterSpacing: 1.4,
  },

  socialRow: {
    flexDirection: 'row',
    gap: 14,
    marginTop: 2,
  },
  socialPill: {
    flex: 1,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: AUTH_COLORS.underlineActive,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
  socialPillText: {
    color: AUTH_COLORS.white,
    fontSize: 12.5,
    fontWeight: '600',
  },

  switchRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
  },
  switchText: {
    fontSize: 12.5,
    color: AUTH_COLORS.whiteSoft,
  },
  switchLink: {
    fontSize: 12.5,
    color: AUTH_COLORS.white,
    fontWeight: '800',
    textDecorationLine: 'underline',
  },
});