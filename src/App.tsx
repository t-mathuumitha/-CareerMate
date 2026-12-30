import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { ThemeProvider } from './contexts/ThemeContext'
import { ToastProvider } from './contexts/ToastContext'
import { DesignShowcasePage } from './pages/DesignShowcasePage'
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage'
import { AdminAssessmentsPage } from './pages/admin/AdminAssessmentsPage'
import { AdminEditQuestionPage } from './pages/admin/AdminEditQuestionPage'
import { AdminJobDescriptionsPage } from './pages/admin/AdminJobDescriptionsPage'
import { AdminResourcesPage } from './pages/admin/AdminResourcesPage'
import { AdminRolesPage } from './pages/admin/AdminRolesPage'
import { AdminSkillApprovalPage } from './pages/admin/AdminSkillApprovalPage'
import { AdminSkillExtractionPage } from './pages/admin/AdminSkillExtractionPage'
import { AdminStudentsPage } from './pages/admin/AdminStudentsPage'
import { AdminLoginPage } from './pages/public/AdminLoginPage'
import { LandingPage } from './pages/public/LandingPage'
import { LoginPage } from './pages/public/LoginPage'
import { RegisterPage } from './pages/public/RegisterPage'
import { AssessmentCompletePage } from './pages/student/AssessmentCompletePage'
import { AssessmentIntroPage } from './pages/student/AssessmentIntroPage'
import { AssessmentResultsPage } from './pages/student/AssessmentResultsPage'
import { AssessmentRunnerPage } from './pages/student/AssessmentRunnerPage'
import { CareerRolePage } from './pages/student/CareerRolePage'
import { DashboardPage } from './pages/student/DashboardPage'
import { MockInterviewPage } from './pages/student/MockInterviewPage'
import { NotesPage } from './pages/student/NotesPage'
import { OnboardingPage } from './pages/student/OnboardingPage'
import { ProfilePage } from './pages/student/ProfilePage'
import { ReportsPage } from './pages/student/ReportsPage'
import { ResourcesPage } from './pages/student/ResourcesPage'
import { ResumeAnalyzerPage } from './pages/student/ResumeAnalyzerPage'
import { RoadmapPage } from './pages/student/RoadmapPage'
import { SkillGapPage } from './pages/student/SkillGapPage'
import { ProtectedRoute } from './routes/ProtectedRoute'
import type { UserDTO } from './types/api'

function getAuthenticatedHome(user: UserDTO): string {
  if (user.role === 'admin') {
    return '/admin'
  }
  if (
    user.profile &&
    !user.profile.onboarding_completed &&
    !user.profile.selected_career_role_id
  ) {
    return '/onboarding'
  }
  return '/dashboard'
}

function EntryAuthLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface-main p-6">
      <div className="flex flex-col items-center gap-3 rounded-xl border border-border-subtle bg-surface-card px-8 py-6 shadow-card">
        <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-sage-wash border-t-accent" />
        <p className="text-sm font-medium text-content-primary">Loading your CareerMate workspace...</p>
      </div>
    </div>
  )
}

function EntryLoginRoute() {
  const { user, loading } = useAuth()
  if (loading) return <EntryAuthLoading />
  if (user) return <Navigate to={getAuthenticatedHome(user)} replace />
  return <LoginPage />
}

function AdminLoginRoute() {
  const { user, loading } = useAuth()
  if (loading) return <EntryAuthLoading />
  if (user) return <Navigate to={getAuthenticatedHome(user)} replace />
  return <AdminLoginPage />
}

export function AppRoutes() {
  return (
    <Routes>
      {/* Public & Auth Routes — Login is the default entry page at / */}
      <Route path="/" element={<EntryLoginRoute />} />
      <Route path="/login" element={<EntryLoginRoute />} />
      <Route path="/home" element={<LandingPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/admin/login" element={<AdminLoginRoute />} />
      <Route path="/design-system" element={<DesignShowcasePage />} />

      {/* Protected Student Routes */}
      <Route element={<ProtectedRoute requiredRole="student" />}>
        <Route path="/onboarding" element={<OnboardingPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/career-role" element={<CareerRolePage />} />
        <Route path="/assessment" element={<AssessmentIntroPage />} />
        <Route path="/assessment/attempt/:attemptId" element={<AssessmentRunnerPage />} />
        <Route path="/assessment/complete/:attemptId" element={<AssessmentCompletePage />} />
        <Route path="/assessment/results/:attemptId" element={<AssessmentResultsPage />} />
        <Route path="/skill-gap" element={<SkillGapPage />} />
        <Route path="/roadmap" element={<RoadmapPage />} />
        <Route path="/resume-analyzer" element={<ResumeAnalyzerPage />} />
        <Route path="/mock-interview" element={<MockInterviewPage />} />
        <Route path="/resources" element={<ResourcesPage />} />
        <Route path="/notes" element={<NotesPage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/profile" element={<ProfilePage initialSection="profile" />} />
        <Route path="/settings" element={<ProfilePage initialSection="settings" />} />
      </Route>

      {/* Protected Admin Console Routes */}
      <Route element={<ProtectedRoute requiredRole="admin" />}>
        <Route path="/admin" element={<AdminDashboardPage />} />
        <Route path="/admin/students" element={<AdminStudentsPage />} />
        <Route path="/admin/roles" element={<AdminRolesPage />} />
        <Route path="/admin/job-descriptions" element={<AdminJobDescriptionsPage />} />
        <Route path="/admin/skill-extraction" element={<AdminSkillExtractionPage />} />
        <Route path="/admin/skill-approval" element={<AdminSkillApprovalPage />} />
        <Route path="/admin/assessments" element={<AdminAssessmentsPage />} />
        <Route path="/admin/assessments/new" element={<AdminEditQuestionPage />} />
        <Route path="/admin/assessments/:questionId/edit" element={<AdminEditQuestionPage />} />
        <Route path="/admin/resources" element={<AdminResourcesPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter
            future={{
              v7_startTransition: true,
              v7_relativeSplatPath: true,
            }}
          >
            <AppRoutes />
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  )
}

export default App
