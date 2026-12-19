import { ChatPanel } from '../components/ChatPanel';
import { useApp } from '../store';

export default function Assistant() {
  const { stats } = useApp();
  return (
    <div className="assistant-page">
      <ChatPanel
        big
        intro={`Salut ${stats?.user.name ?? ''} ! Pose-moi n’importe quelle question sur React. Je compare avec Twig et jQuery quand ça aide.`}
        suggestions={['Explique-moi les Server Components comme si j’étais en Twig', 'Quoi de neuf dans React 19 ?', 'useMemo, j’en ai encore besoin ?', 'Un exercice sur useEffect']}
      />
    </div>
  );
}
