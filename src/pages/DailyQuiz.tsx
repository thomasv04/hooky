import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { api, type DailyQuestion } from '../api';
import { useApp } from '../store';
import { Icon } from '../icons';
import { Progress } from '../ui';
import { MascotView } from '../three/Stage';
import { QuizCard } from './Lesson';
import { celebrate } from '../fx';

export default function DailyQuiz() {
  const { applyReward } = useApp();
  const navigate = useNavigate();
  const [questions, setQuestions] = useState<DailyQuestion[] | null>(null);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    api.dailyQuiz().then(({ questions }) => {
      setQuestions(questions);
      const firstOpen = questions.findIndex((q) => q.chosen === undefined);
      setIndex(firstOpen < 0 ? questions.length : firstOpen);
    });
  }, []);
  if (!questions) return <div className="skeleton page-skeleton" />;

  const done = index >= questions.length;
  const q = questions[index];
  const correct = questions.filter((x) => x.chosen !== undefined && x.chosen === x.answer).length;

  async function answer(choice: number) {
    setQuestions((qs) => qs!.map((x, i) => (i === index ? { ...x, chosen: choice } : x)));
    const r = await api.answerQuiz(choice);
    setQuestions((qs) => qs!.map((x, i) => (i === index ? { ...x, chosen: choice, answer: r.answer, explain: r.explain } : x)));
    applyReward(r);
  }

  function next() {
    if (index + 1 >= questions!.length && correct === questions!.length) celebrate(true);
    setIndex((i) => i + 1);
  }

  return (
    <div className="focus-page">
      <header className="focus-head">
        <button className="icon-btn" onClick={() => navigate('/')} aria-label="Fermer">
          <Icon name="close" />
        </button>
        <div className="focus-title">
          <strong>Quiz du jour</strong>
          <small>{done ? 'Terminé' : `Question ${index + 1} sur ${questions.length}`}</small>
        </div>
        <span className="pill tint-peach">+10 XP / bonne réponse</span>
      </header>
      <Progress value={Math.min(index, questions.length) / questions.length} className="teal" />

      <AnimatePresence mode="wait">
        {!done ? (
          <motion.div key={q.id} initial={{ opacity: 0, x: 60 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -60 }} transition={{ type: 'spring', stiffness: 300, damping: 30 }}>
            <QuizCard q={q} chosen={q.chosen} onAnswer={answer} eyebrow={`${q.review ? 'Révision' : 'Quiz du jour'} · ${index + 1}/${questions.length}`} />
            {q.answer !== undefined && (
              <motion.button className="btn btn-primary btn-block mt" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} whileTap={{ scale: 0.96 }} onClick={next} autoFocus>
                {index + 1 < questions.length ? 'Question suivante' : 'Voir mon score'}
              </motion.button>
            )}
          </motion.div>
        ) : (
          <motion.div key="end" className="quiz-end" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 22 }}>
            <MascotView className="end-mascot" clip={correct === questions.length ? 'Celebrate' : correct >= 2 ? 'Wink' : 'Idle'} />
            <h1 className="h-title">
              {correct}/{questions.length} bonnes réponses
            </h1>
            <p className="muted">{correct === questions.length ? 'Parfait ! Ta série continue.' : 'Les explications restent en tête, c’est ça qui compte. À demain !'}</p>
            <motion.button className="btn btn-primary" whileTap={{ scale: 0.96 }} onClick={() => navigate('/')}>
              Retour à l’accueil
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
