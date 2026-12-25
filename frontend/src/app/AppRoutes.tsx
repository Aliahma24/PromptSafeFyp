import { Routes, Route } from 'react-router-dom';
import { AppLayout } from './layout/AppLayout';
import { HomePage } from '@/features/home/view/HomePage';
import { ApprovalsPage } from '@/features/approvals/view/ApprovalsPage';
import { BackupsPage } from '@/features/snapshots/view/BackupsPage';
import { ActivityLogPage } from '@/features/audit/view/ActivityLogPage';
import { HowItWorksPage } from '@/features/marketing/HowItWorksPage';
import { CaseStudiesPage } from '@/features/marketing/CaseStudiesPage';
import { CaseStudyDetailPage } from '@/features/marketing/CaseStudyDetailPage';
import { AuthPage } from '@/features/auth/AuthPage';
import { RequireAuth } from '@/features/auth/RequireAuth';

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/how-it-works" element={<HowItWorksPage />} />
        <Route path="/case-studies" element={<CaseStudiesPage />} />
        <Route path="/case-studies/:slug" element={<CaseStudyDetailPage />} />
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/signup" element={<AuthPage mode="signup" />} />
        <Route
          path="/approvals"
          element={
            <RequireAuth>
              <ApprovalsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/backups"
          element={
            <RequireAuth>
              <BackupsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/activity"
          element={
            <RequireAuth>
              <ActivityLogPage />
            </RequireAuth>
          }
        />
      </Route>
    </Routes>
  );
}
