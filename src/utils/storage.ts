import { StudentState, Badge } from '../types';
import confetti from 'canvas-confetti';

const STORAGE_KEY = 'iraqi_english_student_state_v3';

export const INITIAL_BADGES: Badge[] = [
  {
    id: 'first-step',
    title: 'الخطوة الأولى 🚀',
    description: 'إكمال أول درس بنجاح في المنصة',
    iconName: 'Award',
    unlocked: false,
    progress: 0,
    maxProgress: 1
  },
  {
    id: 'grammar-master',
    title: 'فارس القواعد ⚡',
    description: 'إكمال 5 دروس قواعد وزارية',
    iconName: 'Zap',
    unlocked: false,
    progress: 0,
    maxProgress: 5
  },
  {
    id: 'quiz-ace',
    title: 'صياد المئة 🎯',
    description: 'الإجابة الصحيحة على 10 أسئلة وزارية',
    iconName: 'CheckCircle2',
    unlocked: false,
    progress: 0,
    maxProgress: 10
  },
  {
    id: 'literature-scholar',
    title: 'أديب السادس 📖',
    description: 'مراجعة قسمي الأدب (Pride & Prejudice و As You Like It)',
    iconName: 'BookOpen',
    unlocked: false,
    progress: 0,
    maxProgress: 2
  },
  {
    id: 'verbs-champion',
    title: 'ملك الأفعال الشاذة 🏆',
    description: 'إتقان تدريبات مختبر الأفعال الشاذة',
    iconName: 'Trophy',
    unlocked: false,
    progress: 0,
    maxProgress: 20
  },
  {
    id: 'exam-master',
    title: 'فارس الوزاريات 🎯',
    description: 'إكمال امتحان وزاري شامل بنتيجة 85% فما فوق',
    iconName: 'Award',
    unlocked: false,
    progress: 0,
    maxProgress: 1
  },
  {
    id: 'exam-veteran',
    title: 'مخضرم الوزاريات 🏛️',
    description: 'خوض 3 امتحانات وزارية شاملة بنجاح',
    iconName: 'Shield',
    unlocked: false,
    progress: 0,
    maxProgress: 3
  }
];

export const INITIAL_STUDENT_STATE: StudentState = {
  name: 'طالب العراق المتفوق',
  xp: 0,
  selectedGrade: 'sixth-preparatory',
  completedLessonIds: [],
  bookmarkedQuestionIds: [],
  answeredExercises: {},
  totalQuestionsAttempted: 0,
  totalQuestionsCorrect: 0,
  streakDays: 1,
  lastActiveDate: new Date().toISOString().split('T')[0],
  lastVisitedLessonId: '1-1',
  gradeLastVisitedLessonMap: {
    'third-intermediate': 'lesson-3-1',
    'fourth-preparatory': 'lesson-4-1',
    'fifth-preparatory': 'lesson-5-1',
    'sixth-preparatory': '1-1'
  },
  unlockedBadges: [],
  notes: [],
  bookmarks: []
};

const VALID_GRADES = [
  'third-intermediate',
  'fourth-preparatory',
  'fifth-preparatory',
  'sixth-preparatory',
] as const;

export function loadStudentState(): StudentState {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (data) {
      const parsed = JSON.parse(data);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return INITIAL_STUDENT_STATE;
      }

      const today = new Date().toISOString().split('T')[0];
      let streakDays = typeof parsed.streakDays === 'number' && Number.isFinite(parsed.streakDays)
        ? Math.max(1, parsed.streakDays)
        : 1;
      let lastActiveDate = typeof parsed.lastActiveDate === 'string' && parsed.lastActiveDate
        ? parsed.lastActiveDate
        : today;

      // Calculate daily streak accurately
      if (lastActiveDate !== today) {
        const last = new Date(lastActiveDate);
        const current = new Date(today);
        if (!Number.isNaN(last.getTime())) {
          const diffDays = Math.round((current.getTime() - last.getTime()) / (1000 * 3600 * 24));
          if (diffDays === 1) {
            streakDays += 1;
          } else if (diffDays > 1) {
            streakDays = 1;
          }
        }
        lastActiveDate = today;
      }

      const selectedGrade = VALID_GRADES.includes(parsed.selectedGrade)
        ? parsed.selectedGrade
        : INITIAL_STUDENT_STATE.selectedGrade;

      return {
        ...INITIAL_STUDENT_STATE,
        ...parsed,
        name: typeof parsed.name === 'string' && parsed.name.trim()
          ? parsed.name
          : INITIAL_STUDENT_STATE.name,
        schoolName: typeof parsed.schoolName === 'string' ? parsed.schoolName : undefined,
        selectedGrade,
        xp: typeof parsed.xp === 'number' && Number.isFinite(parsed.xp) ? Math.max(0, parsed.xp) : 0,
        streakDays,
        lastActiveDate,
        totalQuestionsAttempted:
          typeof parsed.totalQuestionsAttempted === 'number' && Number.isFinite(parsed.totalQuestionsAttempted)
            ? Math.max(0, parsed.totalQuestionsAttempted)
            : 0,
        totalQuestionsCorrect:
          typeof parsed.totalQuestionsCorrect === 'number' && Number.isFinite(parsed.totalQuestionsCorrect)
            ? Math.max(0, parsed.totalQuestionsCorrect)
            : 0,
        completedLessonIds: Array.isArray(parsed.completedLessonIds) ? parsed.completedLessonIds : [],
        bookmarkedQuestionIds: Array.isArray(parsed.bookmarkedQuestionIds) ? parsed.bookmarkedQuestionIds : [],
        unlockedBadges: Array.isArray(parsed.unlockedBadges) ? parsed.unlockedBadges : [],
        answeredExercises:
          parsed.answeredExercises && typeof parsed.answeredExercises === 'object' && !Array.isArray(parsed.answeredExercises)
            ? parsed.answeredExercises
            : {},
        notes: Array.isArray(parsed.notes) ? parsed.notes : [],
        bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
        examResults: Array.isArray(parsed.examResults) ? parsed.examResults : [],
        gradeLastVisitedLessonMap: {
          ...INITIAL_STUDENT_STATE.gradeLastVisitedLessonMap,
          ...(parsed.gradeLastVisitedLessonMap && typeof parsed.gradeLastVisitedLessonMap === 'object'
            ? parsed.gradeLastVisitedLessonMap
            : {}),
        },
      };
    }
  } catch (e) {
    console.error("Failed to load student state from localStorage", e);
  }
  return INITIAL_STUDENT_STATE;
}

export function saveStudentState(state: StudentState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.error("Failed to save student state to localStorage", e);
  }
}

export function triggerCelebration() {
  try {
    confetti({
      particleCount: 80,
      spread: 70,
      origin: { y: 0.6 }
    });
  } catch (e) {
    // Canvas confetti might fail if canvas is blocked
  }
}
