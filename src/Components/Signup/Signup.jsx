import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  GraduationCap,
  MessageCircle,
  Send,
  Flag,
  LogOut,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  X,
  Users,
  Search,
  CheckCircle2,
  ArrowLeft,
  Info,
  AlertTriangle
} from 'lucide-react';
import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  signInAnonymously,
  signInWithCustomToken,
  onAuthStateChanged
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  collection,
  getDocs,
  serverTimestamp
} from 'firebase/firestore';

// -----------------------------------------------------------------------------
// Firebase Initialization (Strict Global Pattern)
// -----------------------------------------------------------------------------
// // -----------------------------------------------------------------------------
// Firebase Initialization (Vite Environment Variables)
// -----------------------------------------------------------------------------
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID
};

if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
  throw new Error('Missing VITE_FIREBASE_* environment variables.');
}

const firebaseApp = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
export const auth = getAuth(firebaseApp);
export const db = getFirestore(firebaseApp);
export const appId = typeof __app_id !== 'undefined' ? __app_id : 'ngc-stranger-chat';

if (hasFirebaseConfig) {
  try {
    const firebaseConfig = JSON.parse(__firebase_config);
    firebaseApp = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
    auth = getAuth(firebaseApp);
    db = getFirestore(firebaseApp);
  } catch (err) {
    console.error('Failed to initialize Firebase:', err);
  }
}

// -----------------------------------------------------------------------------
// Constants & Static Content
// -----------------------------------------------------------------------------
const DEPARTMENT_BADGES = [
  'Science',
  'Arts',
  'Commerce',
  'Honors',
  'Masters',
  'HSC',
  'Just Chatting'
];

const ICEBREAKERS = [
  'Which department are you in?',
  'Favorite spot on campus?',
  "How's exam prep going?",
  'Are you HSC or Honors?'
];

const REPORT_REASONS = [
  { id: 'harassment', label: 'Harassment', desc: 'Rude, abusive, or disrespectful behavior' },
  { id: 'spam', label: 'Spam', desc: 'Repeated links, ads, or irrelevant messages' },
  { id: 'inappropriate', label: 'Inappropriate Content', desc: 'Unsafe or offensive messages' },
  { id: 'other', label: 'Other', desc: 'Something else that violates campus guidelines' }
];

const DEMO_REPLIES = [
  "Assalamu Alaikum! Nice to meet you here on NGC Stranger Chat.",
  "I'm studying Honors in the Science faculty. How about you?",
  "Honestly, exam prep is a bit stressful, so taking a short break here!",
  "My favorite spot on campus is definitely the shade near the big field and the library steps.",
  "Have you tried the tea near the main gate after afternoon classes? Always hits the spot.",
  "It's pretty cool that we have an anonymous way to meet fellow students from different batches!"
];

const formatTime = (timestamp) => {
  const date = timestamp?.toDate ? timestamp.toDate() : new Date(timestamp || Date.now());
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

// -----------------------------------------------------------------------------
// Main Component
// -----------------------------------------------------------------------------
export default function App() {
  // Auth & Environment State
  const [user, setUser] = useState(null);
  const [firebaseReady, setFirebaseReady] = useState(false);

  // Screen & Selection State: 'lobby' | 'waiting' | 'chat'
  const [screen, setScreen] = useState('lobby');
  const [selectedBadge, setSelectedBadge] = useState('Just Chatting');

  // Chat / Room State
  const [roomId, setRoomId] = useState(null);
  const [queueDocId, setQueueDocId] = useState(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [partnerBadge, setPartnerBadge] = useState(null);
  const [partnerTyping, setPartnerTyping] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [disconnectReason, setDisconnectReason] = useState('');

  // Report Modal & Toast State
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState('Harassment');
  const [reportNotes, setReportNotes] = useState('');
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  // Refs for cleanup and scrolling
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const demoReplyIndexRef = useRef(0);
  const demoBotTimersRef = useRef([]);
  const unsubQueueRef = useRef(null);
  const unsubRoomRef = useRef(null);
  const unsubMessagesRef = useRef(null);
  const inputRef = useRef(null);

  // ---------------------------------------------------------------------------
  // Toast Helper
  // ---------------------------------------------------------------------------
  const triggerToast = useCallback((msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? '' : prev));
    }, 3200);
  }, []);

  // ---------------------------------------------------------------------------
  // Auto-Scroll to Latest Message
  // ---------------------------------------------------------------------------
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, partnerTyping, disconnectReason]);

  // ---------------------------------------------------------------------------
  // RULE 3: One-Time Firebase Auth Initialization
  // ---------------------------------------------------------------------------
  useEffect(() => {
    if (!auth) {
      setFirebaseReady(false);
      return;
    }

    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (err) {
        console.error('Auth error:', err);
      }
    };

    initAuth();
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setFirebaseReady(Boolean(currentUser && db));
    });

    return () => unsubscribe();
  }, []);

  // ---------------------------------------------------------------------------
  // Cleanup Helper for Listeners & Demo Timers
  // ---------------------------------------------------------------------------
  const clearAllListenersAndTimers = useCallback(() => {
    if (unsubQueueRef.current) {
      unsubQueueRef.current();
      unsubQueueRef.current = null;
    }
    if (unsubRoomRef.current) {
      unsubRoomRef.current();
      unsubRoomRef.current = null;
    }
    if (unsubMessagesRef.current) {
      unsubMessagesRef.current();
      unsubMessagesRef.current = null;
    }
    demoBotTimersRef.current.forEach((t) => clearTimeout(t));
    demoBotTimersRef.current = [];
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearAllListenersAndTimers();
  }, [clearAllListenersAndTimers]);

  const leaveQueueIfWaiting = useCallback(async (targetQueueId) => {
    const qId = targetQueueId || queueDocId;
    if (!firebaseReady || !db || !qId) return;
    try {
      await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'ngc_queue', qId));
    } catch (_) {
      // Safe to ignore if already removed
    }
    setQueueDocId(null);
  }, [firebaseReady, queueDocId]);

  // ---------------------------------------------------------------------------
  // Subscribe to Active Firestore Room (RULE 1 & RULE 2 compliant)
  // ---------------------------------------------------------------------------
  useEffect(() => {
    if (!user || !db || !roomId || isDemoMode) return;

    // Room metadata listener (typing + disconnect detection)
    const roomDocRef = doc(db, 'artifacts', appId, 'public', 'data', 'ngc_rooms', roomId);
    unsubRoomRef.current = onSnapshot(
      roomDocRef,
      (snapshot) => {
        if (!snapshot.exists()) return;
        const room = snapshot.data();
        const isUser1 = room.user1 === user.uid;
        const otherId = isUser1 ? room.user2 : room.user1;
        const otherBadge = isUser1 ? room.user2Tag : room.user1Tag;

        if (otherBadge) {
          setPartnerBadge(otherBadge);
        }

        const isOtherTyping = Boolean(room.typing && room.typing[otherId] === true);
        setPartnerTyping(isOtherTyping);

        if (room.status === 'ended') {
          const reason =
            room.endedBy === user.uid
              ? 'You disconnected from the chat.'
              : 'Stranger has disconnected.';
          setIsConnected(false);
          setPartnerTyping(false);
          setDisconnectReason(reason);
        }
      },
      (err) => console.error('Room listener error:', err)
    );

    // Messages listener (simple collection query + in-memory sort)
    const msgsColRef = collection(
      db,
      'artifacts',
      appId,
      'public',
      'data',
      'ngc_rooms',
      roomId,
      'messages'
    );
    unsubMessagesRef.current = onSnapshot(
      msgsColRef,
      (snapshot) => {
        const fetched = [];
        snapshot.forEach((docSnap) => {
          fetched.push({ id: docSnap.id, ...docSnap.data() });
        });
        fetched.sort((a, b) => (a.createdAtMs || 0) - (b.createdAtMs || 0));
        setMessages(
          fetched.map((m) => ({
            id: m.id,
            text: m.text,
            isMe: m.senderId === user.uid,
            time: formatTime(m.createdAt || m.createdAtMs)
          }))
        );
      },
      (err) => console.error('Messages listener error:', err)
    );

    return () => {
      if (unsubRoomRef.current) {
        unsubRoomRef.current();
        unsubRoomRef.current = null;
      }
      if (unsubMessagesRef.current) {
        unsubMessagesRef.current();
        unsubMessagesRef.current = null;
      }
    };
  }, [user, roomId, isDemoMode]);

  // ---------------------------------------------------------------------------
  // Matchmaking Flow
  // ---------------------------------------------------------------------------
  const startMatchmaking = useCallback(async () => {
    clearAllListenersAndTimers();
    setIsDemoMode(false);
    setIsConnected(false);
    setRoomId(null);
    setPartnerBadge(null);
    setPartnerTyping(false);
    setMessages([]);
    setDisconnectReason('');
    setInputText('');
    setScreen('waiting');

    if (!firebaseReady || !user || !db) {
      return; // User can use "Try Demo Partner"
    }

    try {
      const queueCol = collection(db, 'artifacts', appId, 'public', 'data', 'ngc_queue');
      const snap = await getDocs(queueCol);

      // Filter in JS memory to adhere to Firestore no-complex-query rule
      let waitingPartner = null;
      snap.forEach((docSnap) => {
        const data = docSnap.data();
        if (!waitingPartner && data.userId !== user.uid && data.status === 'waiting') {
          waitingPartner = { id: docSnap.id, ...data };
        }
      });

      if (waitingPartner) {
        const roomsCol = collection(db, 'artifacts', appId, 'public', 'data', 'ngc_rooms');
        const newRoomRef = await addDoc(roomsCol, {
          user1: waitingPartner.userId,
          user1Tag: waitingPartner.tag || 'Just Chatting',
          user2: user.uid,
          user2Tag: selectedBadge,
          status: 'active',
          typing: {},
          createdAt: serverTimestamp()
        });

        await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'ngc_queue', waitingPartner.id), {
          status: 'matched',
          roomId: newRoomRef.id
        });

        setPartnerBadge(waitingPartner.tag || 'Just Chatting');
        setRoomId(newRoomRef.id);
        setIsConnected(true);
        setScreen('chat');
        setTimeout(() => inputRef.current?.focus(), 100);
      } else {
        const myQueueRef = await addDoc(queueCol, {
          userId: user.uid,
          tag: selectedBadge,
          status: 'waiting',
          roomId: null,
          createdAt: serverTimestamp()
        });
        setQueueDocId(myQueueRef.id);

        unsubQueueRef.current = onSnapshot(
          doc(db, 'artifacts', appId, 'public', 'data', 'ngc_queue', myQueueRef.id),
          (docSnap) => {
            if (!docSnap.exists()) return;
            const data = docSnap.data();
            if (data.status === 'matched' && data.roomId) {
              deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'ngc_queue', myQueueRef.id)).catch(
                () => {}
              );
              setQueueDocId(null);
              if (unsubQueueRef.current) {
                unsubQueueRef.current();
                unsubQueueRef.current = null;
              }
              setRoomId(data.roomId);
              setIsConnected(true);
              setScreen('chat');
              setTimeout(() => inputRef.current?.focus(), 100);
            }
          },
          (err) => console.error('Queue listener error:', err)
        );
      }
    } catch (err) {
      console.error('Matchmaking error:', err);
      triggerToast('Connection issue. You can try the Demo Partner instead.');
    }
  }, [clearAllListenersAndTimers, firebaseReady, user, selectedBadge, triggerToast]);

  // ---------------------------------------------------------------------------
  // Demo Partner Mode (Simulated Local NGC Student)
  // ---------------------------------------------------------------------------
  const startDemoPartner = useCallback(async () => {
    clearAllListenersAndTimers();
    await leaveQueueIfWaiting();
    demoReplyIndexRef.current = 0;

    setIsDemoMode(true);
    setRoomId('demo-room');
    setPartnerBadge('Honors');
    setIsConnected(true);
    setPartnerTyping(false);
    setDisconnectReason('');
    setMessages([]);
    setInputText('');
    setScreen('chat');

    const t1 = setTimeout(() => {
      setPartnerTyping(true);
      const t2 = setTimeout(() => {
        setPartnerTyping(false);
        setMessages((prev) => [
          ...prev,
          {
            id: `demo-welcome-${Date.now()}`,
            text: DEMO_REPLIES[0],
            isMe: false,
            time: formatTime(Date.now())
          }
        ]);
        demoReplyIndexRef.current = 1;
      }, 1100);
      demoBotTimersRef.current.push(t2);
    }, 550);
    demoBotTimersRef.current.push(t1);
    setTimeout(() => inputRef.current?.focus(), 150);
  }, [clearAllListenersAndTimers, leaveQueueIfWaiting]);

  // ---------------------------------------------------------------------------
  // Typing Indicator Updater
  // ---------------------------------------------------------------------------
  const updateTypingStatus = useCallback(
    async (isTyping) => {
      if (isDemoMode || !firebaseReady || !db || !user || !roomId || !isConnected) return;
      try {
        await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'ngc_rooms', roomId), {
          [`typing.${user.uid}`]: isTyping
        });
      } catch (_) {}
    },
    [isDemoMode, firebaseReady, user, roomId, isConnected]
  );

  // ---------------------------------------------------------------------------
  // Send Message Handler
  // ---------------------------------------------------------------------------
  const handleSendMessage = useCallback(
    async (rawText) => {
      const text = (rawText ?? inputText).trim();
      if (!text || !isConnected) return;
      setInputText('');

      if (isDemoMode) {
        setMessages((prev) => [
          ...prev,
          {
            id: `demo-me-${Date.now()}`,
            text,
            isMe: true,
            time: formatTime(Date.now())
          }
        ]);

        setPartnerTyping(true);
        const timer = setTimeout(() => {
          setPartnerTyping(false);
          const replyText =
            DEMO_REPLIES[demoReplyIndexRef.current % DEMO_REPLIES.length];
          demoReplyIndexRef.current += 1;
          setMessages((prev) => [
            ...prev,
            {
              id: `demo-bot-${Date.now()}`,
              text: replyText,
              isMe: false,
              time: formatTime(Date.now())
            }
          ]);
        }, 1200 + Math.floor(Math.random() * 600));
        demoBotTimersRef.current.push(timer);
        return;
      }

      if (firebaseReady && db && user && roomId) {
        try {
          const msgsColRef = collection(
            db,
            'artifacts',
            appId,
            'public',
            'data',
            'ngc_rooms',
            roomId,
            'messages'
          );
          await addDoc(msgsColRef, {
            text,
            senderId: user.uid,
            createdAt: serverTimestamp(),
            createdAtMs: Date.now()
          });
          updateTypingStatus(false);
        } catch (err) {
          console.error('Send message error:', err);
          triggerToast('Failed to send message. Please try again.');
        }
      }
    },
    [inputText, isConnected, isDemoMode, firebaseReady, user, roomId, updateTypingStatus, triggerToast]
  );

  // ---------------------------------------------------------------------------
  // Disconnect & Navigation Actions
  // ---------------------------------------------------------------------------
  const disconnectChat = useCallback(
    async (customReason = 'You disconnected from the chat.') => {
      if (!isConnected) return;
      setIsConnected(false);
      setPartnerTyping(false);
      setDisconnectReason(customReason);

      if (isDemoMode) {
        demoBotTimersRef.current.forEach((t) => clearTimeout(t));
        demoBotTimersRef.current = [];
        return;
      }

      if (firebaseReady && db && user && roomId) {
        try {
          await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'ngc_rooms', roomId), {
            status: 'ended',
            endedBy: user.uid
          });
        } catch (err) {
          console.error('Disconnect error:', err);
        }
      }
    },
    [isConnected, isDemoMode, firebaseReady, user, roomId]
  );

  const handleNextStranger = async () => {
    if (isConnected) {
      await disconnectChat('You skipped to find a new stranger.');
    }
    startMatchmaking();
  };

  const handleCancelWaiting = async () => {
    clearAllListenersAndTimers();
    await leaveQueueIfWaiting();
    setScreen('lobby');
  };

  const handleBackToLobby = async () => {
    if (isConnected) {
      await disconnectChat();
    }
    clearAllListenersAndTimers();
    await leaveQueueIfWaiting();
    setRoomId(null);
    setMessages([]);
    setDisconnectReason('');
    setScreen('lobby');
  };

  // ---------------------------------------------------------------------------
  // Safety Report Submission
  // ---------------------------------------------------------------------------
  const handleSubmitReport = async (e) => {
    e.preventDefault();
    setIsSubmittingReport(true);

    if (firebaseReady && db && user && roomId && !isDemoMode) {
      try {
        await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'ngc_reports'), {
          roomId,
          reporterId: user.uid,
          reason: reportReason,
          notes: reportNotes.trim(),
          createdAt: serverTimestamp()
        });
      } catch (err) {
        console.error('Report submission error:', err);
      }
    }

    setIsSubmittingReport(false);
    setShowReportModal(false);
    setReportNotes('');
    await disconnectChat('You reported and disconnected from this chat.');
    triggerToast('Report submitted. Thank you for keeping NGC safe.');
  };

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans selection:bg-emerald-100 selection:text-emerald-900">
      {/* ================= HEADER ================= */}
      <header className="sticky top-0 z-30 bg-[#065f46] text-white shadow-md border-b border-emerald-700/60">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          {/* Crest & Title */}
          <button
            type="button"
            onClick={handleBackToLobby}
            className="flex items-center gap-3 text-left group focus:outline-none"
            title="Return to Lobby"
          >
            <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center shadow-inner group-hover:bg-white/15 transition-colors shrink-0">
              <GraduationCap className="w-6 h-6 text-[#f59e0b]" strokeWidth={1.9} />
            </div>
            <div className="leading-tight">
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-bold tracking-tight">
                  NGC Stranger Chat
                </h1>
                <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-[#d97706]/25 text-amber-200 border border-amber-300/30">
                  Campus
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-emerald-100/85">
                Noakhali Government College
              </p>
            </div>
          </button>

          {/* Live Status Pill */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-950/50 border border-emerald-400/30 text-xs font-medium text-emerald-50 shrink-0">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-400" />
            </span>
            <span>{firebaseReady ? 'Live Online' : 'Demo Ready'}</span>
          </div>
        </div>
      </header>

      {/* ================= MAIN CONTENT ================= */}
      <main className="flex-1 flex flex-col max-w-4xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-6">
        {/* ---------- SCREEN 1: LOBBY ---------- */}
        {screen === 'lobby' && (
          <section className="flex-1 flex items-center justify-center py-4 sm:py-8">
            <div className="w-full max-w-xl bg-white rounded-3xl shadow-sm border border-slate-200/90 overflow-hidden">
              {/* Academic Emerald & Gold Accent Bar */}
              <div className="h-2 bg-gradient-to-r from-[#065f46] via-[#047857] to-[#d97706]" />

              <div className="p-6 sm:p-8">
                <div className="text-center mb-6">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-[#065f46] border border-emerald-100 text-xs font-semibold mb-4">
                    <Users className="w-3.5 h-3.5" />
                    Anonymous 1-on-1 Student Chat
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mb-2.5">
                    Meet a fellow NGC student, anonymously.
                  </h2>
                  <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-md mx-auto">
                    Connect instantly with someone from Noakhali Government College. No account needed—just pick an optional badge and say hello.
                  </p>
                </div>

                {/* Department / Program Badge Selector */}
                <div className="mb-6">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2.5">
                    Department / Program Badge{' '}
                    <span className="normal-case font-normal text-slate-400">(optional)</span>
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {DEPARTMENT_BADGES.map((badge) => {
                      const active = selectedBadge === badge;
                      return (
                        <button
                          key={badge}
                          type="button"
                          onClick={() => setSelectedBadge(badge)}
                          className={`px-3.5 py-2 rounded-full text-xs sm:text-sm font-semibold border transition-all cursor-pointer ${
                            active
                              ? 'bg-[#065f46] text-white border-[#065f46] shadow-sm'
                              : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/60'
                          }`}
                        >
                          {badge}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Prominent Start Chatting CTA */}
                <button
                  type="button"
                  onClick={startMatchmaking}
                  className="w-full py-3.5 px-6 rounded-2xl bg-[#047857] hover:bg-[#065f46] active:scale-[0.99] text-white font-semibold text-base shadow-lg shadow-emerald-900/15 transition-all flex items-center justify-center gap-2.5 cursor-pointer"
                >
                  <MessageCircle className="w-5 h-5" />
                  Start Chatting
                </button>

                {/* Community Guidelines Card */}
                <div className="mt-6 rounded-2xl bg-slate-50 border border-slate-200/80 p-4">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-800 uppercase tracking-wide mb-2">
                    <ShieldAlert className="w-4 h-4 text-[#d97706]" />
                    Community Guidelines
                  </div>
                  <ul className="space-y-1.5 text-xs text-slate-600">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#047857] mt-0.5 shrink-0" />
                      <span>Stay respectful, kind, and campus-friendly with fellow students.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#047857] mt-0.5 shrink-0" />
                      <span>Never share personal phone numbers, passwords, or private info.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#047857] mt-0.5 shrink-0" />
                      <span>Use Next, Disconnect, or Report anytime if you feel uncomfortable.</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ---------- SCREEN 2: MATCHMAKING / WAITING ---------- */}
        {screen === 'waiting' && (
          <section className="flex-1 flex items-center justify-center py-8">
            <div className="w-full max-w-md bg-white rounded-3xl shadow-sm border border-slate-200 p-8 text-center">
              {/* Animated Searching Emblem */}
              <div className="relative w-28 h-28 mx-auto mb-6 flex items-center justify-center">
                <span className="absolute inset-0 rounded-full bg-emerald-500/20 animate-ping" />
                <span className="absolute inset-3 rounded-full bg-emerald-500/20 animate-pulse" />
                <div className="relative w-16 h-16 rounded-full bg-[#065f46] text-white flex items-center justify-center shadow-lg">
                  <Search className="w-7 h-7 text-amber-300 animate-pulse" />
                </div>
              </div>

              <h3 className="text-xl font-bold text-slate-900 mb-2">
                Looking for another NGC student...
              </h3>
              <p className="text-sm text-slate-500 mb-6">
                Your badge:{' '}
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#065f46] border border-emerald-200 font-semibold text-xs">
                  {selectedBadge}
                </span>
              </p>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={startDemoPartner}
                  className="w-full py-3 px-4 rounded-2xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-sm font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-[#d97706]" />
                  Try Demo Partner
                </button>

                <button
                  type="button"
                  onClick={handleCancelWaiting}
                  className="w-full py-2.5 px-4 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium transition-colors cursor-pointer"
                >
                  Cancel
                </button>
              </div>

              <p className="mt-5 text-[11px] text-slate-400 flex items-center justify-center gap-1.5">
                <Info className="w-3.5 h-3.5 shrink-0" />
                Tip: Open a second browser tab to test live 2-user pairing.
              </p>
            </div>
          </section>
        )}

        {/* ---------- SCREEN 3: CHAT ROOM ---------- */}
        {screen === 'chat' && (
          <section className="flex-1 flex flex-col bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden h-[calc(100vh-7.5rem)] min-h-[500px] max-h-[780px]">
            {/* Chat Room Top Bar */}
            <div className="px-4 sm:px-5 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-full bg-emerald-100 text-[#065f46] flex items-center justify-center font-bold text-sm shrink-0 border border-emerald-200">
                  ?
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-slate-900 truncate">
                      {partnerBadge ? `Stranger • ${partnerBadge}` : 'Stranger'}
                    </h3>
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        isConnected ? 'bg-emerald-500' : 'bg-slate-400'
                      }`}
                    />
                  </div>
                  <p className="text-xs text-slate-500 truncate">
                    {!isConnected
                      ? 'Disconnected'
                      : isDemoMode
                      ? 'Demo student partner (simulated)'
                      : 'Connected anonymously'}
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleNextStranger}
                  className="px-3 py-1.5 rounded-xl bg-[#047857] hover:bg-[#065f46] text-white text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
                  title="Skip and find a new stranger"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Next</span>
                </button>
                <button
                  type="button"
                  onClick={() => disconnectChat()}
                  disabled={!isConnected}
                  className="px-3 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 disabled:opacity-50 text-slate-700 text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
                  title="Disconnect from this chat"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Disconnect</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowReportModal(true)}
                  className="px-2.5 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 border border-red-200/80 text-xs font-semibold transition-colors flex items-center gap-1 cursor-pointer"
                  title="Report inappropriate behavior"
                >
                  <Flag className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Report</span>
                </button>
              </div>
            </div>

            {/* Messages Scroll Area */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3 bg-slate-50/50">
              {/* Initial System Message */}
              <div className="flex justify-center my-1">
                <span className="px-3 py-1 rounded-full bg-emerald-50 text-[#065f46] border border-emerald-100 text-[11px] font-medium text-center">
                  You are now connected with a fellow NGC student. Say hi!
                </span>
              </div>

              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${msg.isMe ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[82%] sm:max-w-[70%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed shadow-xs break-words ${
                      msg.isMe
                        ? 'bg-[#047857] text-white rounded-br-sm'
                        : 'bg-white text-slate-800 border border-slate-200 rounded-bl-sm'
                    }`}
                  >
                    {msg.text}
                  </div>
                  <span className="text-[10px] text-slate-400 mt-1 px-1">
                    {msg.isMe ? 'You' : 'Stranger'} • {msg.time}
                  </span>
                </div>
              ))}

              {/* Typing Indicator */}
              {partnerTyping && isConnected && (
                <div className="flex items-center gap-2 text-xs text-slate-500 pl-1 pt-1">
                  <span>Stranger is typing</span>
                  <span className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce" />
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:120ms]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:240ms]" />
                  </span>
                </div>
              )}

              {/* Disconnect System Message */}
              {!isConnected && disconnectReason && (
                <div className="flex justify-center pt-2">
                  <span className="px-3.5 py-1.5 rounded-full bg-slate-200/80 text-slate-700 text-xs font-medium text-center">
                    {disconnectReason}
                  </span>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Post-Chat / Disconnected Banner */}
            {!isConnected ? (
              <div className="p-4 sm:p-5 bg-slate-100 border-t border-slate-200 text-center shrink-0">
                <p className="text-sm font-semibold text-slate-800 mb-3">
                  {disconnectReason || 'Chat ended.'}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={startMatchmaking}
                    className="px-5 py-2.5 rounded-xl bg-[#047857] hover:bg-[#065f46] text-white text-xs sm:text-sm font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-4 h-4" />
                    Find New Stranger
                  </button>
                  <button
                    type="button"
                    onClick={handleBackToLobby}
                    className="px-5 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs sm:text-sm font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Back to Lobby
                  </button>
                </div>
              </div>
            ) : (
              /* Input Area & Quick Icebreakers */
              <div className="p-3 sm:p-4 bg-white border-t border-slate-200 shrink-0">
                {/* Quick Icebreaker Chips */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-2.5">
                  <span className="text-[11px] font-medium text-slate-400 shrink-0 mr-1">
                    Icebreakers:
                  </span>
                  {ICEBREAKERS.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => handleSendMessage(chip)}
                      className="shrink-0 px-3 py-1 rounded-full bg-emerald-50 hover:bg-emerald-100 text-[#065f46] border border-emerald-100 text-xs font-medium transition-colors cursor-pointer"
                    >
                      {chip}
                    </button>
                  ))}
                </div>

                {/* Enter-to-Send Form */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSendMessage(inputText);
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    ref={inputRef}
                    type="text"
                    value={inputText}
                    onChange={(e) => {
                      setInputText(e.target.value);
                      if (!isDemoMode) {
                        updateTypingStatus(true);
                        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
                        typingTimeoutRef.current = setTimeout(
                          () => updateTypingStatus(false),
                          1800
                        );
                      }
                    }}
                    placeholder="Type a message..."
                    maxLength={600}
                    className="flex-1 px-4 py-2.5 rounded-2xl bg-slate-100 border border-transparent focus:border-[#047857] focus:bg-white focus:outline-none text-sm transition-all"
                  />
                  <button
                    type="submit"
                    disabled={!inputText.trim()}
                    className="px-4 sm:px-5 py-2.5 rounded-2xl bg-[#047857] hover:bg-[#065f46] disabled:opacity-50 text-white text-sm font-semibold transition-colors flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <span className="hidden sm:inline">Send</span>
                    <Send className="w-4 h-4" />
                  </button>
                </form>
                <p className="text-[10px] text-slate-400 mt-1.5 text-center">
                  Keep chats respectful and avoid sharing personal contact details.
                </p>
              </div>
            )}
          </section>
        )}
      </main>

      {/* ================= SAFETY REPORT MODAL ================= */}
      {showReportModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-xl border border-slate-200 max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-red-100 text-red-600 flex items-center justify-center">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Report Stranger</h3>
                  <p className="text-[11px] text-slate-500">
                    Submitting will immediately disconnect this chat.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowReportModal(false)}
                className="p-1.5 rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitReport} className="space-y-4">
              <div className="space-y-2">
                {REPORT_REASONS.map((item) => (
                  <label
                    key={item.id}
                    className={`flex items-start gap-3 p-3 rounded-2xl border cursor-pointer transition-colors ${
                      reportReason === item.label
                        ? 'border-red-300 bg-red-50/50'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="reportReason"
                      value={item.label}
                      checked={reportReason === item.label}
                      onChange={(e) => setReportReason(e.target.value)}
                      className="mt-1 accent-red-600"
                    />
                    <div>
                      <p className="text-xs font-bold text-slate-800">{item.label}</p>
                      <p className="text-[11px] text-slate-500">{item.desc}</p>
                    </div>
                  </label>
                ))}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Optional notes
                </label>
                <textarea
                  rows={2}
                  value={reportNotes}
                  onChange={(e) => setReportNotes(e.target.value)}
                  placeholder="Briefly describe what happened (optional)..."
                  maxLength={300}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:border-red-400 focus:bg-white focus:outline-none text-xs resize-none"
                />
              </div>

              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setShowReportModal(false)}
                  className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingReport}
                  className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  {isSubmittingReport ? 'Submitting...' : 'Report & Disconnect'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= TOAST NOTIFICATION ================= */}
      {toastMessage && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white text-xs font-medium px-4 py-2.5 rounded-full shadow-lg flex items-center gap-2">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}