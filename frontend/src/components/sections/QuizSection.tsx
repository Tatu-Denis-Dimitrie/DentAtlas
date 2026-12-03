/**
 * QuizSection (#quiz) — "Testează-ți cunoștințele": a random set of questions from /api/quiz, one at a time,
 * immediate feedback with explanation, final score with a review, "Încearcă din nou" loads a new set.
 */
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { ArrowRight, Brain, Check, Eye, RotateCcw, Sparkles, Trophy, X } from 'lucide-react';
import type { QuizQuestion } from '../../types';
import { useQuiz } from '../../api/hooks';
import { store } from '../../state/store';
import { ErrorState, Reveal, SectionHead } from './sectionKit';
import { cx } from './sectionHooks';
import './QuizSection.css';

const COUNT = 8;
const LETTERS = ['A', 'B', 'C', 'D'];

type Phase = 'intro' | 'question' | 'done';

function scoreMessage(pct: number): { title: string; text: string } {
  if (pct === 100) return { title: 'Perfect!', text: 'Ești un adevărat expert în anatomie dentară. Nicio întrebare nu ți-a scăpat.' };
  if (pct >= 75) return { title: 'Excelent!', text: 'Știi foarte bine cum sunt alcătuiți dinții. Mai încearcă un set pentru scorul maxim.' };
  if (pct >= 50) return { title: 'Bine!', text: 'Ai o bază solidă. Mai explorează puțin atlasul și vei răspunde corect la tot.' };
  return { title: 'Un început bun', text: 'Exploratorul 3D și secțiunea despre straturi te ajută să recuperezi rapid — apoi încearcă din nou.' };
}

export default function QuizSection() {
  const quiz = useQuiz(COUNT);
  const [phase, setPhase] = useState<Phase>('intro');
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const questions = quiz.data ?? [];
  const pendingRestart = useRef(false);

  // After "Încearcă din nou" the new set arrives asynchronously: start it as soon as it is there.
  useEffect(() => {
    if (pendingRestart.current && !quiz.loading && quiz.data) {
      pendingRestart.current = false;
      setAnswers(Array(quiz.data.length).fill(null));
      setIndex(0);
      setPhase('question');
    }
  }, [quiz.loading, quiz.data]);

  const start = () => {
    setAnswers(Array(questions.length).fill(null));
    setIndex(0);
    setPhase('question');
  };
  const restart = () => {
    pendingRestart.current = true;
    quiz.reload();
  };

  const score = answers.reduce<number>((s, a, i) => (a !== null && questions[i] && a === questions[i].correctIndex ? s + 1 : s), 0);

  return (
    <section id="quiz" className="section quiz" aria-labelledby="quiz-title">
      <div className="quiz__ambient" aria-hidden="true" />
      <div className="container sx-rel">
        <SectionHead
          id="quiz"
          eyebrow="Quiz interactiv"
          align="center"
          title={
            <>
              Testează-ți <span className="gradient-text">cunoștințele</span>
            </>
          }
          lead="Opt întrebări alese la întâmplare despre anatomia, straturile, erupția și numerotarea dinților. Primești explicația după fiecare răspuns."
        />

        <Reveal className="quiz__panel glass" delay={80}>
          {quiz.error && !quiz.data ? (
            <ErrorState what="întrebările" error={quiz.error} onRetry={quiz.reload} retrying={quiz.loading} />
          ) : !quiz.data || (quiz.loading && pendingRestart.current) ? (
            <QuizSkeleton />
          ) : phase === 'intro' ? (
            <Intro count={questions.length} onStart={start} />
          ) : phase === 'question' && questions[index] ? (
            <QuestionView
              key={questions[index].id}
              q={questions[index]}
              index={index}
              total={questions.length}
              answer={answers[index]}
              onAnswer={(a) => setAnswers((prev) => prev.map((v, i) => (i === index ? a : v)))}
              onNext={() => (index + 1 < questions.length ? setIndex(index + 1) : setPhase('done'))}
            />
          ) : (
            <Result questions={questions} answers={answers} score={score} onRestart={restart} />
          )}
        </Reveal>
      </div>
    </section>
  );
}

function QuizSkeleton() {
  return (
    <div className="quiz__skeleton" aria-busy="true" aria-label="Se încarcă întrebările">
      <div className="skeleton" style={{ height: 10, width: '40%' }} />
      <div className="skeleton" style={{ height: 34, width: '85%' }} />
      {LETTERS.map((l) => (
        <div key={l} className="skeleton" style={{ height: 56 }} />
      ))}
    </div>
  );
}

function Intro({ count, onStart }: { count: number; onStart: () => void }) {
  return (
    <div className="quiz__intro">
      <span className="quiz__badge" aria-hidden="true">
        <Brain size={30} />
      </span>
      <h3 className="quiz__intro-title">Cât de bine cunoști dinții?</h3>
      <p className="quiz__intro-text">
        {count} întrebări · 5 categorii: Anatomie, Straturi, Erupție, Numerotare și Funcții. Poți răspunde și cu tastele 1–4.
      </p>
      <ul className="quiz__cats" aria-label="Categorii">
        {['Anatomie', 'Straturi', 'Erupție', 'Numerotare', 'Funcții'].map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ul>
      <button type="button" className="btn btn-primary btn-lg" onClick={onStart}>
        Începe quiz-ul
        <ArrowRight size={18} aria-hidden="true" />
      </button>
    </div>
  );
}

interface QuestionProps {
  q: QuizQuestion;
  index: number;
  total: number;
  answer: number | null;
  onAnswer: (a: number) => void;
  onNext: () => void;
}

function QuestionView({ q, index, total, answer, onAnswer, onNext }: QuestionProps) {
  const nextRef = useRef<HTMLButtonElement>(null);
  const firstRef = useRef<HTMLButtonElement>(null);
  const answered = answer !== null;
  const correct = answered && answer === q.correctIndex;
  const last = index + 1 === total;

  useEffect(() => {
    if (answered) nextRef.current?.focus({ preventScroll: true });
  }, [answered]);
  useEffect(() => {
    if (index > 0) firstRef.current?.focus({ preventScroll: true });
  }, [index]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (answered) return;
    const n = Number(e.key);
    if (n >= 1 && n <= q.options.length) {
      e.preventDefault();
      onAnswer(n - 1);
    }
  };

  return (
    <div className="quiz__q" onKeyDown={onKeyDown}>
      <div className="quiz__progress">
        <span className="quiz__count">
          Întrebarea <strong>{index + 1}</strong> din {total}
        </span>
        <span className="quiz__cat">{q.category}</span>
        <div
          className="quiz__bar"
          role="progressbar"
          aria-label="Progresul quiz-ului"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={index + (answered ? 1 : 0)}
        >
          <span style={{ width: `${((index + (answered ? 1 : 0)) / total) * 100}%` }} />
        </div>
      </div>

      <h3 className="quiz__question">{q.question}</h3>

      <div className="quiz__options" role="group" aria-label="Variante de răspuns">
        {q.options.map((opt, i) => {
          const isCorrect = i === q.correctIndex;
          const chosen = answer === i;
          return (
            <button
              key={opt}
              ref={i === 0 ? firstRef : undefined}
              type="button"
              className={cx(
                'quiz__opt',
                answered && isCorrect && 'is-correct',
                answered && chosen && !isCorrect && 'is-wrong',
                answered && !chosen && !isCorrect && 'is-faded',
              )}
              disabled={answered}
              aria-pressed={chosen}
              onClick={() => onAnswer(i)}
              style={{ '--i': i } as CSSProperties}
            >
              <span className="quiz__letter" aria-hidden="true">
                {answered && isCorrect ? <Check size={16} /> : answered && chosen ? <X size={16} /> : LETTERS[i]}
              </span>
              <span className="quiz__opt-text">{opt}</span>
              <kbd className="quiz__kbd" aria-hidden="true">
                {i + 1}
              </kbd>
            </button>
          );
        })}
      </div>

      <div className="quiz__feedback" aria-live="polite">
        {answered && (
          <div className={cx('quiz__explain', correct ? 'is-correct' : 'is-wrong')}>
            <p className="quiz__verdict">
              {correct ? <Sparkles size={17} aria-hidden="true" /> : <X size={17} aria-hidden="true" />}
              {correct ? 'Corect!' : `Greșit — răspunsul corect: ${q.options[q.correctIndex]}`}
            </p>
            <p className="quiz__explain-text">{q.explanation}</p>
            <div className="quiz__actions">
              {q.relatedFdi != null && (
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => store.selectTooth(q.relatedFdi!)}>
                  <Eye size={15} aria-hidden="true" />
                  Vezi dintele
                </button>
              )}
              <button ref={nextRef} type="button" className="btn btn-primary btn-sm" onClick={onNext}>
                {last ? 'Vezi rezultatul' : 'Următoarea întrebare'}
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Result({
  questions,
  answers,
  score,
  onRestart,
}: {
  questions: QuizQuestion[];
  answers: (number | null)[];
  score: number;
  onRestart: () => void;
}) {
  const total = questions.length;
  const pct = total ? Math.round((score / total) * 100) : 0;
  const msg = scoreMessage(pct);
  const R = 52;
  const C = 2 * Math.PI * R;
  return (
    <div className="quiz__result">
      <div className="quiz__score">
        <svg viewBox="0 0 120 120" className="quiz__ring" aria-hidden="true">
          <defs>
            <linearGradient id="quiz-ring" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#5eead4" />
              <stop offset="0.55" stopColor="#38bdf8" />
              <stop offset="1" stopColor="#a78bfa" />
            </linearGradient>
          </defs>
          <circle cx="60" cy="60" r={R} className="quiz__ring-bg" />
          <circle
            cx="60"
            cy="60"
            r={R}
            className="quiz__ring-fg"
            style={{ strokeDasharray: C, strokeDashoffset: C * (1 - pct / 100) }}
          />
        </svg>
        <div className="quiz__score-text">
          <strong>{pct}%</strong>
          <span>
            {score} din {total}
          </span>
        </div>
      </div>
      <div className="quiz__result-copy">
        <h3 className="quiz__result-title">
          <Trophy size={22} aria-hidden="true" />
          {msg.title}
        </h3>
        <p>{msg.text}</p>
        <button type="button" className="btn btn-primary" onClick={onRestart}>
          <RotateCcw size={16} aria-hidden="true" />
          Încearcă din nou
        </button>
      </div>
      <ol className="quiz__review" aria-label="Recapitularea răspunsurilor">
        {questions.map((q, i) => {
          const ok = answers[i] === q.correctIndex;
          return (
            <li key={q.id} className={ok ? 'is-correct' : 'is-wrong'}>
              <span className="quiz__review-icon" aria-label={ok ? 'Corect' : 'Greșit'}>
                {ok ? <Check size={14} /> : <X size={14} />}
              </span>
              <span className="quiz__review-q">{q.question}</span>
              <span className="quiz__review-a">{q.options[q.correctIndex]}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
