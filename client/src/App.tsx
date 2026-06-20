// client/src/App.tsx
import { Routes, Route } from 'react-router-dom';
import { useGame } from './hooks/useGame';
import { useGameStore } from './store/gameStore';
import HomePage from './components/Home/HomePage';
import LobbyPage from './components/Lobby/LobbyPage';
import GamePage from './components/Game/GamePage';
import WinScreen from './components/WinScreen/WinScreen';
import LeaderboardPage from './pages/Leaderboard';
import ToastContainer from './components/ui/ToastContainer';

export default function App() {
  useGame();
  const appPhase = useGameStore((s) => s.appPhase);

  const renderPhase = () => {
    switch (appPhase) {
      case 'lobby': return <LobbyPage />;
      case 'game': return <GamePage />;
      case 'win': return <WinScreen />;
      default: return <HomePage />;
    }
  };

  return (
    <div className="min-h-dvh bg-pitch-900">
      <Routes>
        <Route path="/leaderboard" element={<LeaderboardPage />} />
        <Route path="*" element={renderPhase()} />
      </Routes>
      <ToastContainer />
    </div>
  );
}
