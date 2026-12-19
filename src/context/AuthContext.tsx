import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { signOut as firebaseSignOut } from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  collection,
  getDocs,
  query,
  orderBy,
  limit,
} from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import {
  StudentState,
  EducationalGrade,
  ExamResultRecord,
  BookmarkItem,
  StudentNote,
} from '../types';
import { INITIAL_STUDENT_STATE } from '../utils/storage';

const STUDENT_SESSION_KEY = 'orbit_student_profile_session_v1';
const LAST_STUDENT_PROFILE_KEY = 'orbit_last_student_profile_v1';
const VALID_GRADES: readonly EducationalGrade[] = [
  'third-intermediate',
  'fourth-preparatory',
  'fifth-preparatory',
  'sixth-preparatory',
];

export interface AppUser {
  uid: string;
  displayName: string;
  schoolName?: string;
  selectedGrade?: EducationalGrade;
  email?: string;
  phoneNumber?: string;
  authProvider: 'student-profile' | 'guest' | 'email';
}

export interface StudentRegistrationInput {
  name: string;
  schoolName: string;
  selectedGrade: EducationalGrade;
}

interface AuthContextType {
  user: AppUser | null;
  lastProfile: AppUser | null;
  loading: boolean;
  syncStatus: 'synced' | 'saving' | 'offline' | 'error';
  registerStudent: (profile: StudentRegistrationInput) => Promise<AppUser>;
  continueAsLastStudent: () => Promise<AppUser>;
  clearLastStudent: () => void;
  logout: () => Promise<void>;
  saveStudentToCloud: (state: StudentState) => Promise<void>;
  loadStudentFromCloud: (uid: string) => Promise<StudentState | null>;
  submitExamResultToServer: (payload: {
    examId: string;
    grade: EducationalGrade;
    answers: Record<string, string>;
    timeSpentSeconds: number;
    idempotencyKey: string;
  }) => Promise<{
    success: true;
    earnedXp: number;
    correctCount: number;
    totalQuestions: number;
    isIdempotentReplay: boolean;
    studentProgress: {
      xp: number;
      totalQuestionsCorrect: number;
      totalQuestionsAttempted: number;
    };
  }>;
  saveNoteToCloud: (note: StudentNote) => Promise<void>;
  deleteNoteFromCloud: (noteId: string) => Promise<void>;
  saveBookmarkToCloud: (bookmark: BookmarkItem) => Promise<void>;
  removeBookmarkFromCloud: (bookmarkId: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Helper to safely extract error message from unknown error
export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return String(error);
}

function normalizeText(value: string): string {
  return value.trim().replace(/\s+/g, ' ');
}

function isValidGrade(value: unknown): value is EducationalGrade {
  return typeof value === 'string' && VALID_GRADES.includes(value as EducationalGrade);
}

function createStudentId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `student-${crypto.randomUUID()}`;
  }
  return `student-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function parseStoredProfile(raw: string | null): AppUser | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<AppUser>;
    if (!parsed || typeof parsed !== 'object') return null;

    const uid = typeof parsed.uid === 'string' ? parsed.uid.trim() : '';
    const displayName = typeof parsed.displayName === 'string' ? normalizeText(parsed.displayName) : '';
    const schoolName = typeof parsed.schoolName === 'string' ? normalizeText(parsed.schoolName) : '';
    const selectedGrade = parsed.selectedGrade;

    if (
      !uid ||
      displayName.length < 2 ||
      displayName.length > 100 ||
      schoolName.length < 2 ||
      schoolName.length > 160 ||
      !isValidGrade(selectedGrade)
    ) {
      return null;
    }

    return {
      uid,
      displayName,
      schoolName,
      selectedGrade,
      authProvider: 'student-profile',
    };
  } catch {
    return null;
  }
}

function readStoredProfileByKey(key: string): AppUser | null {
  if (typeof window === 'undefined') return null;
  try {
    return parseStoredProfile(window.localStorage.getItem(key));
  } catch {
    return null;
  }
}

function persistProfileByKey(key: string, session: AppUser | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (!session) {
      window.localStorage.removeItem(key);
      return;
    }
    window.localStorage.setItem(
      key,
      JSON.stringify({
        uid: session.uid,
        displayName: session.displayName,
        schoolName: session.schoolName,
        selectedGrade: session.selectedGrade,
        authProvider: 'student-profile',
      })
    );
  } catch (error) {
    console.warn('Could not persist local student profile:', getErrorMessage(error));
  }
}

function readStoredStudentSession(): AppUser | null {
  return readStoredProfileByKey(STUDENT_SESSION_KEY);
}

function persistStudentSession(session: AppUser | null): void {
  persistProfileByKey(STUDENT_SESSION_KEY, session);
}

function readLastStudentProfile(): AppUser | null {
  return readStoredProfileByKey(LAST_STUDENT_PROFILE_KEY);
}

function persistLastStudentProfile(profile: AppUser | null): void {
  persistProfileByKey(LAST_STUDENT_PROFILE_KEY, profile);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  // The E2E suite can explicitly exercise the real signed-out registration experience.
  // This override is only honored in E2E builds and cannot disable auth in production.
  const forceSignedOutPreview =
    typeof window !== 'undefined' &&
    import.meta.env.VITE_E2E_MODE === 'true' &&
    new URLSearchParams(window.location.search).get('forceSignedOut') === 'true';

  // Test identities are enabled only by an explicit build-time flag in isolated CI builds.
  // Never infer test sessions from URL parameters, localStorage, or webdriver.
  const isE2EMode = !forceSignedOutPreview && import.meta.env.VITE_E2E_MODE === 'true';

  const [user, setUser] = useState<AppUser | null>(() => {
    if (isE2EMode) {
      return {
        uid: 'e2e-test-student-uid',
        displayName: 'طالب الاختبار التجريبي',
        schoolName: 'ثانوية الاختبار',
        selectedGrade: 'sixth-preparatory',
        authProvider: 'student-profile',
      };
    }
    if (forceSignedOutPreview) {
      return null;
    }
    return readStoredStudentSession();
  });
  const [lastProfile, setLastProfile] = useState<AppUser | null>(() => {
    if (isE2EMode || forceSignedOutPreview) {
      return null;
    }
    return readLastStudentProfile();
  });
  const [loading, setLoading] = useState<boolean>(false);
  const [syncStatus, setSyncStatus] = useState<'synced' | 'saving' | 'offline' | 'error'>(
    isE2EMode ? 'synced' : 'offline'
  );

  // Clear any legacy Firebase Auth session from older Google/phone/password builds
  // so student entry always follows the Name + School + Grade flow.
  useEffect(() => {
    if (isE2EMode) {
      setLoading(false);
      return;
    }
    try {
      if (auth.currentUser) {
        firebaseSignOut(auth).catch(() => undefined);
      }
    } catch {
      // Ignore if Firebase Auth is unavailable in restricted browsers.
    }
    setLoading(false);
  }, [isE2EMode]);

  const registerStudent = async (profile: StudentRegistrationInput): Promise<AppUser> => {
    const cleanName = normalizeText(profile.name || '');
    const cleanSchool = normalizeText(profile.schoolName || '');

    if (cleanName.length < 2) {
      throw new Error('يرجى إدخال اسم الطالب.');
    }
    if (cleanName.length > 100) {
      throw new Error('اسم الطالب طويل جداً (الحد الأقصى 100 حرف).');
    }
    if (cleanSchool.length < 2) {
      throw new Error('يرجى إدخال اسم المدرسة.');
    }
    if (cleanSchool.length > 160) {
      throw new Error('اسم المدرسة طويل جداً (الحد الأقصى 160 حرفاً).');
    }
    if (!isValidGrade(profile.selectedGrade)) {
      throw new Error('يرجى اختيار الصف الدراسي.');
    }

    const existing = readStoredStudentSession();
    const sessionUser: AppUser = {
      uid: existing?.uid || createStudentId(),
      displayName: cleanName,
      schoolName: cleanSchool,
      selectedGrade: profile.selectedGrade,
      authProvider: 'student-profile',
    };

    persistStudentSession(sessionUser);
    persistLastStudentProfile(sessionUser);
    setLastProfile(sessionUser);
    setUser(sessionUser);
    setSyncStatus('offline');
    return sessionUser;
  };

  const continueAsLastStudent = async (): Promise<AppUser> => {
    const candidate = lastProfile || readLastStudentProfile();
    if (!candidate) {
      throw new Error('لا توجد بيانات طالب محفوظة. يرجى إدخال الاسم والمدرسة والصف.');
    }
    return registerStudent({
      name: candidate.displayName,
      schoolName: candidate.schoolName || '',
      selectedGrade: candidate.selectedGrade || 'sixth-preparatory',
    });
  };

  const clearLastStudent = () => {
    persistLastStudentProfile(null);
    setLastProfile(null);
  };

  // Logout clears the active student session while keeping the last profile
  // available for one-tap re-entry on the same device.
  const logout = async () => {
    const current = user;
    try {
      if (auth.currentUser) {
        await firebaseSignOut(auth);
      }
    } catch (error: unknown) {
      console.error('Logout error:', getErrorMessage(error));
    } finally {
      if (current && current.displayName && current.schoolName && isValidGrade(current.selectedGrade)) {
        const savedProfile: AppUser = {
          uid: current.uid,
          displayName: normalizeText(current.displayName),
          schoolName: normalizeText(current.schoolName),
          selectedGrade: current.selectedGrade,
          authProvider: 'student-profile',
        };
        persistLastStudentProfile(savedProfile);
        setLastProfile(savedProfile);
      }
      persistStudentSession(null);
      setUser(null);
      setSyncStatus('offline');
    }
  };

  const canUseCloudSync = (currentUser: AppUser | null): currentUser is AppUser =>
    Boolean(
      currentUser &&
        !isE2EMode &&
        currentUser.authProvider !== 'guest' &&
        currentUser.authProvider !== 'student-profile' &&
        auth.currentUser &&
        auth.currentUser.uid === currentUser.uid
    );

  // Save student progress to Firestore Cloud (only when a verified Firebase Auth session exists)
  const saveStudentToCloud = async (state: StudentState) => {
    if (!canUseCloudSync(user)) return;
    try {
      setTimeout(() => setSyncStatus('saving'), 0);
      const studentDocRef = doc(db, 'students', user.uid);
      await setDoc(
        studentDocRef,
        {
          uid: user.uid,
          email: user.email || '',
          phoneNumber: user.phoneNumber || '',
          name: state.name || user.displayName || 'طالب المنصة',
          schoolName: state.schoolName || user.schoolName || '',
          selectedGrade: state.selectedGrade || 'sixth-preparatory',
          completedLessonIds: state.completedLessonIds || [],
          bookmarkedQuestionIds: state.bookmarkedQuestionIds || [],
          lastActiveDate: state.lastActiveDate || new Date().toISOString().split('T')[0],
          lastVisitedLessonId: state.lastVisitedLessonId || '1-1',
          gradeLastVisitedLessonMap:
            state.gradeLastVisitedLessonMap || INITIAL_STUDENT_STATE.gradeLastVisitedLessonMap,
          lessonProgressMap: state.lessonProgressMap || {},
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
      setTimeout(() => setSyncStatus('synced'), 0);
    } catch (error: unknown) {
      console.warn('Error saving student state to cloud (offline mode active):', getErrorMessage(error));
      setTimeout(() => setSyncStatus('offline'), 0);
    }
  };

  // Load student progress from Firestore Cloud (only when a verified Firebase Auth session exists)
  const loadStudentFromCloud = async (uid: string): Promise<StudentState | null> => {
    if (!uid || !canUseCloudSync(user)) return null;
    try {
      const studentDocRef = doc(db, 'students', uid);
      const snapshot = await getDoc(studentDocRef).catch((err) => {
        console.warn('Firestore offline during loadStudentFromCloud:', getErrorMessage(err));
        setSyncStatus('offline');
        return null;
      });
      if (!snapshot || !snapshot.exists()) {
        return null;
      }
      const data = snapshot.data();

      const examResultsRef = collection(db, 'students', uid, 'exam_results');
      const examQuery = query(examResultsRef, orderBy('timestamp', 'desc'), limit(20));
      const examSnaps = await getDocs(examQuery).catch(() => null);
      const examResults: ExamResultRecord[] = [];
      if (examSnaps) {
        examSnaps.forEach((docSnap) => {
          examResults.push(docSnap.data() as ExamResultRecord);
        });
      }

      const notesRef = collection(db, 'students', uid, 'notes');
      const notesSnaps = await getDocs(notesRef).catch(() => null);
      const notes: StudentNote[] = [];
      if (notesSnaps) {
        notesSnaps.forEach((docSnap) => {
          notes.push(docSnap.data() as StudentNote);
        });
      }

      const bookmarksRef = collection(db, 'students', uid, 'bookmarks');
      const bookmarksSnaps = await getDocs(bookmarksRef).catch(() => null);
      const bookmarks: BookmarkItem[] = [];
      if (bookmarksSnaps) {
        bookmarksSnaps.forEach((docSnap) => {
          bookmarks.push(docSnap.data() as BookmarkItem);
        });
      }

      setSyncStatus('synced');
      return {
        ...INITIAL_STUDENT_STATE,
        name: data.name || user?.displayName || 'طالب متميز',
        schoolName: data.schoolName || user?.schoolName,
        xp: data.xp || 0,
        selectedGrade: data.selectedGrade || 'sixth-preparatory',
        completedLessonIds: data.completedLessonIds || [],
        bookmarkedQuestionIds: data.bookmarkedQuestionIds || [],
        answeredExercises: {},
        totalQuestionsAttempted: data.totalQuestionsAttempted || 0,
        totalQuestionsCorrect: data.totalQuestionsCorrect || 0,
        streakDays: data.streakDays || 1,
        lastActiveDate: data.lastActiveDate || new Date().toISOString().split('T')[0],
        lastVisitedLessonId: data.lastVisitedLessonId || '1-1',
        gradeLastVisitedLessonMap:
          data.gradeLastVisitedLessonMap || INITIAL_STUDENT_STATE.gradeLastVisitedLessonMap,
        unlockedBadges: data.unlockedBadges || [],
        lessonProgressMap: data.lessonProgressMap || {},
        examResults,
        notes,
        bookmarks,
      };
    } catch (error: unknown) {
      console.warn('Error loading student from cloud (offline mode active):', getErrorMessage(error));
      setSyncStatus('offline');
      return null;
    }
  };

  // Server-authoritative exam submission requires a verified Firebase Auth ID token.
  const submitExamResultToServer = async (payload: {
    examId: string;
    grade: EducationalGrade;
    answers: Record<string, string>;
    timeSpentSeconds: number;
    idempotencyKey: string;
  }) => {
    if (!canUseCloudSync(user)) {
      throw new Error('جلسة المصادقة السحابية غير متاحة؛ لم يتم التحقق من النتيجة على الخادم.');
    }
    const firebaseUser = auth.currentUser;
    if (!firebaseUser || firebaseUser.uid !== user.uid) {
      throw new Error('جلسة المصادقة غير متاحة؛ لم يتم حفظ نتيجة الامتحان.');
    }

    const idToken = await firebaseUser.getIdToken();
    const response = await fetch('/api/student/exam-submit', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
        'X-Idempotency-Key': payload.idempotencyKey,
      },
      body: JSON.stringify(payload),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || result?.success !== true) {
      throw new Error(result?.error || 'تعذر حفظ نتيجة الامتحان بأمان.');
    }
    return result;
  };

  const saveNoteToCloud = async (note: StudentNote) => {
    if (!canUseCloudSync(user)) return;
    try {
      const noteDocRef = doc(db, 'students', user.uid, 'notes', note.id);
      await setDoc(noteDocRef, note, { merge: true });
    } catch (err: unknown) {
      console.error('Error saving note:', getErrorMessage(err));
    }
  };

  const deleteNoteFromCloud = async (noteId: string) => {
    if (!canUseCloudSync(user)) return;
    try {
      const noteDocRef = doc(db, 'students', user.uid, 'notes', noteId);
      await setDoc(noteDocRef, { deleted: true }, { merge: true });
    } catch (err: unknown) {
      console.error('Error deleting note:', getErrorMessage(err));
    }
  };

  const saveBookmarkToCloud = async (bookmark: BookmarkItem) => {
    if (!canUseCloudSync(user)) return;
    try {
      const bookmarkDocRef = doc(db, 'students', user.uid, 'bookmarks', bookmark.id);
      await setDoc(bookmarkDocRef, bookmark, { merge: true });
    } catch (err: unknown) {
      console.error('Error saving bookmark:', getErrorMessage(err));
    }
  };

  const removeBookmarkFromCloud = async (bookmarkId: string) => {
    if (!canUseCloudSync(user)) return;
    try {
      const bookmarkDocRef = doc(db, 'students', user.uid, 'bookmarks', bookmarkId);
      await setDoc(bookmarkDocRef, { removed: true }, { merge: true });
    } catch (err: unknown) {
      console.error('Error removing bookmark:', getErrorMessage(err));
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        lastProfile,
        loading,
        syncStatus,
        registerStudent,
        continueAsLastStudent,
        clearLastStudent,
        logout,
        saveStudentToCloud,
        loadStudentFromCloud,
        submitExamResultToServer,
        saveNoteToCloud,
        deleteNoteFromCloud,
        saveBookmarkToCloud,
        removeBookmarkFromCloud,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
