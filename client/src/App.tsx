import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AmbientBackground } from './components/shared/AmbientBackground';
import { PageLoader } from './components/shared/PageLoader';
import { RoleGuard } from './components/shared/RoleGuard';
import { AuthProvider } from './lib/auth';
import { ThemeProvider } from './lib/theme';
import AuditorConsolePage from './pages/AuditorConsolePage';
import DashboardPage from './pages/DashboardPage';
import DocsPage from './pages/DocsPage';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import PledgeWorkflowPage from './pages/PledgeWorkflowPage';
import ReceiptDetailPage from './pages/ReceiptDetailPage';
import ReceiptsListPage from './pages/ReceiptsListPage';
import SettingsPage from './pages/SettingsPage';
import VerifyPortalPage from './pages/VerifyPortalPage';
import WarehouseConsolePage from './pages/WarehouseConsolePage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

export default function App() {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <BrowserRouter>
            <AmbientBackground />
            <PageLoader />
            <div className="relative z-10">
              <Routes>
                {/* Public routes */}
                <Route path="/" element={<LandingPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/verify" element={<VerifyPortalPage />} />
                <Route path="/docs" element={<DocsPage />} />

                {/* Authenticated routes */}
                <Route
                  path="/dashboard"
                  element={
                    <RoleGuard allowed={['lender']}>
                      <DashboardPage />
                    </RoleGuard>
                  }
                />
                <Route
                  path="/receipts"
                  element={
                    <RoleGuard>
                      <ReceiptsListPage />
                    </RoleGuard>
                  }
                />
                <Route
                  path="/receipts/:id"
                  element={
                    <RoleGuard>
                      <ReceiptDetailPage />
                    </RoleGuard>
                  }
                />
                <Route
                  path="/pledges/new"
                  element={
                    <RoleGuard allowed={['lender']}>
                      <PledgeWorkflowPage />
                    </RoleGuard>
                  }
                />
                <Route
                  path="/pledges/:id"
                  element={
                    <RoleGuard>
                      <PledgeWorkflowPage />
                    </RoleGuard>
                  }
                />
                <Route
                  path="/warehouse"
                  element={
                    <RoleGuard allowed={['warehouse']}>
                      <WarehouseConsolePage />
                    </RoleGuard>
                  }
                />
                <Route
                  path="/audit"
                  element={
                    <RoleGuard allowed={['auditor']}>
                      <AuditorConsolePage />
                    </RoleGuard>
                  }
                />
                <Route
                  path="/settings"
                  element={
                    <RoleGuard>
                      <SettingsPage />
                    </RoleGuard>
                  }
                />

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </div>
          </BrowserRouter>
        </AuthProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
