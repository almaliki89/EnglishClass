import { Analytics } from '@vercel/analytics/react';
import React, { useState, useEffect, useRef } from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
  useNavigate,
  useLocation,
  useParams,
  Navigate,
} from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { Dashboard } from './components/Dashboard';
import { StudentProfileModal } from './components/StudentProfileModal';
import { AuthGate } from './components/AuthGate';
import { GradeSelectorBar } from './components/GradeSelectorBar';
import { MentorPortrait } from './components/common/MentorPortrait';
import { MentorSocialLinks } from './components/common/MentorSocialLinks';
import { NotFound } from './components/NotFound';

const LessonViewer = React.lazy(() => import('./components/LessonViewer').then((m) => ({ default: m.LessonViewer })));
const ExamEngine = React.lazy(() => import('./components/ExamEngine').then((m) => ({ default: m.ExamEngine })));
const LiteratureSection = React.lazy(() => import('./components/LiteratureSection').then((m) => ({ default: m.LiteratureSection })));
const EssaysSection = React.lazy(() => import('./components/EssaysSection').then((m) => ({ default: m.EssaysSection })));
const IrregularVerbsLab = React.lazy(() => import('./components/IrregularVerbsLab').then((m) => ({ default: m.IrregularVerbsLab })));
const MinisterialMockSimulator = React.lazy(() => import('./components/MinisterialMockSimulator').then((m) => ({ default: m.MinisterialMockSimulator })));
const VisualVocabAtlas = React.lazy(() => import('./components/VisualVocabAtlas').then((m) => ({ default: m.VisualVocabAtlas })));
const SmartReviewSection = React.lazy(() => import('./components/SmartReviewSection').then((m) => ({ default: m.SmartReviewSection })));
const SubjectDetailView = React.lazy(() => import('./components/SubjectDetailView').then((m) => ({ default: m.SubjectDetailView })));
const GradePageView = React.lazy(() => import('./components/GradePageView').then((m) => ({ default: m.GradePageView })));
const GradeBookPassagesPage = React.lazy(() => import('./components/GradeBookPassagesPage').then((m) => ({ default: m.GradeBookPassagesPage })));
const GradesPortal = React.lazy(() => import('./components/GradesPortal').then((m) => ({ default: m.GradesPortal })));
const UnitDashboardView = React.lazy(() => import('./components/UnitDashboardView').then((m) => ({ default: m.UnitDashboardView })));

import { getUnitsForGrade, getGradeMeta, ORDERED_GRADES } from './data/gradeContentResolver';
import { Unit, Lesson, StudentState, EducationalGrade, ExamResultRecord } from './types';
import { SubjectId } from './types/subject';
import {
  loadStudentState,
  saveStudentState,
  triggerCelebration,
  INITIAL_STUDENT_STATE,
} from './utils/storage';
import { isValidSubjectId } from './routes';
import { Loader2 } from 'lucide-react';

function SubjectDetailRouteWrapper({
  studentState,
  onSelectLesson,
}: {
  studentState: StudentState;
  onSelectLesson: (lesson: Lesson) => void;
}) {
  const { gradeId, subjectId } = useParams<{ gradeId?: string; subjectId: string }>();
  const navigate = useNavigate();

  if (!isValidSubjectId(subjectId)) {
    return <Navigate to="/subjects" replace />;
  }

  const isExplicitGrade = Boolean(gradeId);
  const isValidGrade = gradeId && ORDERED_GRADES.includes(gradeId as EducationalGrade);

  if (isExplicitGrade && !isValidGrade) {
    return <NotFound />;
  }

  const effectiveGrade: EducationalGrade = isValidGrade
    ? (gradeId as EducationalGrade)
    : studentState.selectedGrade || 'sixth-preparatory';

  return (
    <SubjectDetailView
      subjectId={subjectId}
      studentState={studentState}
      grade={effectiveGrade}
      onBack={() => (gradeId ? navigate(`/grade/${gradeId}`) : navigate('/subjects'))}
      onSelectLesson={onSelectLesson}
    />
  );
}

function ScopedSectionWrapper({
  section,
  studentState,
  onRecordAnswer,
  onRecordResult,
  onSelectLesson,
}: {
  section: 'review' | 'exam' | 'mock' | 'literature' | 'essays' | 'verbs' | 'vocab';
  studentState: StudentState;
  onRecordAnswer: (questionId: string, isCorrect: boolean) => void;
  onRecordResult?: (record: ExamResultRecord, grade: EducationalGrade) => Promise<void>;
  onSelectLesson: (lesson: Lesson) => void;
}) {
  const { gradeId } = useParams<{ gradeId: string }>();
  const navigate = useNavigate();

  if (!gradeId || !ORDERED_GRADES.includes(gradeId as EducationalGrade)) {
    return <NotFound />;
  }

  const effectiveGrade = gradeId as EducationalGrade;
  const gradeUnits = getUnitsForGrade(effectiveGrade);

  switch (section) {
    case 'review':
      return (
        <SmartReviewSection
          studentState={studentState}
          currentUnits={gradeUnits}
          onSelectLesson={onSelectLesson}
          onNavigateToTab={(tab) => navigate(`/grade/${effectiveGrade}/${tab}`)}
          selectedGrade={effectiveGrade}
          onSelectGrade={(g) => navigate(`/grade/${g}/review`)}
        />
      );
    case 'exam':
      return (
        <ExamEngine
          onRecordResult={onRecordResult ? (record) => onRecordResult(record, effectiveGrade) : undefined}
          grade={effectiveGrade}
          onSelectGrade={(g) => navigate(`/grade/${g}/exam`)}
        />
      );
    case 'mock':
      return (
        <MinisterialMockSimulator
          studentName={studentState.name}
          onClose={() => navigate(`/grade/${effectiveGrade}`)}
          grade={effectiveGrade}
          onSelectGrade={(g) => navigate(`/grade/${g}/mock`)}
        />
      );
    case 'literature':
      return (
        <LiteratureSection
          grade={effectiveGrade}
          onSelectGrade={(g) => navigate(`/grade/${g}/literature`)}
        />
      );
    case 'essays':
      return (
        <EssaysSection
          grade={effectiveGrade}
          onSelectGrade={(g) => navigate(`/grade/${g}/essays`)}
        />
      );
    case 'verbs':
      return (
        <IrregularVerbsLab
          grade={effectiveGrade}
          onSelectGrade={(g) => navigate(`/grade/${g}/verbs`)}
          onRecordAnswer={(isCorrect) => onRecordAnswer('verb', isCorrect)}
        />
      );
    case 'vocab':
      return (
        <VisualVocabAtlas
          grade={effectiveGrade}
          onSelectGrade={(g) => navigate(`/grade/${g}/vocab`)}
        />
      );
    default:
      return <NotFound />;
  }
}

function LessonRouteWrapper({
  currentUnits,
  studentState,
  onSelectLesson,
  onToggleComplete,
  onAnswerExercise,
}: {
  currentUnits: Unit[];
  studentState: StudentState;
  onSelectLesson: (
    lesson: Lesson,
    grade?: EducationalGrade,
    customLessonIdKey?: string,
    skipNavigate?: boolean
  ) => void;
  onToggleComplete: (lessonId: string) => void;
  onAnswerExercise: (exerciseId: string, isCorrect: boolean) => void;
}) {
  const { gradeId, unitId, lessonId } = useParams<{
    gradeId?: string;
    unitId?: string;
    lessonId: string;
  }>();
  const navigate = useNavigate();

  const isExplicitGrade = Boolean(gradeId);
  const isValidGrade = gradeId && ORDERED_GRADES.includes(gradeId as EducationalGrade);

  // If gradeId was given in URL and is invalid -> strict 404
  if (isExplicitGrade && !isValidGrade) {
    return <NotFound />;
  }

  const targetGrade: EducationalGrade = isValidGrade
    ? (gradeId as EducationalGrade)
    : studentState.selectedGrade || 'sixth-preparatory';

  const targetUnits = getUnitsForGrade(targetGrade);
  let foundUnit: Unit | undefined;
  let foundLesson: Lesson | undefined;
  let resolvedGrade: EducationalGrade = targetGrade;

  // Search target grade units first
  for (const unit of targetUnits) {
    // If unitId is present in URL, it must match directly or via canonical number
    const isUnitMatch =
      !unitId ||
      String(unit.id) === String(unitId) ||
      (unitId === '1' && (unit.number === 1 || String(unit.id) === '1')) ||
      (unitId === 'unit-1' && (unit.number === 1 || String(unit.id) === '101'));

    if (!isUnitMatch) {
      continue;
    }

    let l = unit.lessons.find((item: Lesson) => item.id === lessonId);
    if (!l && targetGrade === 'sixth-preparatory' && (lessonId === '1-1' || lessonId === '1-2')) {
      const candidate = unit.lessons.find((item: Lesson) => item.id === 'u1-l2') || unit.lessons[0];
      if (candidate) {
        l = {
          ...candidate,
          titleEn: 'Past Simple vs Past Continuous',
        };
      }
    } else if (!l && targetGrade === 'third-intermediate' && (lessonId === 'lesson-3-1' || lessonId === '3rd-u1-l3')) {
      const candidate = unit.lessons.find((item: Lesson) => item.id === '3rd-u1-l3') || unit.lessons[0];
      if (candidate) {
        l = {
          ...candidate,
          titleEn: 'Giving Reasons & Polite Descriptions',
        };
      }
    }

    if (l) {
      foundUnit = unit;
      foundLesson = l;
      break;
    }
  }

  // Strict isolation: No cross-grade lookup fallback. If not in target grade, return NotFound.
  if (!foundUnit || !foundLesson) {
    return <NotFound />;
  }

  // Update lastVisitedLessonId and per-grade resume map on load
  React.useEffect(() => {
    if (foundLesson) {
      onSelectLesson(foundLesson, resolvedGrade, lessonId, true);
    }
  }, [foundLesson?.id, resolvedGrade, lessonId]);

  return (
    <LessonViewer
      unit={foundUnit}
      lesson={foundLesson}
      grade={resolvedGrade}
      onBackToDashboard={() => {
        if (resolvedGrade && foundUnit) {
          navigate(`/grade/${resolvedGrade}/unit/${foundUnit.id}`);
        } else if (resolvedGrade) {
          navigate(`/grade/${resolvedGrade}`);
        } else {
          navigate('/');
        }
      }}
      onSelectLesson={onSelectLesson}
      isCompleted={studentState.completedLessonIds.includes(foundLesson.id)}
      onToggleComplete={onToggleComplete}
      onAnswerExercise={onAnswerExercise}
    />
  );
}

function RouteLoadingFallback() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[45vh] p-8 text-center space-y-3">
      <div className="w-10 h-10 border-2 border-ink bg-yellow shadow-brutal-sm flex items-center justify-center">
        <Loader2 className="w-5 h-5 animate-spin text-cobalt" />
      </div>
      <p className="text-xs font-mono font-bold text-ink">جاري تحميل المحتوى التعليمي...</p>
    </div>
  );
}

function MainAppContent() {
  const { user, loading: authLoading, saveStudentToCloud, loadStudentFromCloud, submitExamResultToServer } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();


  // Student progress state
  const [studentState, setStudentState] = useState<StudentState>(loadStudentState);

  // Active Grade selection
  const [selectedGrade, setSelectedGrade] = useState<EducationalGrade>(() => {
    return studentState.selectedGrade || 'sixth-preparatory';
  });

  const currentUnits = getUnitsForGrade(selectedGrade);
  const currentGradeMeta = getGradeMeta(selectedGrade);

  // Profile Modal state
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  // Backward Compatibility: Translate old hash navigation to real React Router paths on initial load
  useEffect(() => {
    const hash = window.location.hash.replace('#', '');
    if (hash) {
      const hashMap: Record<string, string> = {
        dashboard: '/',
        subjects: '/subjects',
        review: '/review',
        mock: '/mock',
        exam: '/exam',
        literature: '/literature',
        essays: '/essays',
        verbs: '/verbs',
        vocab: '/vocab',
      };
      const targetPath = hashMap[hash];
      if (targetPath) {
        navigate(targetPath, { replace: true });
        window.history.replaceState(null, '', targetPath);
      }
    }
  }, [navigate]);


  // Sync with Firestore when user logs in
  const prevUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    let isCancelled = false;

    async function syncOnLogin() {
      if (
        user &&
        user.authProvider !== 'guest' &&
        user.authProvider !== 'student-profile' &&
        user.uid !== prevUserIdRef.current
      ) {
        prevUserIdRef.current = user.uid;
        const cloudData = await loadStudentFromCloud(user.uid);
        if (isCancelled) return;

        if (cloudData) {
          const currentLocal = loadStudentState();
          const merged: StudentState = {
            ...cloudData,
            name: cloudData.name || user.displayName || currentLocal.name,
            // XP and exam totals are server-owned; local browser values are never authoritative.
            xp: Number(cloudData.xp) || 0,
            completedLessonIds: Array.from(
              new Set([...(cloudData.completedLessonIds || []), ...(currentLocal.completedLessonIds || [])])
            ),
            bookmarkedQuestionIds: Array.from(
              new Set([...(cloudData.bookmarkedQuestionIds || []), ...(currentLocal.bookmarkedQuestionIds || [])])
            ),
            totalQuestionsAttempted: Number(cloudData.totalQuestionsAttempted) || 0,
            totalQuestionsCorrect: Number(cloudData.totalQuestionsCorrect) || 0,
            unlockedBadges: cloudData.unlockedBadges || [],
            selectedGrade: cloudData.selectedGrade || currentLocal.selectedGrade || selectedGrade,
            answeredExercises: {
              ...(cloudData.answeredExercises || {}),
              ...(currentLocal.answeredExercises || {}),
            },
          };

          if (cloudData.selectedGrade) {
            setSelectedGrade(cloudData.selectedGrade);
          }
          setStudentState(merged);
          saveStudentState(merged);
          await saveStudentToCloud(merged);
        } else {
          const currentLocal = loadStudentState();
          const initialCloudState: StudentState = {
            ...currentLocal,
            name: user.displayName || currentLocal.name,
          };
          setStudentState(initialCloudState);
          saveStudentState(initialCloudState);
          await saveStudentToCloud(initialCloudState);
        }
      } else if (!user) {
        prevUserIdRef.current = null;
      }
    }

    syncOnLogin();

    return () => {
      isCancelled = true;
    };
  }, [user]);

  // Synchronize studentState to cloud after state transitions (never during render)
  const isInitialMount = useRef(true);
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    if (user && user.authProvider !== 'guest' && user.authProvider !== 'student-profile') {
      saveStudentToCloud(studentState);
    }
  }, [studentState, user]);

  const handleSelectGrade = (newGrade: EducationalGrade) => {
    setSelectedGrade(newGrade);
    setStudentState((prev) => {
      const updated = { ...prev, selectedGrade: newGrade };
      saveStudentState(updated);
      return updated;
    });
  };

  const handleSelectLesson = (
    lesson: Lesson,
    grade?: EducationalGrade,
    customLessonIdKey?: string,
    skipNavigate?: boolean
  ) => {
    const effectiveGrade = grade || selectedGrade || 'sixth-preparatory';
    const lessonKey = customLessonIdKey || lesson.id;

    if (!skipNavigate) {
      navigate(`/lesson/${lesson.id}`);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    setStudentState((prev) => {
      const currentMap = prev.gradeLastVisitedLessonMap || {
        'third-intermediate': '3rd-u1-l1',
        'fourth-preparatory': '4th-u1-l1',
        'fifth-preparatory': '5th-u1-l1',
        'sixth-preparatory': 'u1-l1',
      };
      const updated = {
        ...prev,
        lastVisitedLessonId: lesson.id,
        gradeLastVisitedLessonMap: {
          ...currentMap,
          [effectiveGrade]: lessonKey,
        },
      };
      saveStudentState(updated);
      return updated;
    });
  };

  const handleSelectUnit = (unit: Unit) => {
    if (unit.lessons.length > 0) {
      handleSelectLesson(unit.lessons[0]);
    }
  };

  const handleToggleCompleteLesson = (lessonId: string) => {
    setStudentState((prev) => {
      const isAlreadyCompleted = prev.completedLessonIds.includes(lessonId);
      let updated: string[];
      let addedXp = 0;

      if (isAlreadyCompleted) {
        updated = prev.completedLessonIds.filter((id) => id !== lessonId);
      } else {
        updated = [...prev.completedLessonIds, lessonId];
        addedXp = 50;
        triggerCelebration();
      }

      const newBadges = [...prev.unlockedBadges];
      if (updated.length >= 1 && !newBadges.includes('first-step')) {
        newBadges.push('first-step');
      }
      if (updated.length >= 5 && !newBadges.includes('grammar-master')) {
        newBadges.push('grammar-master');
      }

      const nextState = {
        ...prev,
        completedLessonIds: updated,
        xp: Math.max(0, prev.xp + addedXp),
        unlockedBadges: newBadges,
      };

      saveStudentState(nextState);
      return nextState;
    });
  };

  const handleAnswerExercise = (exerciseId: string, isCorrect: boolean) => {
    setStudentState((prev) => {
      const wasAlreadyAnswered = prev.answeredExercises[exerciseId];
      if (wasAlreadyAnswered !== undefined) return prev;

      const addedXp = isCorrect ? 20 : 5;
      if (isCorrect) triggerCelebration();

      const totalAttempted = prev.totalQuestionsAttempted + 1;
      const totalCorrect = prev.totalQuestionsCorrect + (isCorrect ? 1 : 0);

      const newBadges = [...prev.unlockedBadges];
      if (totalAttempted >= 10 && !newBadges.includes('dedicated-scholar')) {
        newBadges.push('dedicated-scholar');
      }

      const nextState = {
        ...prev,
        xp: prev.xp + addedXp,
        answeredExercises: { ...prev.answeredExercises, [exerciseId]: isCorrect },
        totalQuestionsAttempted: totalAttempted,
        totalQuestionsCorrect: totalCorrect,
        unlockedBadges: newBadges,
      };

      saveStudentState(nextState);
      return nextState;
    });
  };

  const handleRecordQuestionAnswer = (questionId: string, isCorrect: boolean) => {
    setStudentState((prev) => {
      const nextState = {
        ...prev,
        xp: prev.xp + (isCorrect ? 25 : 5),
        totalQuestionsAttempted: prev.totalQuestionsAttempted + 1,
        totalQuestionsCorrect: prev.totalQuestionsCorrect + (isCorrect ? 1 : 0),
      };
      saveStudentState(nextState);
      return nextState;
    });
  };

  const handleRecordExamResult = async (
    record: ExamResultRecord,
    grade: EducationalGrade = selectedGrade
  ): Promise<void> => {
    const answers = Object.fromEntries(
      (record.answers || []).map((answer) => [answer.questionId, answer.studentAnswer])
    );
    if (Object.keys(answers).length === 0) {
      throw new Error("لا توجد إجابات قابلة للتحقق في هذه المحاولة.");
    }

    if (user?.authProvider === 'student-profile') {
      const correctCount = (record.answers || []).filter((answer) => answer.isCorrect).length;
      const totalQuestions = Math.max(record.answers?.length || 0, 1);
      const earnedXp = correctCount * 15;
      setStudentState((prev) => {
        const existingResults = prev.examResults || [];
        if (existingResults.some((item) => item.id === record.id)) {
          return prev;
        }
        const nextState: StudentState = {
          ...prev,
          xp: prev.xp + earnedXp,
          totalQuestionsCorrect: prev.totalQuestionsCorrect + correctCount,
          totalQuestionsAttempted: prev.totalQuestionsAttempted + totalQuestions,
          examResults: [record, ...existingResults].slice(0, 30),
        };
        saveStudentState(nextState);
        return nextState;
      });
      return;
    }

    const response = await submitExamResultToServer({
      examId: record.examId,
      grade,
      answers,
      timeSpentSeconds: Math.max(0, Math.floor(record.timeSpentSeconds || 0)),
      // Keep the same record ID on retries: the server deduplicates the award transactionally.
      idempotencyKey: record.id,
    });

    setStudentState((prev) => {
      const nextState: StudentState = {
        ...prev,
        xp: response.studentProgress.xp,
        totalQuestionsCorrect: response.studentProgress.totalQuestionsCorrect,
        totalQuestionsAttempted: response.studentProgress.totalQuestionsAttempted,
      };
      saveStudentState(nextState);
      return nextState;
    });
  };

  const handleUpdateStudentName = (newName: string) => {
    setStudentState((prev) => {
      const nextState = { ...prev, name: newName };
      saveStudentState(nextState);
      return nextState;
    });
  };

  const handleResetProgress = () => {
    setStudentState(INITIAL_STUDENT_STATE);
    saveStudentState(INITIAL_STUDENT_STATE);
  };

  // Explicit student entry using Name + School + Grade only.
  // No curriculum route is rendered until the student enters these details.
  if (authLoading) {
    return <RouteLoadingFallback />;
  }

  if (!user) {
    return (
      <AuthGate
        onSuccessfulAuth={(name, grade, schoolName) => {
          setSelectedGrade(grade);
          setStudentState((prev) => {
            const nextState: StudentState = {
              ...prev,
              name: name || prev.name,
              schoolName: schoolName || prev.schoolName,
              selectedGrade: grade,
            };
            saveStudentState(nextState);
            return nextState;
          });
          navigate('/', { replace: true });
        }}
      />
    );
  }

  return (
    <div
      className="min-h-screen w-full max-w-full min-w-0 bg-paper text-ink flex flex-col font-sans selection:bg-yellow selection:text-ink paper-canvas"
      dir="rtl"
    >
      <Navbar
        studentState={studentState}
        selectedGrade={selectedGrade}
        onSelectGrade={handleSelectGrade}
        onOpenProfile={() => setIsProfileOpen(true)}
        onOpenAuth={() => setIsProfileOpen(true)}
      />


      <main className="flex-1 w-full mx-auto px-3 sm:px-6 lg:px-10 xl:px-12 py-6">
        <React.Suspense fallback={<RouteLoadingFallback />}>
          <Routes>
          {/* Optional account route: curriculum browsing is available without sign-in. */}
          <Route
            path="/login"
            element={
              user ? (
                <Navigate to="/" replace />
              ) : (
                <AuthGate
                  onSuccessfulAuth={(name, grade) => {
                    if (name) handleUpdateStudentName(name);
                    if (grade) handleSelectGrade(grade);
                    navigate("/", { replace: true });
                  }}
                />
              )
            }
          />

          {/* Dedicated Grade Selection Portal */}
          <Route
            path="/grades"
            element={
              <GradesPortal
                studentState={studentState}
                onSelectGrade={handleSelectGrade}
              />
            }
          />

          {/* Root / Default Grade Selection Portal */}
          <Route
            path="/"
            element={
              <GradesPortal
                studentState={studentState}
                onSelectGrade={handleSelectGrade}
              />
            }
          />
          <Route
            path="/subjects"
            element={
              <GradePageView
                studentState={studentState}
                onSelectGrade={handleSelectGrade}
                onSelectUnit={handleSelectUnit}
                onSelectLesson={handleSelectLesson}
                onNavigateTab={(tab) => navigate(`/${tab}`)}
              />
            }
          />

          {/* Grade Dashboard for specific grade */}
          <Route
            path="/grade/:gradeId"
            element={
              <GradePageView
                studentState={studentState}
                onSelectGrade={handleSelectGrade}
                onSelectUnit={handleSelectUnit}
                onSelectLesson={handleSelectLesson}
                onNavigateTab={(tab) => navigate(`/${tab}`)}
              />
            }
          />

          {/* Dedicated textbook passages library for the selected grade */}
          <Route
            path="/grade/:gradeId/passages"
            element={
              <GradeBookPassagesPage
                studentState={studentState}
                onSelectGrade={handleSelectGrade}
              />
            }
          />

          {/* Dedicated Unit Dashboard */}
          <Route
            path="/grade/:gradeId/unit/:unitId"
            element={
              <UnitDashboardView
                studentState={studentState}
                onSelectLesson={handleSelectLesson}
                onToggleCompleteLesson={handleToggleCompleteLesson}
              />
            }
          />

          {/* Hierarchical Lesson View */}
          <Route
            path="/grade/:gradeId/unit/:unitId/lesson/:lessonId"
            element={
              <LessonRouteWrapper
                currentUnits={currentUnits}
                studentState={studentState}
                onSelectLesson={handleSelectLesson}
                onToggleComplete={handleToggleCompleteLesson}
                onAnswerExercise={handleAnswerExercise}
              />
            }
          />

          {/* Hierarchical Subject Detail View */}
          <Route
            path="/grade/:gradeId/subject/:subjectId"
            element={
              <SubjectDetailRouteWrapper
                studentState={studentState}
                onSelectLesson={handleSelectLesson}
              />
            }
          />

          {/* Backward-compatible Subject Detail View (English) */}
          <Route
            path="/subject/:subjectId"
            element={
              <SubjectDetailRouteWrapper
                studentState={studentState}
                onSelectLesson={handleSelectLesson}
              />
            }
          />

          {/* Backward-compatible Specific Lesson View */}
          <Route
            path="/lesson/:lessonId"
            element={
              <LessonRouteWrapper
                currentUnits={currentUnits}
                studentState={studentState}
                onSelectLesson={handleSelectLesson}
                onToggleComplete={handleToggleCompleteLesson}
                onAnswerExercise={handleAnswerExercise}
              />
            }
          />

          {/* Grade-Scoped Study Sections */}
          <Route
            path="/grade/:gradeId/review"
            element={
              <ScopedSectionWrapper
                section="review"
                studentState={studentState}
                onRecordAnswer={handleRecordQuestionAnswer}
                onSelectLesson={handleSelectLesson}
              />
            }
          />
          <Route
            path="/grade/:gradeId/exam"
            element={
              <ScopedSectionWrapper
                section="exam"
                studentState={studentState}
                onRecordAnswer={handleRecordQuestionAnswer}
                onRecordResult={handleRecordExamResult}
                onSelectLesson={handleSelectLesson}
              />
            }
          />
          <Route
            path="/grade/:gradeId/mock"
            element={
              <ScopedSectionWrapper
                section="mock"
                studentState={studentState}
                onRecordAnswer={handleRecordQuestionAnswer}
                onSelectLesson={handleSelectLesson}
              />
            }
          />
          <Route
            path="/grade/:gradeId/literature"
            element={
              <ScopedSectionWrapper
                section="literature"
                studentState={studentState}
                onRecordAnswer={handleRecordQuestionAnswer}
                onSelectLesson={handleSelectLesson}
              />
            }
          />
          <Route
            path="/grade/:gradeId/essays"
            element={
              <ScopedSectionWrapper
                section="essays"
                studentState={studentState}
                onRecordAnswer={handleRecordQuestionAnswer}
                onSelectLesson={handleSelectLesson}
              />
            }
          />
          <Route
            path="/grade/:gradeId/verbs"
            element={
              <ScopedSectionWrapper
                section="verbs"
                studentState={studentState}
                onRecordAnswer={handleRecordQuestionAnswer}
                onSelectLesson={handleSelectLesson}
              />
            }
          />
          <Route
            path="/grade/:gradeId/vocab"
            element={
              <ScopedSectionWrapper
                section="vocab"
                studentState={studentState}
                onRecordAnswer={handleRecordQuestionAnswer}
                onSelectLesson={handleSelectLesson}
              />
            }
          />

          {/* Dedicated Study Sections */}
          <Route
            path="/review"
            element={
              <SmartReviewSection
                studentState={studentState}
                currentUnits={currentUnits}
                onSelectLesson={handleSelectLesson}
                onNavigateToTab={(tab) => navigate(`/${tab}`)}
                selectedGrade={selectedGrade}
                onSelectGrade={handleSelectGrade}
              />
            }
          />
          <Route
            path="/exam"
            element={
              <ExamEngine
                onRecordResult={(record) => handleRecordExamResult(record, selectedGrade)}
                grade={selectedGrade}
                onSelectGrade={handleSelectGrade}
              />
            }
          />
          <Route
            path="/mock"
            element={
              <MinisterialMockSimulator
                studentName={studentState.name}
                onClose={() => navigate('/')}
                grade={selectedGrade}
                onSelectGrade={handleSelectGrade}
              />
            }
          />
          <Route path="/literature" element={<LiteratureSection grade={selectedGrade} onSelectGrade={handleSelectGrade} />} />
          <Route path="/essays" element={<EssaysSection grade={selectedGrade} onSelectGrade={handleSelectGrade} />} />
          <Route
            path="/verbs"
            element={
              <IrregularVerbsLab
                grade={selectedGrade}
                onSelectGrade={handleSelectGrade}
                onRecordAnswer={(isCorrect) => handleRecordQuestionAnswer('verb', isCorrect)}
              />
            }
          />
          <Route
            path="/vocab"
            element={
              <VisualVocabAtlas
                grade={selectedGrade}
                onSelectGrade={handleSelectGrade}
              />
            }
          />
          <Route path="/curriculum" element={<Navigate to="/" replace />} />
          <Route path="/malzama" element={<Navigate to="/" replace />} />

          {/* 404 Catch-All */}
          <Route path="*" element={<NotFound />} />
        </Routes>
        </React.Suspense>
      </main>

      {isProfileOpen && (
        <StudentProfileModal
          isOpen={isProfileOpen}
          onClose={() => setIsProfileOpen(false)}
          studentState={studentState}
          onUpdateName={handleUpdateStudentName}
          onResetProgress={handleResetProgress}
          onOpenAuth={() => navigate('/login')}
          onSelectGrade={handleSelectGrade}
        />
      )}


      {/* Swiss Editorial Footer */}
      <footer className="mt-auto border-t-2 border-ink bg-surface text-ink">
        <div className="w-full mx-auto px-4 sm:px-6 lg:px-10 xl:px-12 py-6 sm:py-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 pb-5 border-b border-ink/15">
            <div className="flex items-center gap-3.5 min-w-0">
              <MentorPortrait size="sm" accent="yellow" />
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-baseline gap-2">
                  <span dir="ltr" className="font-display text-lg font-black tracking-[0.05em] text-ink">
                    ORBIT
                  </span>
                  <span className="text-sm font-black text-cobalt">أوربت</span>
                  <span dir="ltr" className="text-[11px] font-mono text-muted-gray">
                    Explore. Learn. Achieve.
                  </span>
                </div>
                <p className="text-xs font-bold text-muted-gray">
                  إعداد وإشراف الأستاذ مصطفى تركي
                </p>
              </div>
            </div>

            <MentorSocialLinks variant="footer" />
          </div>

          <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted-gray">
            <p className="font-bold text-ink text-center sm:text-right">
              جمهورية العراق - البصرة - الزبير
            </p>
            <p className="font-bold text-muted-gray text-center sm:text-left">
              © 2026 جميع الحقوق محفوظة للأستاذ مصطفى تركي — منصة ORBIT (أوربت)
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <MainAppContent />
      </AuthProvider>
      <Analytics />
    </BrowserRouter>
  );
}
