// src/components/notes/NotesDownload.js
import React, { useEffect, useState, useMemo, useCallback } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  Platform,
  RefreshControl,
  Image,
  Alert,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { db } from "../../services/firebase";
import { collection, query, orderBy, onSnapshot } from "firebase/firestore";

let WebView = null;
if (Platform.OS !== "web") {
  WebView = require("react-native-webview").WebView;
}

const PDFJS_BASE = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105";
const CARD_GRADS = [
  ["#0f5132", "#198754"],
  ["#065f46", "#0d9488"],
  ["#14532d", "#15803d"],
  ["#115e59", "#0284c7"],
];

const T = {
  screenGrad: ["#07291c", "#0e4d34", "#166534"],
  glassCard: "rgba(255, 255, 255, 0.11)",
  glassStrong: "rgba(255, 255, 255, 0.18)",
  white: "#ffffff",
  mint: "#6ee7b7",
  mintBright: "#a7f3d0",
  inkDark: "#06281e",
  redBadge: "#ef4444",
};

const formatDate = (ts) => {
  if (!ts) return "Recent";
  try {
    const d = typeof ts.toDate === "function" ? ts.toDate() : new Date(ts);
    return Number.isNaN(d.getTime())
      ? "Recent"
      : d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  } catch (_) {
    return "Recent";
  }
};

const safeFileName = (title) => {
  const slug = String(title || "drishtee-free-note")
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();
  return `${slug || "drishtee-free-note"}.pdf`;
};

const buildPdfHtml = (pdfUrl, isReader) => {
  const maxScale = isReader ? "4.0" : "1.0";
  const bodyPad = isReader ? "8px" : "0";
  const bodyBg = isReader ? "#e2e8f0" : "#ffffff";
  const bodyOverflow = isReader ? "min-height: 100%;" : "height: 100%; overflow: hidden;";
  const canvasRadius = isReader ? "border-radius: 6px;" : "";
  const flag = isReader ? "true" : "false";

  return [
    "<!DOCTYPE html><html><head>",
    `<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=${maxScale}" />`,
    `<script src="${PDFJS_BASE}/pdf.min.js"></script>`,
    "<style>*{box-sizing:border-box;}html,body{margin:0;padding:" +
      bodyPad +
      ";background:" +
      bodyBg +
      ";width:100%;" +
      bodyOverflow +
      "}.pages{display:flex;flex-direction:column;align-items:center;gap:10px;width:100%;}canvas{display:block;width:100%!important;height:auto!important;background:#ffffff;" +
      canvasRadius +
      "}</style></head><body>",
    '<div id="pages" class="pages"></div>',
    "<script>",
    `pdfjsLib.GlobalWorkerOptions.workerSrc="${PDFJS_BASE}/pdf.worker.min.js";`,
    `var url=${JSON.stringify(pdfUrl)};`,
    `var isReader=${flag};`,
    "function notify(data){if(window.ReactNativeWebView&&window.ReactNativeWebView.postMessage){window.ReactNativeWebView.postMessage(JSON.stringify(data));}}",
    "function drawPage(pdf,num){return pdf.getPage(num).then(function(page){var root=document.getElementById('pages');var cssW=Math.max(180,(root.clientWidth||window.innerWidth||240)-(isReader?2:0));var dpr=isReader?Math.min(window.devicePixelRatio||2,3):Math.min(window.devicePixelRatio||1.5,2);var base=page.getViewport({scale:1});var vp=page.getViewport({scale:(cssW/base.width)*dpr});var canvas=document.createElement('canvas');canvas.width=Math.round(vp.width);canvas.height=Math.round(vp.height);root.appendChild(canvas);var ctx=canvas.getContext('2d',{alpha:false});ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';return page.render({canvasContext:ctx,viewport:vp}).promise;});}",
    "function runPages(pdf,count,idx,cb){if(idx>count){cb();return;}drawPage(pdf,idx).then(function(){runPages(pdf,count,idx+1,cb);});}",
    "function start(){pdfjsLib.getDocument({url:url,withCredentials:false}).promise.then(function(pdf){var count=pdf.numPages||1;if(isReader){runPages(pdf,count,1,function(){notify({type:'ready',pages:count});});}else{drawPage(pdf,1).then(function(){notify({type:'ready',pages:count});});}}).catch(function(){notify({type:'error'});});}",
    "function wait(){if(typeof pdfjsLib!=='undefined'){start();}else{setTimeout(wait,90);}}wait();",
    "</script></body></html>",
  ].join("");
};

async function loadPdfJs() {
  if (window.pdfjsLib) return window.pdfjsLib;
  await new Promise((res, rej) => {
    const el = document.createElement("script");
    el.src = `${PDFJS_BASE}/pdf.min.js`;
    el.onload = res;
    el.onerror = rej;
    document.head.appendChild(el);
  });
  window.pdfjsLib.GlobalWorkerOptions.workerSrc = `${PDFJS_BASE}/pdf.worker.min.js`;
  return window.pdfjsLib;
}

const PdfFallback = () => (
  <View style={[s.center, s.flex1, { backgroundColor: "#ecfdf5" }]}>
    <MaterialIcons name="picture-as-pdf" size={26} color="#059669" />
    <Text style={s.pdfFallbackTxt}>FREE PDF</Text>
  </View>
);

const WebThumb = ({ pdfUrl }) => {
  const [src, setSrc] = useState(null);
  const [busy, setBusy] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const lib = await loadPdfJs();
        const pdf = await lib.getDocument(pdfUrl).promise;
        const page = await pdf.getPage(1);
        const vp = page.getViewport({ scale: 1.5 });
        const canvas = document.createElement("canvas");
        canvas.width = vp.width;
        canvas.height = vp.height;
        await page.render({ canvasContext: canvas.getContext("2d"), viewport: vp }).promise;
        if (alive) setSrc(canvas.toDataURL());
      } catch (_) {}
      finally {
        if (alive) setBusy(false);
      }
    })();
    return () => { alive = false; };
  }, [pdfUrl]);

  if (busy) {
    return (
      <View style={[s.center, s.flex1]}>
        <ActivityIndicator size="small" color={T.mint} />
      </View>
    );
  }
  if (src) {
    return <Image source={{ uri: src }} style={s.fullImg} resizeMode="cover" />;
  }
  return <PdfFallback />;
};

const MobileThumb = ({ pdfUrl }) => {
  const [ready, setReady] = useState(false);
  const [err, setErr] = useState(false);
  const html = useMemo(() => buildPdfHtml(pdfUrl, false), [pdfUrl]);

  if (!pdfUrl || err || !WebView) return <PdfFallback />;

  return (
    <View style={s.flex1}>
      <WebView
        source={{ html, baseUrl: "https://localhost/" }}
        style={s.flex1}
        androidLayerType="hardware"
        javaScriptEnabled
        domStorageEnabled
        originWhitelist={["*"]}
        mixedContentMode="always"
        scrollEnabled={false}
        bounces={false}
        setSupportMultipleWindows={false}
        onMessage={(e) => {
          try {
            const msg = JSON.parse(e.nativeEvent.data);
            if (msg.type === "ready") setReady(true);
            if (msg.type === "error") setErr(true);
          } catch (_) {}
        }}
        onError={() => setErr(true)}
      />
      {!ready ? (
        <View style={s.loaderOverlay}>
          <ActivityIndicator size="small" color={T.mint} />
        </View>
      ) : null}
    </View>
  );
};

const PdfThumbnail = Platform.OS === "web" ? WebThumb : MobileThumb;

const ReaderModal = ({ reader, loaded, onReady, onDownload, onClose }) => {
  const html = useMemo(() => (reader.url ? buildPdfHtml(reader.url, true) : ""), [reader.url]);
  if (!reader.open || !WebView) return null;

  const pageLabel = reader.pages > 0 ? `${reader.pages} Pages` : "Loading...";

  return (
    <Modal
      visible
      animationType="slide"
      onRequestClose={onClose}
      presentationStyle="fullScreen"
      statusBarTranslucent
    >
      <LinearGradient colors={["#06281e", "#0d3b2b"]} style={s.flex1}>
        <View style={s.readerHeader}>
          <View style={[s.rowGap, s.flex1]}>
            <MaterialIcons name="menu-book" size={18} color={T.mint} />
            <View style={s.flex1}>
              <Text style={s.readerTitle} numberOfLines={1}>{reader.title}</Text>
              <Text style={s.readerSub}>{`FREE NOTES • ${pageLabel}`}</Text>
            </View>
          </View>
          <TouchableOpacity style={s.readerDlBtn} onPress={onDownload} activeOpacity={0.8}>
            <MaterialIcons name="file-download" size={18} color={T.inkDark} />
          </TouchableOpacity>
          <TouchableOpacity style={s.readerCloseBtn} onPress={onClose} activeOpacity={0.8}>
            <MaterialIcons name="close" size={18} color={T.white} />
          </TouchableOpacity>
        </View>

        <View style={s.flex1}>
          <WebView
            source={{ html, baseUrl: "https://localhost/" }}
            style={s.flex1}
            androidLayerType="hardware"
            javaScriptEnabled
            domStorageEnabled
            originWhitelist={["*"]}
            mixedContentMode="always"
            setSupportMultipleWindows={false}
            onMessage={(e) => {
              try {
                const msg = JSON.parse(e.nativeEvent.data);
                if (msg.type === "ready") onReady(Number(msg.pages) || 0);
              } catch (_) {}
            }}
          />
          {!loaded ? (
            <View style={s.loaderOverlay}>
              <ActivityIndicator size="large" color={T.mint} />
              <Text style={s.readerLoadTxt}>Opening FREE NOTES...</Text>
            </View>
          ) : null}
        </View>
      </LinearGradient>
    </Modal>
  );
};

export default function NotesDownload() {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [downloadingId, setDownloadingId] = useState(null);
  const [reader, setReader] = useState({ open: false, url: "", title: "", pages: 0 });
  const [readerLoaded, setReaderLoaded] = useState(false);

  useEffect(() => {
    const q = query(collection(db, "notes"), orderBy("createdAt", "desc"));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setNotes(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setLoading(false);
        setRefreshing(false);
      },
      () => {
        setLoading(false);
        setRefreshing(false);
      }
    );
    return () => unsub();
  }, []);

  const openReader = useCallback((note) => {
    if (!note || !note.pdfUrl) return;
    setReaderLoaded(false);
    setReader({ open: true, url: note.pdfUrl, title: note.title || "Free Study Note", pages: 0 });
  }, []);

  const downloadPdf = useCallback(async (note, e) => {
    if (e && typeof e.stopPropagation === "function") e.stopPropagation();
    if (!note || !note.pdfUrl || downloadingId) return;

    const fileName = safeFileName(note.title);
    setDownloadingId(note.id || "active");

    try {
      if (Platform.OS === "web") {
        const res = await fetch(note.pdfUrl);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const blob = await res.blob();
        const blobUrl = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = blobUrl;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
        return;
      }

      const destFile = new File(Paths.cache, fileName);
      if (destFile.exists) destFile.delete();

      const output = await File.downloadFileAsync(String(note.pdfUrl).trim(), destFile);
      if (!output || !output.uri || !output.exists) {
        throw new Error("Could not save downloaded PDF");
      }

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(output.uri, {
          mimeType: "application/pdf",
          dialogTitle: `Save ${fileName}`,
        });
      } else {
        Alert.alert("Downloaded", `${fileName} saved.`);
      }
    } catch (err) {
      Alert.alert("Download Failed", (err && err.message) || "Could not download the PDF file right now.");
    } finally {
      setDownloadingId(null);
    }
  }, [downloadingId]);

  if (loading) {
    return (
      <LinearGradient colors={T.screenGrad} style={[s.center, s.flex1]}>
        <ActivityIndicator size="large" color={T.mint} />
        <Text style={s.loadingTxt}>Loading FREE NOTES...</Text>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient colors={T.screenGrad} style={s.flex1}>
      <ScrollView
        style={s.flex1}
        contentContainerStyle={s.scrollPad}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => setRefreshing(false)}
            tintColor={T.mint}
            colors={["#10b981", "#0d9488"]}
          />
        }
      >
        <LinearGradient colors={["rgba(255,255,255,0.16)", "rgba(255,255,255,0.06)"]} style={s.heroCard}>
          <View style={s.between}>
            <View>
              <View style={s.heroTag}>
                <MaterialIcons name="auto-awesome" size={12} color={T.inkDark} />
                <Text style={s.heroTagTxt}>FREE NOTES</Text>
              </View>
              <Text style={s.heading}>Drishtee Study Notes</Text>
              <Text style={s.subHeading}>Tap any PDF to read or download for free</Text>
            </View>
            <View style={s.statBubble}>
              <Text style={s.statNum}>{String(notes.length)}</Text>
              <Text style={s.statLbl}>PDFs</Text>
            </View>
          </View>
        </LinearGradient>

        {notes.length === 0 ? (
          <View style={[s.center, s.emptyCard]}>
            <MaterialIcons name="menu-book" size={38} color={T.mint} />
            <Text style={s.emptyTxt}>No FREE NOTES available yet</Text>
          </View>
        ) : (
          notes.map((note, idx) => {
            const isBusy = downloadingId === (note.id || "active");
            return (
              <LinearGradient key={note.id} colors={CARD_GRADS[idx % CARD_GRADS.length]} style={s.fkCard}>
                <View style={s.redFreeBadge}>
                  <Text style={s.redFreeBadgeTxt}>FREE NOTES</Text>
                </View>

                <TouchableOpacity style={s.fkRow} onPress={() => openReader(note)} activeOpacity={0.86}>
                  <View style={s.leftThumb}>
                    {note.pdfUrl ? <PdfThumbnail pdfUrl={note.pdfUrl} /> : <PdfFallback />}
                  </View>

                  <View style={s.rightInfo}>
                    <Text style={s.fkTitle} numberOfLines={2}>
                      {note.title || "Untitled Free Note"}
                    </Text>

                    <View style={s.rowGap}>
                      <MaterialIcons name="event" size={13} color={T.mintBright} />
                      <Text style={s.fkDate}>{formatDate(note.createdAt)}</Text>
                    </View>

                    <View style={s.readPill}>
                      <MaterialIcons name="menu-book" size={14} color={T.white} />
                      <Text style={s.readPillTxt}>Read Inside App</Text>
                    </View>
                  </View>
                </TouchableOpacity>

                <View style={s.fkFooter}>
                  <TouchableOpacity
                    style={s.dlBtn}
                    onPress={(e) => downloadPdf(note, e)}
                    disabled={Boolean(downloadingId)}
                    activeOpacity={0.85}
                  >
                    {isBusy ? (
                      <ActivityIndicator size="small" color={T.inkDark} />
                    ) : (
                      <MaterialIcons name="file-download" size={17} color={T.inkDark} />
                    )}
                    <Text style={s.dlBtnTxt}>{isBusy ? "Downloading..." : "Download FREE NOTES"}</Text>
                  </TouchableOpacity>
                </View>
              </LinearGradient>
            );
          })
        )}
      </ScrollView>

      <ReaderModal
        reader={reader}
        loaded={readerLoaded}
        onReady={(pages) => {
          setReaderLoaded(true);
          if (pages) setReader((p) => ({ ...p, pages }));
        }}
        onDownload={(e) => downloadPdf({ pdfUrl: reader.url, title: reader.title }, e)}
        onClose={() => setReader((p) => ({ ...p, open: false }))}
      />
    </LinearGradient>
  );
}

const s = StyleSheet.create({
  flex1: { flex: 1 },
  center: { justifyContent: "center", alignItems: "center" },
  between: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  rowGap: { flexDirection: "row", alignItems: "center", gap: 5 },
  scrollPad: { paddingTop: 60, paddingHorizontal: 14, paddingBottom: 100 },

  loadingTxt: { marginTop: 10, fontSize: 12, fontWeight: "700", color: T.mintBright },
  pdfFallbackTxt: { marginTop: 3, fontSize: 9.5, fontWeight: "900", color: "#059669" },
  fullImg: { width: "100%", height: "100%" },
  loaderOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(6, 40, 30, 0.72)",
    gap: 8,
  },

  heroCard: { borderRadius: 24, padding: 16, marginBottom: 14 },
  heroTag: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: T.mint,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  heroTagTxt: { fontSize: 9.5, fontWeight: "900", color: T.inkDark, letterSpacing: 0.5 },
  heading: { fontSize: 19, fontWeight: "900", color: T.white, marginTop: 6 },
  subHeading: { fontSize: 11.5, color: T.mintBright, fontWeight: "600", marginTop: 3 },
  statBubble: {
    backgroundColor: T.glassStrong,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    alignItems: "center",
  },
  statNum: { fontSize: 16, fontWeight: "900", color: T.white, lineHeight: 18 },
  statLbl: { fontSize: 9.5, fontWeight: "800", color: T.mintBright },

  emptyCard: { backgroundColor: T.glassCard, borderRadius: 22, padding: 28 },
  emptyTxt: { marginTop: 8, fontSize: 13.5, fontWeight: "800", color: T.white },

  fkCard: { borderRadius: 22, marginBottom: 14, overflow: "hidden", position: "relative" },
  redFreeBadge: {
    position: "absolute",
    top: 10,
    right: 10,
    zIndex: 4,
    backgroundColor: T.redBadge,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  redFreeBadgeTxt: { color: T.white, fontSize: 9.5, fontWeight: "900", letterSpacing: 0.5 },
  fkRow: { flexDirection: "row", padding: 12, paddingTop: 14, gap: 12, alignItems: "center" },
  leftThumb: {
    width: 96,
    height: 124,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: "#ffffff",
  },
  rightInfo: { flex: 1, justifyContent: "space-between", gap: 6, paddingRight: 64 },
  fkTitle: { fontSize: 15, fontWeight: "800", color: T.white, lineHeight: 20 },
  fkDate: { fontSize: 11.5, fontWeight: "600", color: T.mintBright },
  readPill: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: T.glassStrong,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 11,
    marginTop: 2,
  },
  readPillTxt: { fontSize: 11.5, fontWeight: "800", color: T.white },

  fkFooter: { paddingHorizontal: 12, paddingVertical: 10, backgroundColor: "rgba(0, 0, 0, 0.18)" },
  dlBtn: {
    height: 38,
    borderRadius: 12,
    backgroundColor: T.mint,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  dlBtnTxt: { color: T.inkDark, fontSize: 12.5, fontWeight: "900" },

  readerHeader: {
    paddingTop: 55,
    paddingBottom: 12,
    paddingHorizontal: 14,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  readerTitle: { fontSize: 14, fontWeight: "800", color: T.white },
  readerSub: { fontSize: 11, color: T.mintBright, fontWeight: "600" },
  readerDlBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: T.mint,
    justifyContent: "center",
    alignItems: "center",
  },
  readerCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: T.redBadge,
    justifyContent: "center",
    alignItems: "center",
  },
  readerLoadTxt: { fontSize: 12.5, fontWeight: "700", color: T.white },
});