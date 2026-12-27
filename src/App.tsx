import React from 'react';
import { SessionProvider, useSession } from './context/SessionContext';
import { Layout } from './components/Layout';
import { LandingPage } from './pages/LandingPage';
import { SetupWizard } from './pages/SetupWizard';
import { WarmupGamePage } from './pages/WarmupGamePage';
import { BriefingPage } from './pages/BriefingPage';
import { InterviewRoomPage } from './pages/InterviewRoomPage';
import { FeedbackReportPage } from './pages/FeedbackReportPage';
import { RetryQuestionsPage } from './pages/RetryQuestionsPage';

const AppRouter: React.FC = () => {
  const { screen } = useSession();

  switch (screen) {
    case 'setup':
      return <SetupWizard />;
    case 'warmup':
      return <WarmupGamePage />;
    case 'briefing':
      return <BriefingPage />;
    case 'room':
      return <InterviewRoomPage />;
    case 'report':
      return <FeedbackReportPage />;
    case 'retry':
      return <RetryQuestionsPage />;
    case 'landing':
    default:
      return <LandingPage />;
  }
};

export default function App() {
  return (
    <SessionProvider>
      <Layout>
        <AppRouter />
      </Layout>
    </SessionProvider>
  );
}
