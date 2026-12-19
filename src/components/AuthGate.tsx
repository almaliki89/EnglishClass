import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  GraduationCap,
  UserRound,
  School,
  BookOpen,
  ShieldCheck,
  AlertCircle,
  Loader2,
  Sparkles,
  ArrowLeft,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { MentorPortrait } from './common/MentorPortrait';
import { EducationalGrade } from '../types';
import { ALL_GRADES_META, ORDERED_GRADES } from '../data/gradeContentResolver';

interface AuthGateProps {
  onSuccessfulAuth?: (name: string, grade: EducationalGrade, schoolName: string) => void;
}

export const AuthGate: React.FC<AuthGateProps> = ({ onSuccessfulAuth }) => {
  const { registerStudent, lastProfile, continueAsLastStudent, clearLastStudent } = useAuth();

  const [fullName, setFullName] = useState('');
  const [schoolName, setSchoolName] = useState('');
  const [selectedGrade, setSelectedGrade] = useState<EducationalGrade>('sixth-preparatory');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleContinueAsLast = async () => {
    setError(null);
    setLoading(true);
    try {
      const session = await continueAsLastStudent();
      onSuccessfulAuth?.(
        session.displayName,
        session.selectedGrade || 'sixth-preparatory',
        session.schoolName || ''
      );
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : 'تعذر استعادة بيانات الطالب. يرجى إدخال البيانات من جديد.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const cleanName = fullName.trim().replace(/\s+/g, ' ');
      const cleanSchool = schoolName.trim().replace(/\s+/g, ' ');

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

      const session = await registerStudent({
        name: cleanName,
        schoolName: cleanSchool,
        selectedGrade,
      });

      onSuccessfulAuth?.(
        session.displayName,
        session.selectedGrade || selectedGrade,
        session.schoolName || cleanSchool
      );
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : 'تعذر حفظ بيانات الطالب. يرجى المحاولة مرة أخرى.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-paper text-ink flex items-center justify-center p-4 sm:p-6" dir="rtl">
      <div className="fixed inset-0 pointer-events-none opacity-[0.025] select-none text-[120px] sm:text-[180px] font-black leading-none font-mono flex items-center justify-center overflow-hidden">
        ORBIT
      </div>

      <div className="relative z-10 mx-auto w-full max-w-[1040px] grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section className="lg:col-span-5 bg-surface border-4 border-ink p-6 sm:p-8 shadow-brutal-hero flex flex-col justify-between gap-6">
          <div className="space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-yellow border-2 border-ink text-xs font-black shadow-brutal-sm">
              <GraduationCap className="w-4 h-4 text-cobalt" />
              <span className="font-mono">ORBIT · STUDENT PORTAL</span>
            </div>
            <div>
              <h1 id="auth-brand-heading" className="text-4xl sm:text-5xl font-black tracking-tight leading-tight">
                <span dir="ltr" className="inline-block">ORBIT</span>
                <span className="mr-2 text-cobalt">أوربت</span>
                <span className="block mt-2 bg-cobalt text-surface px-2 py-1 text-2xl sm:text-3xl w-fit -rotate-1">
                  تعلّم اللغة الإنكليزية
                </span>
              </h1>
              <div className="flex items-center gap-3 mt-5 rounded border-2 border-ink bg-paper p-3 shadow-brutal-sm">
                <MentorPortrait size="sm" accent="yellow" withGeometricBackdrop priority />
                <p className="text-xs sm:text-sm font-bold leading-relaxed">
                  إشراف وإعداد <span className="underline decoration-coral decoration-4">الأستاذ مصطفى تركي</span> · منصة متخصصة بمنهاج اللغة الإنكليزية العراقي والتحضير للامتحانات الوزارية.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 bg-paper border-2 border-ink shadow-brutal-callout">
              <div className="font-black text-cobalt text-lg">04</div>
              <div className="text-xs font-black">مراحل دراسية</div>
              <p className="text-[10px] text-ink/65 mt-1">من الثالث المتوسط إلى السادس الإعدادي</p>
            </div>
            <div className="p-3 bg-lavender border-2 border-ink shadow-brutal-callout">
              <div className="font-black text-cobalt text-lg">100</div>
              <div className="text-xs font-black">محاكاة وزارية</div>
              <p className="text-[10px] text-ink/65 mt-1">تدريب على نمط الدفتر الامتحاني</p>
            </div>
          </div>

          <div className="p-3.5 bg-yellow/30 border-2 border-ink flex items-start gap-2.5">
            <ShieldCheck className="w-5 h-5 text-cobalt shrink-0 mt-0.5" />
            <p className="text-xs font-bold leading-relaxed">
              دخول سريع ومباشر باستخدام اسم الطالب والمدرسة والصف الدراسي فقط، دون الحاجة لحساب أو كلمة مرور.
            </p>
          </div>

          <div className="pt-2 border-t-2 border-ink flex items-center justify-between text-[10px] font-mono text-ink/60">
            <span>IRAQ CURRICULUM EDITION</span>
            <span>2026 / 2027</span>
          </div>
        </section>

        <section className="lg:col-span-7 bg-surface border-4 border-ink p-6 sm:p-8 shadow-brutal-hero flex flex-col justify-center">
          <div className="mb-5">
            <h2 className="text-xl sm:text-2xl font-black">تسجيل الطالب في ORBIT</h2>
            <p className="text-xs sm:text-sm font-bold text-ink/65 mt-1.5">
              أدخل اسمك ومدرستك واختر صفك الدراسي للبدء مباشرة. يُحفظ تقدمك على هذا الجهاز.
            </p>
          </div>

          {lastProfile && (
            <div
              id="quick-return-card"
              className="mb-5 p-4 bg-yellow/35 border-2 border-ink shadow-brutal-callout space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-black text-cobalt">العودة السريعة</p>
                  <p className="text-base font-black text-ink break-words mt-0.5">
                    {lastProfile.displayName}
                  </p>
                  <p className="text-xs font-bold text-ink/75 mt-0.5">
                    {lastProfile.schoolName} · {ALL_GRADES_META[lastProfile.selectedGrade || 'sixth-preparatory'].nameAr}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={clearLastStudent}
                  aria-label="حذف البيانات المحفوظة"
                  title="حذف البيانات المحفوظة"
                  className="p-2 bg-surface hover:bg-coral border-2 border-ink text-ink shrink-0 cursor-pointer transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <button
                type="button"
                id="quick-continue-btn"
                disabled={loading}
                onClick={handleContinueAsLast}
                className="w-full py-3 bg-cobalt hover:bg-cobalt-hover text-surface font-black text-sm border-2 border-ink shadow-brutal-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
              >
                <span>المتابعة كـ {lastProfile.displayName}</span>
                <ArrowLeft className="w-4 h-4 shrink-0" />
              </button>
              <div className="flex items-center gap-3 pt-1">
                <div className="h-px bg-ink/30 flex-1" />
                <span className="text-[11px] font-black text-ink/65">أو الدخول كطالب جديد</span>
                <div className="h-px bg-ink/30 flex-1" />
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="student-full-name" className="block text-xs font-black mb-1.5">
                اسم الطالب
              </label>
              <div className="relative">
                <UserRound className="absolute right-3 top-3.5 w-4 h-4 text-ink/45" />
                <input
                  id="student-full-name"
                  type="text"
                  autoComplete="name"
                  required
                  minLength={2}
                  maxLength={100}
                  disabled={loading}
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  placeholder="مثال: علي حيدر جاسم"
                  className="w-full pr-10 pl-3 py-3 bg-paper border-2 border-ink text-sm font-bold focus:outline-hidden focus:bg-surface disabled:opacity-60"
                />
              </div>
            </div>

            <div>
              <label htmlFor="student-school" className="block text-xs font-black mb-1.5">
                المدرسة
              </label>
              <div className="relative">
                <School className="absolute right-3 top-3.5 w-4 h-4 text-ink/45" />
                <input
                  id="student-school"
                  type="text"
                  autoComplete="organization"
                  required
                  minLength={2}
                  maxLength={160}
                  disabled={loading}
                  value={schoolName}
                  onChange={(event) => setSchoolName(event.target.value)}
                  placeholder="مثال: إعدادية البصرة للبنين"
                  className="w-full pr-10 pl-3 py-3 bg-paper border-2 border-ink text-sm font-bold focus:outline-hidden focus:bg-surface disabled:opacity-60"
                />
              </div>
            </div>

            <div>
              <label htmlFor="student-grade" className="block text-xs font-black mb-1.5">
                الصف الدراسي
              </label>
              <div className="relative">
                <BookOpen className="absolute right-3 top-3.5 w-4 h-4 text-ink/45 pointer-events-none" />
                <select
                  id="student-grade"
                  required
                  disabled={loading}
                  value={selectedGrade}
                  onChange={(event) => setSelectedGrade(event.target.value as EducationalGrade)}
                  className="w-full pr-10 pl-3 py-3 bg-paper border-2 border-ink text-sm font-bold focus:outline-hidden focus:bg-surface disabled:opacity-60"
                >
                  {ORDERED_GRADES.map((gradeId) => (
                    <option key={gradeId} value={gradeId}>
                      {ALL_GRADES_META[gradeId].nameAr}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {error && (
              <motion.div
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                role="alert"
                className="p-3 bg-answer-review-bg border-2 border-semantic-error flex items-start gap-2 text-xs font-bold"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-semantic-error" />
                <span>{error}</span>
              </motion.div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-cobalt hover:bg-cobalt-hover text-surface font-black text-sm border-2 border-ink shadow-brutal-action flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer mt-2"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-yellow" />
                  <span>تسجيل الدخول وبدء الدراسة</span>
                </>
              )}
            </button>
          </form>

          <div className="mt-6 pt-3 border-t-2 border-ink text-center">
            <p className="text-[11px] font-mono text-ink/65">ORBIT — أوربت • بوابة الطلبة 2026/2027</p>
          </div>
        </section>
      </div>
    </div>
  );
};
