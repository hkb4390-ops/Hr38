import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock,
  FileText,
  Flag,
  LayoutGrid,
  Loader2,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Trophy,
  Unlock,
  X,
  XCircle,
} from 'lucide-react';
import {
  SavedTestAttempt,
  TestSeriesExam,
  TestSeriesItem,
  TestSeriesPdfItem,
  TestSeriesQuestion,
  TestSeriesSubject,
  TestSeriesTestItem,
  fetchTestQuestions,
  fetchTestSeriesExams,
  fetchTestSeriesList,
  fetchTestSeriesSubjects,
  fetchTestSeriesTitles,
  getSavedTestAttempts,
  saveTestAttempt,
} from '../lib/dishaApi';

interface TestSeriesSectionProps {
  appId: string;
  appName: string;
  onOpenPdf: (title: string, url: string) => void;
  onNotify?: (msg: string) => void;
}

type Stage = 'series' | 'subjects' | 'titles' | 'runner' | 'result';
type TitlesTab = 'tests' | 'pdfs' | 'subjective';

function formatClock(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const rem = safe % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export const TestSeriesSection: React.FC<TestSeriesSectionProps> = ({
  appId,
  appName,
  onOpenPdf,
  onNotify,
}) => {
  const [stage, setStage] = useState<Stage>('series');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [seriesList, setSeriesList] = useState<TestSeriesItem[]>([]);
  const [exams, setExams] = useState<TestSeriesExam[]>([]);
  const [selectedExam, setSelectedExam] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [activeSeries, setActiveSeries] = useState<TestSeriesItem | null>(null);
  const [subjects, setSubjects] = useState<TestSeriesSubject[]>([]);
  const [activeSubject, setActiveSubject] = useState<TestSeriesSubject | null>(null);
  const [autoSkippedSubject, setAutoSkippedSubject] = useState<boolean>(false);

  const [tests, setTests] = useState<TestSeriesTestItem[]>([]);
  const [pdfs, setPdfs] = useState<TestSeriesPdfItem[]>([]);
  const [subjective, setSubjective] = useState<TestSeriesPdfItem[]>([]);
  const [titlesTab, setTitlesTab] = useState<TitlesTab>('tests');
  const [titlesSearch, setTitlesSearch] = useState<string>('');

  const [attemptsMap, setAttemptsMap] = useState<Record<string, SavedTestAttempt>>(() =>
    getSavedTestAttempts(appId)
  );

  const [activeTest, setActiveTest] = useState<TestSeriesTestItem | null>(null);
  const [questions, setQuestions] = useState<TestSeriesQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [markedSet, setMarkedSet] = useState<Record<number, boolean>>({});
  const [remainingSec, setRemainingSec] = useState<number>(0);
  const [totalDurationSec, setTotalDurationSec] = useState<number>(0);
  const [paused, setPaused] = useState<boolean>(false);
  const [showPalette, setShowPalette] = useState<boolean>(false);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState<boolean>(false);
  const [loadingQuestions, setLoadingQuestions] = useState<boolean>(false);

  const [lastResult, setLastResult] = useState<SavedTestAttempt | null>(null);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'correct' | 'wrong' | 'skipped'>('all');

  const submitLockRef = useRef(false);

  const loadSeriesCatalog = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [list, examItems] = await Promise.all([
        fetchTestSeriesList(''),
        fetchTestSeriesExams().catch(() => []),
      ]);
      setSeriesList(list);
      setExams(examItems);
    } catch (err: any) {
      setError(err?.message || 'Unable to load test series right now.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setAttemptsMap(getSavedTestAttempts(appId));
    setStage('series');
    setActiveSeries(null);
    setActiveSubject(null);
    setActiveTest(null);
    setQuestions([]);
    setSelectedExam('All');
    setSearchQuery('');
    loadSeriesCatalog();
  }, [appId, loadSeriesCatalog]);

  const computeAndFinishTest = useCallback(
    (autoSubmitted = false) => {
      if (submitLockRef.current || !activeTest || !activeSeries || !activeSubject) return;
      submitLockRef.current = true;
      setShowSubmitConfirm(false);
      setShowPalette(false);

      let correct = 0;
      let wrong = 0;
      let skipped = 0;
      let score = 0;
      let totalMarks = 0;

      questions.forEach((q, idx) => {
        const pos = q.positiveMarks || activeTest.positiveMarks || 1;
        const neg = q.negativeMarks ?? activeTest.negativeMarks ?? 0;
        totalMarks += pos;
        const chosen = answers[idx];
        if (chosen === undefined || chosen === null) {
          skipped += 1;
        } else if (q.answer > 0 && chosen === q.answer) {
          correct += 1;
          score += pos;
        } else if (q.answer > 0) {
          wrong += 1;
          score -= neg;
        } else {
          skipped += 1;
        }
      });

      const attempted = correct + wrong;
      const accuracy = attempted > 0 ? Math.round((correct / attempted) * 100) : 0;
      const timeTakenSec = Math.max(0, totalDurationSec - remainingSec);

      const attempt: SavedTestAttempt = {
        testId: activeTest.id,
        testSeriesId: activeSeries.id,
        subjectId: activeSubject.id,
        title: activeTest.title,
        score: Math.round(score * 100) / 100,
        totalMarks: Math.round(totalMarks * 100) / 100,
        correct,
        wrong,
        skipped,
        totalQuestions: questions.length,
        accuracy,
        timeTakenSec,
        attemptedAt: new Date().toISOString(),
      };

      const nextMap = saveTestAttempt(appId, attempt);
      setAttemptsMap(nextMap);
      setLastResult(attempt);
      setReviewFilter('all');
      setStage('result');
      if (autoSubmitted && onNotify) {
        onNotify('Time up! Test auto-submitted.');
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [
      activeTest,
      activeSeries,
      activeSubject,
      questions,
      answers,
      totalDurationSec,
      remainingSec,
      appId,
      onNotify,
    ]
  );

  useEffect(() => {
    if (stage !== 'runner' || paused || remainingSec <= 0) return;
    const timer = window.setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          setTimeout(() => computeAndFinishTest(true), 0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [stage, paused, remainingSec, computeAndFinishTest]);

  const openTitlesForSubject = useCallback(
    async (series: TestSeriesItem, subject: TestSeriesSubject, skippedSubj: boolean) => {
      setActiveSeries(series);
      setActiveSubject(subject);
      setAutoSkippedSubject(skippedSubj);
      setTitlesSearch('');
      setLoading(true);
      setError(null);
      setStage('titles');
      try {
        const res = await fetchTestSeriesTitles(series.id, subject.id);
        setTests(res.tests);
        setPdfs(res.pdfs);
        setSubjective(res.subjective);
        if (res.tests.length > 0) setTitlesTab('tests');
        else if (res.pdfs.length > 0) setTitlesTab('pdfs');
        else if (res.subjective.length > 0) setTitlesTab('subjective');
        else setTitlesTab('tests');
      } catch (err: any) {
        setError(err?.message || 'Unable to load tests for this subject.');
        setTests([]);
        setPdfs([]);
        setSubjective([]);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const openSeries = useCallback(
    async (series: TestSeriesItem) => {
      setActiveSeries(series);
      setLoading(true);
      setError(null);
      try {
        const list = await fetchTestSeriesSubjects(series.id);
        setSubjects(list);
        if (list.length <= 1) {
          const single = list[0] || { id: '-1', name: 'All Tests', isFree: series.isFree, testCount: series.totalTests };
          await openTitlesForSubject(series, single, true);
        } else {
          setAutoSkippedSubject(false);
          setStage('subjects');
          setLoading(false);
        }
      } catch {
        const fallback = { id: '-1', name: 'All Tests', isFree: series.isFree, testCount: series.totalTests };
        setSubjects([fallback]);
        await openTitlesForSubject(series, fallback, true);
      }
    },
    [openTitlesForSubject]
  );

  const startTest = useCallback(
    async (test: TestSeriesTestItem) => {
      if (!activeSeries || !activeSubject) return;
      setLoadingQuestions(true);
      setError(null);
      submitLockRef.current = false;
      try {
        const data = await fetchTestQuestions(activeSeries.id, activeSubject.id, test.id);
        if (!data.questions || data.questions.length === 0) {
          if (test.pdfUrl) {
            onOpenPdf(test.title, test.pdfUrl);
          } else if (onNotify) {
            onNotify('Questions are not available for this test yet.');
          }
          return;
        }
        const mins = data.durationMinutes || test.durationMinutes || Math.max(15, data.questions.length);
        const totalSec = mins * 60;
        setActiveTest(test);
        setQuestions(data.questions);
        setCurrentIdx(0);
        setAnswers({});
        setMarkedSet({});
        setTotalDurationSec(totalSec);
        setRemainingSec(totalSec);
        setPaused(false);
        setShowPalette(false);
        setShowSubmitConfirm(false);
        setStage('runner');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } catch (err: any) {
        const msg = err?.message || 'Unable to open test questions right now.';
        setError(msg);
        if (onNotify) onNotify(msg);
      } finally {
        setLoadingQuestions(false);
      }
    },
    [activeSeries, activeSubject, onNotify, onOpenPdf]
  );

  const filteredSeries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return seriesList.filter((item) => {
      const examMatch =
        selectedExam === 'All' || item.exam.toLowerCase() === selectedExam.toLowerCase();
      const searchMatch =
        !q || item.title.toLowerCase().includes(q) || item.exam.toLowerCase().includes(q);
      return examMatch && searchMatch;
    });
  }, [seriesList, selectedExam, searchQuery]);

  const filteredTests = useMemo(() => {
    const q = titlesSearch.trim().toLowerCase();
    return q ? tests.filter((t) => t.title.toLowerCase().includes(q)) : tests;
  }, [tests, titlesSearch]);

  const filteredPdfs = useMemo(() => {
    const q = titlesSearch.trim().toLowerCase();
    return q ? pdfs.filter((p) => p.title.toLowerCase().includes(q)) : pdfs;
  }, [pdfs, titlesSearch]);

  const filteredSubjective = useMemo(() => {
    const q = titlesSearch.trim().toLowerCase();
    return q ? subjective.filter((p) => p.title.toLowerCase().includes(q)) : subjective;
  }, [subjective, titlesSearch]);

  const answeredCount = Object.keys(answers).length;
  const markedCount = Object.values(markedSet).filter(Boolean).length;
  const currentQuestion = questions[currentIdx];

  const handleStageBack = () => {
    setError(null);
    if (stage === 'titles') {
      if (autoSkippedSubject || subjects.length <= 1) {
        setStage('series');
      } else {
        setStage('subjects');
      }
    } else if (stage === 'subjects') {
      setStage('series');
    } else if (stage === 'result') {
      setStage('titles');
    }
  };

  // =========================================================================
  // 1. SERIES CATALOG VIEW (Premium White)
  // =========================================================================
  if (stage === 'series') {
    const availableExams =
      exams.length > 0
        ? exams
        : Array.from(
            seriesList.reduce((map, s) => {
              const key = s.exam || 'General';
              map.set(key, (map.get(key) || 0) + 1);
              return map;
            }, new Map<string, number>())
          ).map(([name, count]) => ({ name, count }));

    return (
      <main className="hd-page space-y-4">
        <div className="rounded-2xl bg-white border border-slate-200 shadow-[0_2px_12px_rgba(15,23,42,0.04)] p-4 sm:p-5 flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center shrink-0">
              <ClipboardList className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <h2 className="text-[19px] font-extrabold text-slate-900 tracking-tight truncate">
                {appName} Tests
              </h2>
              <p className="text-[12.5px] font-medium text-slate-500">
                {loading
                  ? 'Loading test series...'
                  : `${seriesList.length} test series · Live timer & instant solutions`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={loadSeriesCatalog}
            className="px-3.5 py-2 rounded-xl bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-200 text-slate-700 hover:text-blue-600 text-[12.5px] font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search test series or exam..."
            className="w-full h-11 pl-10 pr-4 rounded-xl bg-white border border-slate-200 shadow-[0_2px_8px_rgba(15,23,42,0.03)] text-[13.5px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
          />
        </div>

        {/* Exam filter chips */}
        {availableExams.length > 0 && (
          <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <button
              type="button"
              onClick={() => setSelectedExam('All')}
              className={`px-3.5 py-1.5 rounded-full text-[12px] font-bold whitespace-nowrap border transition-colors cursor-pointer ${
                selectedExam === 'All'
                  ? 'bg-slate-900 border-slate-900 text-white shadow-sm'
                  : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900'
              }`}
            >
              All ({seriesList.length})
            </button>
            {availableExams.map((ex) => (
              <button
                type="button"
                key={ex.name}
                onClick={() => setSelectedExam(ex.name)}
                className={`px-3.5 py-1.5 rounded-full text-[12px] font-bold whitespace-nowrap border transition-colors cursor-pointer ${
                  selectedExam.toLowerCase() === ex.name.toLowerCase()
                    ? 'bg-slate-900 border-slate-900 text-white shadow-sm'
                    : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900'
                }`}
              >
                {ex.name}
                {ex.count > 0 ? ` (${ex.count})` : ''}
              </button>
            ))}
          </div>
        )}

        {loading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((n) => (
              <div key={n} className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
                <div className="hd-skel h-36 w-full rounded-xl" />
                <div className="hd-skel h-5 w-3/4 rounded" />
                <div className="hd-skel h-9 w-full rounded-lg" />
              </div>
            ))}
          </div>
        )}

        {!loading && error && (
          <div className="rounded-2xl bg-rose-50 border border-rose-200 p-5 text-center space-y-3">
            <p className="text-[13.5px] font-semibold text-rose-700">{error}</p>
            <button
              type="button"
              onClick={loadSeriesCatalog}
              className="px-4 py-2 rounded-xl bg-slate-900 text-white text-[13px] font-bold cursor-pointer"
            >
              Try Again
            </button>
          </div>
        )}

        {!loading && !error && filteredSeries.length === 0 && (
          <div className="rounded-2xl bg-white border border-dashed border-slate-300 p-10 text-center space-y-2">
            <ClipboardList className="w-10 h-10 text-slate-300 mx-auto" />
            <h3 className="text-[16px] font-extrabold text-slate-900">No Test Series Found</h3>
            <p className="text-[13px] text-slate-500">
              {searchQuery
                ? 'Try clearing your search or selecting another exam.'
                : `${appName} has no public test series available right now.`}
            </p>
          </div>
        )}

        {!loading && !error && filteredSeries.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredSeries.map((series) => (
              <article
                key={series.id}
                onClick={() => openSeries(series)}
                className="group rounded-2xl bg-white border border-slate-200 hover:border-blue-300 shadow-[0_2px_12px_rgba(15,23,42,0.04)] hover:shadow-[0_12px_28px_rgba(15,23,42,0.08)] overflow-hidden transition-all cursor-pointer flex flex-col"
              >
                <div className="relative aspect-[16/9] bg-slate-100 overflow-hidden">
                  {series.logo ? (
                    <img
                      src={series.logo}
                      alt={series.title}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.display = 'none';
                      }}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-blue-50 to-slate-100">
                      <ClipboardList className="w-12 h-12 text-blue-300" />
                    </div>
                  )}

                  <span
                    className={`absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1 shadow-sm ${
                      series.isFree
                        ? 'bg-emerald-600 text-white'
                        : series.isUnlocked
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-900/85 text-white backdrop-blur-sm'
                    }`}
                  >
                    {series.isFree ? (
                      <>
                        <Unlock className="w-3 h-3" />
                        <span>Free</span>
                      </>
                    ) : series.isUnlocked ? (
                      <>
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Unlocked</span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-3 h-3" />
                        <span>{series.totalFreeTests > 0 ? `${series.totalFreeTests} Free` : 'Preview'}</span>
                      </>
                    )}
                  </span>

                  {series.exam && (
                    <span className="absolute bottom-2.5 right-2.5 px-2.5 py-0.5 rounded-full bg-white/92 border border-slate-200 text-[10.5px] font-bold text-slate-700 shadow-sm">
                      {series.exam}
                    </span>
                  )}
                </div>

                <div className="p-4 flex flex-col flex-1 gap-3">
                  <h3 className="text-[15px] font-extrabold text-slate-900 line-clamp-2 leading-snug">
                    {series.title}
                  </h3>

                  <div className="flex flex-wrap gap-2 text-[11.5px] font-semibold text-slate-600 mt-auto">
                    {series.totalTests > 0 && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-slate-100 border border-slate-200">
                        <ClipboardList className="w-3 h-3 text-blue-600" />
                        {series.totalTests} Tests
                      </span>
                    )}
                    {series.totalPdfs > 0 && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-slate-100 border border-slate-200">
                        <FileText className="w-3 h-3 text-indigo-600" />
                        {series.totalPdfs} PDFs
                      </span>
                    )}
                    {series.totalFreeTests > 0 && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700">
                        <Sparkles className="w-3 h-3" />
                        {series.totalFreeTests} Free
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    className="w-full h-10 rounded-xl bg-slate-900 group-hover:bg-blue-600 text-white text-[13px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <span>Open Test Series</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
    );
  }

  // =========================================================================
  // 2. SUBJECTS LIST VIEW
  // =========================================================================
  if (stage === 'subjects' && activeSeries) {
    return (
      <main className="hd-page space-y-4">
        <button
          type="button"
          onClick={handleStageBack}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-[12.5px] font-bold text-slate-600 hover:text-slate-900 shadow-sm cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>All Test Series</span>
        </button>

        <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
          <h2 className="text-[18px] font-extrabold text-slate-900">{activeSeries.title}</h2>
          <p className="text-[12.5px] text-slate-500 mt-0.5">
            Choose a subject ({subjects.length} subjects)
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {subjects.map((subj) => (
            <button
              type="button"
              key={subj.id}
              onClick={() => openTitlesForSubject(activeSeries, subj, false)}
              className="rounded-2xl bg-white hover:bg-slate-50 border border-slate-200 hover:border-blue-300 shadow-[0_2px_10px_rgba(15,23,42,0.03)] p-4 flex items-center justify-between gap-3 text-left transition-all cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-[14.5px] font-extrabold text-slate-900 truncate">{subj.name}</div>
                  <div className="text-[12px] text-slate-500">
                    {subj.testCount > 0 ? `${subj.testCount} tests` : 'View tests & PDFs'}
                  </div>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-slate-400 shrink-0" />
            </button>
          ))}
        </div>
      </main>
    );
  }

  // =========================================================================
  // 3. TESTS / PDFS / SUBJECTIVE LIST VIEW
  // =========================================================================
  if (stage === 'titles' && activeSeries && activeSubject) {
    return (
      <main className="hd-page space-y-4">
        <button
          type="button"
          onClick={handleStageBack}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-[12.5px] font-bold text-slate-600 hover:text-slate-900 shadow-sm cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{autoSkippedSubject || subjects.length <= 1 ? 'All Test Series' : 'Subjects'}</span>
        </button>

        <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
          <div className="text-[11.5px] font-bold uppercase tracking-wider text-blue-600">
            {activeSeries.title}
          </div>
          <h2 className="text-[18px] font-extrabold text-slate-900 mt-0.5">{activeSubject.name}</h2>
          <p className="text-[12.5px] text-slate-500 mt-1 tabular-nums">
            {tests.length} Objective Tests · {pdfs.length} PDFs
            {subjective.length > 0 ? ` · ${subjective.length} Subjective` : ''}
          </p>
        </div>

        {/* Segmented tabs */}
        <div className="flex gap-1.5 p-1 rounded-xl bg-slate-100 border border-slate-200">
          <button
            type="button"
            onClick={() => setTitlesTab('tests')}
            className={`flex-1 py-2 rounded-lg text-[12.5px] font-bold transition-colors cursor-pointer ${
              titlesTab === 'tests'
                ? 'bg-white text-slate-900 shadow-sm border border-slate-200/80'
                : 'text-slate-500 hover:text-slate-900 border border-transparent'
            }`}
          >
            Tests ({tests.length})
          </button>
          <button
            type="button"
            onClick={() => setTitlesTab('pdfs')}
            className={`flex-1 py-2 rounded-lg text-[12.5px] font-bold transition-colors cursor-pointer ${
              titlesTab === 'pdfs'
                ? 'bg-white text-slate-900 shadow-sm border border-slate-200/80'
                : 'text-slate-500 hover:text-slate-900 border border-transparent'
            }`}
          >
            PDFs ({pdfs.length})
          </button>
          {subjective.length > 0 && (
            <button
              type="button"
              onClick={() => setTitlesTab('subjective')}
              className={`flex-1 py-2 rounded-lg text-[12.5px] font-bold transition-colors cursor-pointer ${
                titlesTab === 'subjective'
                  ? 'bg-white text-slate-900 shadow-sm border border-slate-200/80'
                  : 'text-slate-500 hover:text-slate-900 border border-transparent'
              }`}
            >
              Subjective ({subjective.length})
            </button>
          )}
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={titlesSearch}
            onChange={(e) => setTitlesSearch(e.target.value)}
            placeholder="Filter tests or PDFs..."
            className="w-full h-10 pl-10 pr-4 rounded-xl bg-white border border-slate-200 text-[13px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
          />
        </div>

        {loading && (
          <div className="space-y-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2.5">
                <div className="hd-skel h-4 w-2/3 rounded" />
                <div className="hd-skel h-3 w-1/3 rounded" />
              </div>
            ))}
          </div>
        )}

        {!loading && error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 text-[13px] font-semibold text-rose-700">
            {error}
          </div>
        )}

        {!loading && titlesTab === 'tests' && (
          <div className="space-y-3">
            {filteredTests.length === 0 ? (
              <div className="rounded-2xl bg-white border border-dashed border-slate-300 p-8 text-center text-[13px] text-slate-500">
                No objective tests found here.
              </div>
            ) : (
              filteredTests.map((t, idx) => {
                const attemptKey = `${activeSeries.id}:${t.id}`;
                const best = attemptsMap[attemptKey];
                return (
                  <div
                    key={t.id}
                    className="rounded-2xl bg-white border border-slate-200 hover:border-blue-300 shadow-[0_2px_10px_rgba(15,23,42,0.03)] p-4 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3.5"
                  >
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                          #{idx + 1}
                        </span>
                        {t.isFree && (
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700">
                            Free
                          </span>
                        )}
                        {best && (
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-blue-50 border border-blue-200 text-blue-700 inline-flex items-center gap-1">
                            <Trophy className="w-3 h-3" />
                            Best: {best.score}/{best.totalMarks} ({best.accuracy}%)
                          </span>
                        )}
                      </div>

                      <h3 className="text-[14.5px] font-extrabold text-slate-900 leading-snug">
                        {t.title}
                      </h3>

                      <div className="flex items-center gap-3 flex-wrap text-[12px] font-medium text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-blue-600" />
                          {t.durationMinutes} min
                        </span>
                        {t.questionCount > 0 && <span>{t.questionCount} Qs</span>}
                        {t.totalMarks > 0 && <span>{t.totalMarks} Marks</span>}
                        {t.negativeMarks > 0 && (
                          <span className="text-amber-600 font-semibold">-{t.negativeMarks} Neg</span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 flex-wrap">
                      {t.pdfUrl && (
                        <button
                          type="button"
                          onClick={() => onOpenPdf(`${t.title} - Question PDF`, t.pdfUrl!)}
                          className="h-9 px-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>PDF</span>
                        </button>
                      )}
                      {t.solutionPdfUrl && (
                        <button
                          type="button"
                          onClick={() => onOpenPdf(`${t.title} - Solution`, t.solutionPdfUrl!)}
                          className="h-9 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Award className="w-3.5 h-3.5" />
                          <span>Sol PDF</span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={loadingQuestions}
                        onClick={() => startTest(t)}
                        className="h-9 px-4 rounded-xl bg-slate-900 hover:bg-blue-600 text-white text-[12.5px] font-bold inline-flex items-center gap-1.5 disabled:opacity-60 transition-colors cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>{best ? 'Re-Attempt' : 'Start Test'}</span>
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {!loading && titlesTab === 'pdfs' && (
          <div className="space-y-2.5">
            {filteredPdfs.length === 0 ? (
              <div className="rounded-2xl bg-white border border-dashed border-slate-300 p-8 text-center text-[13px] text-slate-500">
                No PDFs available here.
              </div>
            ) : (
              filteredPdfs.map((p) => (
                <button
                  type="button"
                  key={p.id}
                  onClick={() => onOpenPdf(p.title, p.pdfUrl)}
                  className="w-full rounded-2xl bg-white hover:bg-slate-50 border border-slate-200 hover:border-blue-300 p-4 flex items-center justify-between gap-3 text-left transition-all cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[14px] font-bold text-slate-900 truncate">{p.title}</div>
                      <div className="text-[11.5px] text-slate-500">Tap to view PDF</div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
              ))
            )}
          </div>
        )}

        {!loading && titlesTab === 'subjective' && (
          <div className="space-y-2.5">
            {filteredSubjective.length === 0 ? (
              <div className="rounded-2xl bg-white border border-dashed border-slate-300 p-8 text-center text-[13px] text-slate-500">
                No subjective papers available here.
              </div>
            ) : (
              filteredSubjective.map((p) => (
                <button
                  type="button"
                  key={p.id}
                  onClick={() => onOpenPdf(p.title, p.pdfUrl)}
                  className="w-full rounded-2xl bg-white hover:bg-slate-50 border border-slate-200 hover:border-amber-300 p-4 flex items-center justify-between gap-3 text-left transition-all cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center shrink-0">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[14px] font-bold text-slate-900 truncate">{p.title}</div>
                      <div className="text-[11.5px] text-slate-500">Subjective Paper PDF</div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
              ))
            )}
          </div>
        )}

        {loadingQuestions && (
          <div className="fixed inset-0 z-[120] bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="px-5 py-3.5 rounded-2xl bg-white border border-slate-200 text-slate-900 font-bold text-[14px] flex items-center gap-2.5 shadow-2xl">
              <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
              <span>Loading questions...</span>
            </div>
          </div>
        )}
      </main>
    );
  }

  // =========================================================================
  // 4. INTERACTIVE CBT QUIZ RUNNER (Crisp Paper-White Reading UI)
  // =========================================================================
  if (stage === 'runner' && activeTest && currentQuestion) {
    const selectedOpt = answers[currentIdx];
    const isMarked = Boolean(markedSet[currentIdx]);
    const isUrgent = remainingSec <= 120;

    return (
      <div className="fixed inset-0 z-[110] bg-[#f8fafc] text-slate-900 flex flex-col">
        <header className="px-3.5 sm:px-5 h-15 bg-white border-b border-slate-200 flex items-center justify-between gap-2 shrink-0 shadow-[0_1px_6px_rgba(15,23,42,0.03)]">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setShowSubmitConfirm(true)}
              className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 flex items-center justify-center text-slate-600 shrink-0 cursor-pointer"
              aria-label="Exit test"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <div className="text-[13.5px] font-extrabold text-slate-900 truncate">{activeTest.title}</div>
              <div className="text-[11px] font-medium text-slate-500">
                Q {currentIdx + 1} / {questions.length} · {answeredCount} answered
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              className={`h-9 px-2.5 rounded-xl border text-[12.5px] font-bold tabular-nums inline-flex items-center gap-1.5 cursor-pointer ${
                isUrgent
                  ? 'bg-rose-50 border-rose-300 text-rose-700'
                  : 'bg-blue-50 border-blue-200 text-blue-700'
              }`}
              title={paused ? 'Resume timer' : 'Pause timer'}
            >
              {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              <span>{formatClock(remainingSec)}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowPalette(true)}
              className="h-9 w-9 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700 cursor-pointer"
              aria-label="Question palette"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setShowSubmitConfirm(true)}
              className="h-9 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[12px] font-bold cursor-pointer"
            >
              Submit
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto px-4 py-5 max-w-3xl w-full mx-auto space-y-5">
          {paused && (
            <div className="px-4 py-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-[13px] font-semibold flex items-center justify-between gap-2">
              <span>Test timer is paused.</span>
              <button
                type="button"
                onClick={() => setPaused(false)}
                className="px-3 py-1 rounded-lg bg-amber-600 text-white text-[12px] font-bold cursor-pointer"
              >
                Resume
              </button>
            </div>
          )}

          {/* Question card */}
          <div className="rounded-2xl bg-white border border-slate-200 shadow-[0_2px_12px_rgba(15,23,42,0.04)] p-4 sm:p-6 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-lg bg-blue-50 border border-blue-200 text-blue-700 text-[12px] font-extrabold">
                  Question {currentIdx + 1}
                </span>
                {currentQuestion.subjectTitle && (
                  <span className="text-[11.5px] font-semibold text-slate-500">
                    {currentQuestion.subjectTitle}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 text-[11.5px] font-bold">
                <span className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-700">
                  +{currentQuestion.positiveMarks}
                </span>
                {currentQuestion.negativeMarks > 0 && (
                  <span className="px-2 py-0.5 rounded bg-rose-50 border border-rose-200 text-rose-700">
                    -{currentQuestion.negativeMarks}
                  </span>
                )}
              </div>
            </div>

            {currentQuestion.question && (
              <p className="text-[15.5px] sm:text-[16.5px] font-semibold text-slate-900 leading-relaxed whitespace-pre-wrap">
                {currentQuestion.question}
              </p>
            )}

            {currentQuestion.images.length > 0 && (
              <div className="space-y-2 pt-1">
                {currentQuestion.images.map((src, i) => (
                  <img
                    key={`qimg-${i}`}
                    src={src}
                    alt={`Question figure ${i + 1}`}
                    referrerPolicy="no-referrer"
                    className="max-h-72 rounded-xl border border-slate-200 bg-white p-1"
                  />
                ))}
              </div>
            )}
          </div>

          {/* Options */}
          <div className="space-y-2.5">
            {currentQuestion.options.map((opt) => {
              const isSelected = selectedOpt === opt.index;
              return (
                <button
                  type="button"
                  key={`opt-${opt.index}`}
                  onClick={() =>
                    setAnswers((prev) => ({ ...prev, [currentIdx]: opt.index }))
                  }
                  className={`w-full rounded-2xl border p-3.5 sm:p-4 text-left flex items-start gap-3 transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-blue-50 border-blue-500 shadow-[0_0_0_1px_rgba(37,99,235,0.2)]'
                      : 'bg-white border-slate-200 hover:border-slate-300 shadow-[0_1px_4px_rgba(15,23,42,0.03)]'
                  }`}
                >
                  <span
                    className={`w-7 h-7 rounded-lg text-[12.5px] font-extrabold flex items-center justify-center shrink-0 mt-0.5 ${
                      isSelected
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 border border-slate-200 text-slate-700'
                    }`}
                  >
                    {opt.label}
                  </span>
                  <div className="min-w-0 flex-1 space-y-2">
                    {opt.text && (
                      <div className="text-[14.5px] font-medium text-slate-800 leading-snug whitespace-pre-wrap">
                        {opt.text}
                      </div>
                    )}
                    {opt.images.map((img, i) => (
                      <img
                        key={`oimg-${opt.index}-${i}`}
                        src={img}
                        alt={`Option ${opt.label}`}
                        referrerPolicy="no-referrer"
                        className="max-h-40 rounded-lg border border-slate-200 bg-white p-0.5"
                      />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <footer className="px-3.5 sm:px-5 py-3 bg-white border-t border-slate-200 shrink-0">
          <div className="max-w-3xl mx-auto flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setMarkedSet((prev) => ({ ...prev, [currentIdx]: !prev[currentIdx] }))
                }
                className={`h-10 px-3 rounded-xl border text-[12.5px] font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                  isMarked
                    ? 'bg-amber-50 border-amber-300 text-amber-800'
                    : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                <Flag className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{isMarked ? 'Marked' : 'Mark Review'}</span>
              </button>

              {selectedOpt !== undefined && (
                <button
                  type="button"
                  onClick={() =>
                    setAnswers((prev) => {
                      const next = { ...prev };
                      delete next[currentIdx];
                      return next;
                    })
                  }
                  className="h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-[12.5px] font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className="h-10 px-3.5 rounded-xl bg-slate-100 border border-slate-200 text-[13px] font-bold text-slate-800 inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Prev</span>
              </button>

              {currentIdx < questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                  className="h-10 px-4 rounded-xl bg-slate-900 hover:bg-blue-600 text-[13px] font-bold text-white inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>Next</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowSubmitConfirm(true)}
                  className="h-10 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-[13px] font-bold text-white cursor-pointer"
                >
                  Finish &amp; Submit
                </button>
              )}
            </div>
          </div>
        </footer>

        {showPalette && (
          <div
            onClick={() => setShowPalette(false)}
            className="fixed inset-0 z-[130] bg-slate-900/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-3"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl p-5 space-y-4 max-h-[80vh] flex flex-col"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-[16px] font-extrabold text-slate-900">Question Palette</h3>
                <button
                  type="button"
                  onClick={() => setShowPalette(false)}
                  className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-wrap gap-3 text-[11.5px] font-semibold text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded bg-emerald-600" /> Answered ({answeredCount})
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded bg-amber-500" /> Marked ({markedCount})
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded bg-slate-200" /> Unanswered ({questions.length - answeredCount})
                </span>
              </div>

              <div className="grid grid-cols-6 gap-2 overflow-y-auto pr-1">
                {questions.map((_, i) => {
                  const ans = answers[i] !== undefined;
                  const mk = Boolean(markedSet[i]);
                  const isCurr = i === currentIdx;
                  return (
                    <button
                      type="button"
                      key={`pal-${i}`}
                      onClick={() => {
                        setCurrentIdx(i);
                        setShowPalette(false);
                      }}
                      className={`h-10 rounded-xl text-[13px] font-bold border transition-all cursor-pointer ${
                        mk
                          ? 'bg-amber-500 border-amber-500 text-white'
                          : ans
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'bg-slate-50 border-slate-200 text-slate-700'
                      } ${isCurr ? 'ring-2 ring-blue-600 ring-offset-2 ring-offset-white' : ''}`}
                    >
                      {i + 1}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {showSubmitConfirm && (
          <div
            onClick={() => setShowSubmitConfirm(false)}
            className="fixed inset-0 z-[135] bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl bg-white border border-slate-200 shadow-2xl p-5 space-y-4"
            >
              <h3 className="text-[17px] font-extrabold text-slate-900">Submit Test?</h3>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-2.5">
                  <div className="text-[18px] font-extrabold text-emerald-700">{answeredCount}</div>
                  <div className="text-[11px] font-semibold text-emerald-600">Answered</div>
                </div>
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-2.5">
                  <div className="text-[18px] font-extrabold text-amber-700">{markedCount}</div>
                  <div className="text-[11px] font-semibold text-amber-600">Marked</div>
                </div>
                <div className="rounded-xl bg-slate-100 border border-slate-200 p-2.5">
                  <div className="text-[18px] font-extrabold text-slate-700">
                    {questions.length - answeredCount}
                  </div>
                  <div className="text-[11px] font-semibold text-slate-500">Skipped</div>
                </div>
              </div>
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowSubmitConfirm(false)}
                  className="flex-1 h-11 rounded-xl bg-slate-100 border border-slate-200 text-[13.5px] font-bold text-slate-800 cursor-pointer"
                >
                  Keep Solving
                </button>
                <button
                  type="button"
                  onClick={() => computeAndFinishTest(false)}
                  className="flex-1 h-11 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-[13.5px] font-bold text-white cursor-pointer"
                >
                  Submit Now
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // 5. RESULT & SOLUTION REVIEW VIEW
  // =========================================================================
  if (stage === 'result' && lastResult && activeTest) {
    const reviewItems = questions
      .map((q, idx) => {
        const chosen = answers[idx];
        const status: 'correct' | 'wrong' | 'skipped' =
          chosen === undefined
            ? 'skipped'
            : q.answer > 0 && chosen === q.answer
            ? 'correct'
            : 'wrong';
        return { q, idx, chosen, status };
      })
      .filter((item) => reviewFilter === 'all' || item.status === reviewFilter);

    return (
      <main className="hd-page space-y-4">
        <button
          type="button"
          onClick={handleStageBack}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-[12.5px] font-bold text-slate-600 hover:text-slate-900 shadow-sm cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Tests</span>
        </button>

        <div className="rounded-2xl bg-white border border-slate-200 shadow-[0_2px_14px_rgba(15,23,42,0.04)] p-5 space-y-4">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div>
              <div className="text-[11.5px] font-bold uppercase tracking-wider text-blue-600">
                Result Summary
              </div>
              <h2 className="text-[18px] font-extrabold text-slate-900 mt-0.5">{lastResult.title}</h2>
            </div>
            <div className="px-4 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-right">
              <div className="text-[22px] font-black text-emerald-700 tabular-nums leading-none">
                {lastResult.score} / {lastResult.totalMarks}
              </div>
              <div className="text-[11px] font-semibold text-emerald-600 mt-1">
                Time: {formatClock(lastResult.timeTakenSec)}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-center">
              <div className="text-[20px] font-extrabold text-emerald-700">{lastResult.correct}</div>
              <div className="text-[11.5px] font-semibold text-emerald-600">Correct</div>
            </div>
            <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-center">
              <div className="text-[20px] font-extrabold text-rose-700">{lastResult.wrong}</div>
              <div className="text-[11.5px] font-semibold text-rose-600">Wrong</div>
            </div>
            <div className="rounded-xl bg-slate-100 border border-slate-200 p-3 text-center">
              <div className="text-[20px] font-extrabold text-slate-700">{lastResult.skipped}</div>
              <div className="text-[11.5px] font-semibold text-slate-500">Skipped</div>
            </div>
            <div className="rounded-xl bg-blue-50 border border-blue-200 p-3 text-center">
              <div className="text-[20px] font-extrabold text-blue-700">{lastResult.accuracy}%</div>
              <div className="text-[11.5px] font-semibold text-blue-600">Accuracy</div>
            </div>
          </div>

          <div className="flex gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={() => startTest(activeTest)}
              className="h-10 px-4 rounded-xl bg-slate-900 hover:bg-blue-600 text-white text-[13px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Re-Attempt Test</span>
            </button>
            {activeTest.solutionPdfUrl && (
              <button
                type="button"
                onClick={() => onOpenPdf(`${activeTest.title} - Solution`, activeTest.solutionPdfUrl!)}
                className="h-10 px-4 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 text-[13px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <FileText className="w-4 h-4" />
                <span>Solution PDF</span>
              </button>
            )}
          </div>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {(
            [
              ['all', `All (${questions.length})`],
              ['correct', `Correct (${lastResult.correct})`],
              ['wrong', `Wrong (${lastResult.wrong})`],
              ['skipped', `Skipped (${lastResult.skipped})`],
            ] as const
          ).map(([key, label]) => (
            <button
              type="button"
              key={key}
              onClick={() => setReviewFilter(key)}
              className={`px-3.5 py-1.5 rounded-full text-[12px] font-bold whitespace-nowrap border cursor-pointer ${
                reviewFilter === key
                  ? 'bg-slate-900 border-slate-900 text-white'
                  : 'bg-white border-slate-200 text-slate-600'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="space-y-3.5">
          {reviewItems.map(({ q, idx, chosen, status }) => (
            <div
              key={`rev-${q.id}-${idx}`}
              className="rounded-2xl bg-white border border-slate-200 shadow-[0_2px_10px_rgba(15,23,42,0.03)] p-4 sm:p-5 space-y-3"
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[12px] font-extrabold text-blue-600">Question {idx + 1}</span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1 ${
                    status === 'correct'
                      ? 'bg-emerald-50 border border-emerald-200 text-emerald-700'
                      : status === 'wrong'
                      ? 'bg-rose-50 border border-rose-200 text-rose-700'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {status === 'correct' ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : status === 'wrong' ? (
                    <XCircle className="w-3.5 h-3.5" />
                  ) : null}
                  <span>{status === 'correct' ? 'Correct' : status === 'wrong' ? 'Wrong' : 'Skipped'}</span>
                </span>
              </div>

              {q.question && (
                <p className="text-[14.5px] font-semibold text-slate-900 whitespace-pre-wrap leading-relaxed">
                  {q.question}
                </p>
              )}

              {q.images.map((img, i) => (
                <img
                  key={`rqimg-${idx}-${i}`}
                  src={img}
                  alt={`Question ${idx + 1}`}
                  referrerPolicy="no-referrer"
                  className="max-h-60 rounded-xl border border-slate-200 bg-white p-1"
                />
              ))}

              <div className="space-y-2">
                {q.options.map((opt) => {
                  const isRight = q.answer > 0 && opt.index === q.answer;
                  const isUserPick = chosen === opt.index;
                  return (
                    <div
                      key={`ropt-${idx}-${opt.index}`}
                      className={`rounded-xl border px-3 py-2.5 text-[13.5px] flex items-start gap-2.5 ${
                        isRight
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-medium'
                          : isUserPick && !isRight
                          ? 'bg-rose-50 border-rose-300 text-rose-900 font-medium'
                          : 'bg-slate-50 border-slate-200 text-slate-700'
                      }`}
                    >
                      <span className="font-extrabold shrink-0">{opt.label}.</span>
                      <div className="min-w-0 flex-1 space-y-1.5">
                        {opt.text && <div className="whitespace-pre-wrap">{opt.text}</div>}
                        {opt.images.map((img, i) => (
                          <img
                            key={`roimg-${idx}-${opt.index}-${i}`}
                            src={img}
                            alt={`Option ${opt.label}`}
                            referrerPolicy="no-referrer"
                            className="max-h-32 rounded border border-slate-200 bg-white p-0.5"
                          />
                        ))}
                      </div>
                      {isRight && (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      )}
                      {isUserPick && !isRight && (
                        <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                      )}
                    </div>
                  );
                })}
              </div>

              {(q.solutionText || q.solutionImages.length > 0) && (
                <div className="rounded-xl bg-blue-50/70 border border-blue-200 p-3.5 space-y-2">
                  <div className="text-[11.5px] font-extrabold uppercase tracking-wider text-blue-700">
                    {q.solutionHeading || 'Solution'}
                  </div>
                  {q.solutionText && (
                    <p className="text-[13px] text-slate-700 whitespace-pre-wrap leading-relaxed">
                      {q.solutionText}
                    </p>
                  )}
                  {q.solutionImages.map((img, i) => (
                    <img
                      key={`solimg-${idx}-${i}`}
                      src={img}
                      alt="Solution figure"
                      referrerPolicy="no-referrer"
                      className="max-h-60 rounded-lg border border-slate-200 bg-white p-1"
                    />
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </main>
    );
  }

  return null;
};
