import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  User as UserIcon,
  School,
  BookOpen,
  Sparkles,
  ShieldCheck,
  AlertCircle,
  Loader2,
  GraduationCap,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { EducationalGrade } from '../types';
import { ALL_GRADES_META, ORDERED_GRADES } from '../data/gradeContentResolver';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthSuccess?: (studentName: string, grade?: EducationalGrade, schoolName?: string) => void;
}

export function AuthModal({ isOpen, onClose, onAuthSuccess }: AuthModalProps) {
  const { registerStudent } = useAuth();

  const [name, setName] = useState('');
  const [schoolName, setSchoolName] = useState('');
  const [selectedGrade, setSelectedGrade] = useState<EducationalGrade>('sixth-preparatory');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const session = await registerStudent({
        name,
        schoolName,
        selectedGrade,
      });
      onAuthSuccess?.(session.displayName, session.selectedGrade, session.schoolName);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'حدث خطأ أثناء حفظ بيانات الطالب');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/60 overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className="relative w-full max-w-md bg-surface rounded-[6px] shadow-brutal-modal border-3 border-ink overflow-hidden"
          dir="rtl"
        >
          <div className="bg-cobalt border-b-2 border-ink p-6 text-surface relative">
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق نافذة تسجيل الطالب"
              className="absolute left-4 top-4 w-8 h-8 rounded-[4px] bg-surface text-ink border-2 border-ink hover:bg-yellow flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-[4px] bg-yellow border-2 border-ink flex items-center justify-center shrink-0">
                <GraduationCap className="w-5 h-5 text-ink" />
              </div>
              <div>
                <h3 className="text-xl font-black text-surface">تسجيل بيانات الطالب</h3>
                <p className="text-xs text-surface/90 font-medium">
                  الاسم والمدرسة والصف الدراسي فقط
                </p>
              </div>
            </div>
          </div>

          <div className="p-6">
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                role="alert"
                className="mb-4 p-3 rounded-[4px] bg-answer-review-bg border-2 border-semantic-error flex items-start gap-2 text-semantic-error text-xs font-bold"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-semantic-error" />
                <span>{error}</span>
              </motion.div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-ink mb-1">اسم الطالب</label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-muted-gray absolute right-3 top-3.5" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="مثال: علي محمد حسن"
                    required
                    minLength={2}
                    maxLength={100}
                    className="w-full pr-10 pl-3 py-2.5 bg-paper border-2 border-ink rounded-[4px] text-sm text-ink focus:outline-hidden focus:bg-surface transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-ink mb-1">المدرسة</label>
                <div className="relative">
                  <School className="w-4 h-4 text-muted-gray absolute right-3 top-3.5" />
                  <input
                    type="text"
                    value={schoolName}
                    onChange={(e) => setSchoolName(e.target.value)}
                    placeholder="مثال: إعدادية البصرة للبنين"
                    required
                    minLength={2}
                    maxLength={160}
                    className="w-full pr-10 pl-3 py-2.5 bg-paper border-2 border-ink rounded-[4px] text-sm text-ink focus:outline-hidden focus:bg-surface transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-ink mb-1">الصف الدراسي</label>
                <div className="relative">
                  <BookOpen className="w-4 h-4 text-muted-gray absolute right-3 top-3.5 pointer-events-none" />
                  <select
                    value={selectedGrade}
                    onChange={(e) => setSelectedGrade(e.target.value as EducationalGrade)}
                    required
                    className="w-full pr-10 pl-3 py-2.5 bg-paper border-2 border-ink rounded-[4px] text-sm text-ink focus:outline-hidden focus:bg-surface transition-all"
                  >
                    {ORDERED_GRADES.map((gradeId) => (
                      <option key={gradeId} value={gradeId}>
                        {ALL_GRADES_META[gradeId].nameAr}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-cobalt hover:bg-cobalt-hover text-surface font-black text-sm rounded-[4px] border-2 border-ink shadow-brutal-callout flex items-center justify-center gap-2 transition-all mt-4 disabled:opacity-50 cursor-pointer"
              >
                {loading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-yellow" />
                    <span>حفظ البيانات وبدء الدراسة</span>
                  </>
                )}
              </button>
            </form>

            <div className="mt-5 p-3 rounded-[6px] bg-blue-mist border-2 border-ink flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-cobalt shrink-0" />
              <p className="text-[11px] text-ink font-bold leading-relaxed">
                تُحفظ بياناتك وتقدمك الدراسي محلياً داخل هذا المتصفح دون الحاجة لكلمة مرور.
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
