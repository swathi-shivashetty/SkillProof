import React, { useEffect, useState } from 'react';
import { Code2, Play, Send, AlertTriangle, CheckCircle2, XCircle, History } from 'lucide-react';
import api, { getErrorMessage } from '../api/client';
import DashboardLayout from '../components/DashboardLayout';
import { DifficultyBadge, PageLoader, Spinner } from '../components/UI';
import { useToast } from '../context/ToastContext';

const LANGUAGES = [
  { id: 'c', label: 'C (GCC)' },
  { id: 'cpp', label: 'C++ (GCC)' },
  { id: 'java', label: 'Java (OpenJDK)' },
  { id: 'python', label: 'Python 3' },
];

export default function CodingAssessmentsPage() {
  const { showToast } = useToast();
  const [questions, setQuestions] = useState([]);
  const [history, setHistory] = useState([]);
  const [judge0Configured, setJudge0Configured] = useState(false);
  const [loading, setLoading] = useState(true);

  const [difficultyFilter, setDifficultyFilter] = useState('ALL');
  const [selectedQuestion, setSelectedQuestion] = useState(null);
  const [language, setLanguage] = useState('python');
  const [code, setCode] = useState('');
  const [customInput, setCustomInput] = useState('');
  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [executionResult, setExecutionResult] = useState(null);
  const [activeSubTab, setActiveSubTab] = useState('solve'); // solve | history

  const loadAll = async () => {
    try {
      const [qRes, hRes] = await Promise.all([
        api.get('/api/assessments'),
        api.get('/api/assessments/history'),
      ]);
      const qList = qRes.data?.questions || [];
      setQuestions(qList);
      setJudge0Configured(Boolean(qRes.data?.judge0Configured));
      setHistory(hRes.data || []);

      if (qList.length > 0 && !selectedQuestion) {
        selectQuestion(qList[0], 'python');
      }
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to load coding assessments'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const selectQuestion = (q, lang = language) => {
    setSelectedQuestion(q);
    setCode(q.starterCode?.[lang] || '');
    setCustomInput(q.sampleInput || '');
    setExecutionResult(null);
  };

  const handleLanguageChange = (newLang) => {
    setLanguage(newLang);
    if (selectedQuestion) {
      setCode(selectedQuestion.starterCode?.[newLang] || '');
    }
    setExecutionResult(null);
  };

  const handleRunCode = async () => {
    if (!selectedQuestion) return;
    setRunning(true);
    setExecutionResult(null);
    try {
      const res = await api.post('/api/assessments/run', {
        questionId: selectedQuestion.id,
        language,
        sourceCode: code,
        customInput,
      });
      setExecutionResult({ type: 'run', data: res.data });
      if (!res.data.configured) {
        showToast('Judge0 API is not configured on the backend.', 'warning');
      }
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to run code'), 'error');
    } finally {
      setRunning(false);
    }
  };

  const handleSubmitCode = async () => {
    if (!selectedQuestion) return;
    setSubmitting(true);
    setExecutionResult(null);
    try {
      const res = await api.post('/api/assessments/submit', {
        questionId: selectedQuestion.id,
        language,
        sourceCode: code,
      });
      setExecutionResult({ type: 'submit', data: res.data });
      if (!res.data.configured) {
        showToast('Judge0 API is not configured. Cannot evaluate submission.', 'warning');
      } else {
        showToast(
          `Submitted: ${res.data.passedTestCases}/${res.data.totalTestCases} test cases passed (${res.data.score}%)`,
          res.data.score === 100 ? 'success' : 'info'
        );
        const hRes = await api.get('/api/assessments/history');
        setHistory(hRes.data || []);
      }
    } catch (err) {
      showToast(getErrorMessage(err, 'Submission failed'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredQuestions = questions.filter(
    (q) => difficultyFilter === 'ALL' || q.difficulty === difficultyFilter
  );

  if (loading) {
    return (
      <DashboardLayout title="Coding Assessments">
        <PageLoader />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Coding Assessments">
      {/* Judge0 Configuration Status Banner */}
      {!judge0Configured && (
        <div className="mb-5 flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
          <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
          <div>
            <p className="font-bold">Judge0 Code Execution Engine Not Configured</p>
            <p className="mt-0.5 text-xs leading-relaxed">
              The backend routes all C, C++, Java, and Python execution through Judge0. To enable live compilation and grading, set the <code className="rounded bg-amber-200/70 px-1 py-0.5 font-mono dark:bg-amber-900">JUDGE0_API_URL</code> (and <code className="rounded bg-amber-200/70 px-1 py-0.5 font-mono dark:bg-amber-900">JUDGE0_API_KEY</code> if required) environment variables on the Spring Boot server and restart.
            </p>
          </div>
        </div>
      )}

      {/* Sub-navigation */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button
            onClick={() => setActiveSubTab('solve')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
              activeSubTab === 'solve'
                ? 'bg-indigo-600 text-white'
                : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            <Code2 className="h-4 w-4" /> Coding Arena
          </button>
          <button
            onClick={() => setActiveSubTab('history')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
              activeSubTab === 'history'
                ? 'bg-indigo-600 text-white'
                : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            <History className="h-4 w-4" /> Assessment History ({history.length})
          </button>
        </div>

        {activeSubTab === 'solve' && (
          <div className="flex gap-1.5">
            {['ALL', 'Easy', 'Medium', 'Hard'].map((diff) => (
              <button
                key={diff}
                onClick={() => setDifficultyFilter(diff)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  difficultyFilter === diff
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                    : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                {diff}
              </button>
            ))}
          </div>
        )}
      </div>

      {activeSubTab === 'history' ? (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">Challenge</th>
                  <th className="px-4 py-3">Difficulty</th>
                  <th className="px-4 py-3">Language</th>
                  <th className="px-4 py-3">Test Cases</th>
                  <th className="px-4 py-3">Score</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {history.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-slate-400">
                      No assessment submissions recorded yet.
                    </td>
                  </tr>
                ) : (
                  history.map((h) => (
                    <tr key={h.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                      <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">{h.questionTitle}</td>
                      <td className="px-4 py-3"><DifficultyBadge difficulty={h.difficulty} /></td>
                      <td className="px-4 py-3 uppercase text-xs font-bold text-slate-600 dark:text-slate-300">{h.language}</td>
                      <td className="px-4 py-3">{h.passedTestCases} / {h.totalTestCases}</td>
                      <td className="px-4 py-3 font-bold text-indigo-600 dark:text-indigo-400">{h.score}%</td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          h.executionStatus === 'Accepted'
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                        }`}>
                          {h.executionStatus}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Column: Question List & Statement */}
          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">
                Select Challenge ({filteredQuestions.length})
              </h3>
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {filteredQuestions.map((q) => (
                  <button
                    key={q.id}
                    onClick={() => selectQuestion(q)}
                    className={`flex w-full items-center justify-between rounded-xl border p-3 text-left transition ${
                      selectedQuestion?.id === q.id
                        ? 'border-indigo-500 bg-indigo-50/70 dark:border-indigo-500 dark:bg-indigo-950/40'
                        : 'border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-900 dark:text-white">{q.title}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{q.topic}</p>
                    </div>
                    <DifficultyBadge difficulty={q.difficulty} />
                  </button>
                ))}
              </div>
            </div>

            {selectedQuestion && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">{selectedQuestion.title}</h2>
                  <DifficultyBadge difficulty={selectedQuestion.difficulty} />
                </div>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">{selectedQuestion.description}</p>

                <div className="space-y-2 text-xs">
                  <div>
                    <span className="font-bold text-slate-800 dark:text-slate-200">Input Format: </span>
                    <span className="text-slate-600 dark:text-slate-400">{selectedQuestion.inputFormat}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-800 dark:text-slate-200">Output Format: </span>
                    <span className="text-slate-600 dark:text-slate-400">{selectedQuestion.outputFormat}</span>
                  </div>
                  {selectedQuestion.constraints && (
                    <div>
                      <span className="font-bold text-slate-800 dark:text-slate-200">Constraints: </span>
                      <span className="text-slate-600 dark:text-slate-400">{selectedQuestion.constraints}</span>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Sample Test Cases ({selectedQuestion.totalTestCasesCount} total)
                  </h4>
                  {(selectedQuestion.visibleTestCases || []).map((tc, i) => (
                    <div key={i} className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-800/60">
                      <div>
                        <span className="block font-bold text-slate-500">Input</span>
                        <pre className="mt-1 whitespace-pre-wrap font-mono text-slate-800 dark:text-slate-200">{tc.input}</pre>
                      </div>
                      <div>
                        <span className="block font-bold text-slate-500">Expected Output</span>
                        <pre className="mt-1 whitespace-pre-wrap font-mono text-slate-800 dark:text-slate-200">{tc.expectedOutput}</pre>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Editor & Output */}
          <div className="space-y-4 lg:col-span-7">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <select
                  value={language}
                  onChange={(e) => handleLanguageChange(e.target.value)}
                  className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  {LANGUAGES.map((l) => (
                    <option key={l.id} value={l.id}>{l.label}</option>
                  ))}
                </select>

                <div className="flex gap-2">
                  <button
                    onClick={handleRunCode}
                    disabled={running || submitting}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    {running ? <Spinner size="sm" /> : <Play className="h-4 w-4 text-emerald-600" />}
                    Run Code
                  </button>
                  <button
                    onClick={handleSubmitCode}
                    disabled={running || submitting}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                  >
                    {submitting ? <Spinner size="sm" className="text-white" /> : <Send className="h-4 w-4" />}
                    Submit Solution
                  </button>
                </div>
              </div>

              <textarea
                value={code}
                onChange={(e) => setCode(e.target.value)}
                spellCheck={false}
                rows={15}
                className="w-full rounded-xl border border-slate-800 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100 outline-none focus:ring-2 focus:ring-indigo-500"
              />

              <div className="mt-3">
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Custom Input (stdin)</label>
                <textarea
                  value={customInput}
                  onChange={(e) => setCustomInput(e.target.value)}
                  rows={2}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 p-2.5 font-mono text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
            </div>

            {/* Execution Output Panel */}
            <div className="rounded-2xl border border-slate-200 bg-slate-950 p-4 text-slate-100 shadow-sm dark:border-slate-800">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Execution Output</span>
                {executionResult?.data?.executionTimeMs != null && (
                  <span className="text-xs text-slate-400">{executionResult.data.executionTimeMs} ms</span>
                )}
              </div>

              {!executionResult ? (
                <p className="text-xs text-slate-500">Click &ldquo;Run Code&rdquo; or &ldquo;Submit Solution&rdquo; to execute via backend Judge0 integration.</p>
              ) : !executionResult.data.configured ? (
                <div className="rounded-xl border border-amber-500/40 bg-amber-950/50 p-3 text-xs text-amber-200">
                  <p className="font-bold">Judge0 Not Configured</p>
                  <p className="mt-1">{executionResult.data.message}</p>
                </div>
              ) : executionResult.type === 'run' ? (
                <div className="space-y-2 font-mono text-xs">
                  <p className={executionResult.data.success ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                    Status: {executionResult.data.status}
                  </p>
                  {executionResult.data.stdout && (
                    <div>
                      <span className="text-slate-400">stdout:</span>
                      <pre className="mt-1 whitespace-pre-wrap text-emerald-200">{executionResult.data.stdout}</pre>
                    </div>
                  )}
                  {executionResult.data.errorOutput && (
                    <div>
                      <span className="text-slate-400">stderr / compiler:</span>
                      <pre className="mt-1 whitespace-pre-wrap text-rose-300">{executionResult.data.errorOutput}</pre>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className={`font-bold ${executionResult.data.score === 100 ? 'text-emerald-400' : 'text-amber-400'}`}>
                      {executionResult.data.executionStatus} — Score: {executionResult.data.score}% ({executionResult.data.passedTestCases}/{executionResult.data.totalTestCases} passed)
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {(executionResult.data.testCaseResults || []).map((tc) => (
                      <div key={tc.testNumber} className="flex items-center justify-between rounded-lg bg-slate-900 px-3 py-2">
                        <span className="flex items-center gap-2">
                          {tc.passed ? <CheckCircle2 className="h-4 w-4 text-emerald-400" /> : <XCircle className="h-4 w-4 text-rose-400" />}
                          Test Case #{tc.testNumber} {tc.hidden ? '(Hidden)' : ''}
                        </span>
                        <span className={tc.passed ? 'text-emerald-300' : 'text-rose-300'}>{tc.status}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
