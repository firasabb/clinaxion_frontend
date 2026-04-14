import React, { useEffect, useMemo, useState } from "react";
import { Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { AuthFlowScreens } from "./components/AuthFlowScreens";
import { LandingPage } from "./components/LandingPage";
import { DashboardView } from "./components/DashboardView";
import { PublicProfileView } from "./components/PublicProfileView";
import { ProjectsPage } from "./components/annotation/ProjectsPage";
import { ProjectPage } from "./components/annotation/ProjectPage";
import { PrivacyPolicy } from "./components/pages/PrivacyPolicy";
import { TermsOfService } from "./components/pages/TermsOfService";
import { CookieConsent } from "./components/pages/CookieConsent";
import { HipaaNotice } from "./components/pages/HipaaNotice";
import { AdminProjects } from "./components/admin/Projects";
import { AddProject } from "./components/admin/AddProject";
import { AddTask } from "./components/admin/AddTask";
import { AdminUsers } from "./components/admin/Users";
import { AdminSubmissions } from "./components/admin/Submissions";
import { ManageSubmission } from "./components/admin/ManageSubmission";
import { AddJob } from "./components/admin/AddJob";
import { AddJobTask } from "./components/admin/AddJobTask";
import { EditJob } from "./components/admin/EditJob";
import { EditTask } from "./components/admin/EditTask";
import { EditProject } from "./components/admin/EditProject";
import { ProjectMembers } from "./components/admin/ProjectMembers";
import { Prerequisites } from "./components/admin/Prerequisites";
import { EditPrerequisiteTemplate } from "./components/admin/EditPrerequisiteTemplate";
import { AssetQueue } from "./components/admin/AssetQueue";
import { AssetReview } from "./components/admin/AssetReview";
import { Messages } from "./components/admin/Messages";
import { TaskWorkspace } from "./components/workspace/TaskWorkspace";
import type { DashboardPage } from "./components/DashboardSidebar";
import {
  type AuthState,
  type OnboardingData,
  type UserData,
  defaultData,
} from "./types/app";
import { apiFetch } from "./lib/apiFetch";

const STORAGE_KEY = import.meta.env.STORAGE_KEY || "ClinAxion-data";
const AUTH_KEY = import.meta.env.AUTH_KEY || "ClinAxion-auth";

const getFlowFromOnBoardingStep = (onBoardingStep: number): "onboarding-1" | "onboarding-2" | "onboarding-3" => {
  const step = Number.isFinite(onBoardingStep) ? Math.floor(onBoardingStep) : 0;
  if (step <= 1) return "onboarding-1";
  if (step === 2) return "onboarding-2";
  return "onboarding-3";
};

const pageToRoute = (page: DashboardPage): string => {
  if (page === "profile") return "/profile";
  return "/projects";
};

export default function App() {
  const navigate = useNavigate();

  const [authState, setAuthState] = useState<AuthState>({
    isAuthenticated: false,
    userId: null,
    userName: null,
  });
  const [userRole, setUserRole] = useState<string | null>(null);
  const [isAuthChecking, setIsAuthChecking] = useState(true);
  const [data, setData] = useState<UserData>(defaultData);
  const [editProfileOpen, setEditProfileOpen] = useState(false);

  const [tempIdentifier, setTempIdentifier] = useState("");
  const [tempMethod, setTempMethod] = useState<"email" | "phone">("email");
  const [tempIsNewUser, setTempIsNewUser] = useState(false);
  const [tempUserId, setTempUserId] = useState("");
  const [onboardingData, setOnboardingData] = useState<OnboardingData>({});
  const [isOnboardingCompleted, setIsOnboardingCompleted] = useState(true);
  const [currentOnboardingStep, setCurrentOnboardingStep] = useState(1);

  const authScreensProps = useMemo(
    () => ({
      tempIdentifier,
      tempMethod,
      tempIsNewUser,
      onLandingContinue: (identifier: string, method: "email" | "phone", isNewUser: boolean) => {
        setTempIdentifier(identifier);
        setTempMethod(method);
        setTempIsNewUser(isNewUser);
        navigate("/verify-otp", { replace: false });
      },
      onVerifyOtpBack: () => {
        setTempIdentifier("");
        navigate("/login", { replace: false });
      },
      onVerifyOtpSuccess: ({
        userId,
        userName,
        onBoardingStep,
        isOnboardingComplete,
        token,
      }: {
        userId: string;
        userName: string;
        onBoardingStep: number;
        isOnboardingComplete: boolean;
        token: string;
      }) => {
        setTempUserId(userId);
        setAuthState({ isAuthenticated: true, userId, userName });
        localStorage.setItem(AUTH_KEY, JSON.stringify({ token }));

        if (isOnboardingComplete) {
          setIsOnboardingCompleted(true);
          navigate("/projects", { replace: true });
          return;
        }

        setIsOnboardingCompleted(false);
        setCurrentOnboardingStep(onBoardingStep || 1);
        const flow = getFlowFromOnBoardingStep(onBoardingStep || 1);
        navigate(`/onboarding/${flow.split("-")[1]}`, { replace: true });
      },
      onPasswordBack: () => {
        navigate("/verify-otp", { replace: false });
      },
      onLoginSuccess: (userId: string, userName: string, token: string, onBoardingCompleted: boolean) => {
        setAuthState({ isAuthenticated: true, userId, userName });
        localStorage.setItem(AUTH_KEY, JSON.stringify({ token }));
        if (onBoardingCompleted) {
          navigate("/projects", { replace: true });
        } else {
          setIsOnboardingCompleted(false);
          navigate("/onboarding/1", { replace: true });
        }
      },
      onStartOnboarding: (userId: string) => {
        setTempUserId(userId);
        navigate("/onboarding/1", { replace: true });
      },
      onOnboarding1Next: (specialty: string) => {
        setOnboardingData((prev) => ({ ...prev, specialty }));
        navigate("/onboarding/2", { replace: false });
      },
      onOnboarding2Next: (profileData: {
        name: string;
        title: string;
        bio: string;
        city: string;
        state: string;
        country: string;
        email: string;
        username: string;
        birthday: string;
      }) => {
        setOnboardingData((prev) => ({
          ...prev,
          name: profileData.name,
          slogan: profileData.title,
          bio: profileData.bio,
          city: profileData.city,
          state: profileData.state,
          country: profileData.country,
          email: profileData.email,
          username: profileData.username,
          birthday: profileData.birthday,
        }));
        navigate("/onboarding/3", { replace: false });
      },
      onOnboarding3Next: (categories: string[]) => {
        setOnboardingData((prev) => ({ ...prev, categories }));
        const finalData: UserData = {
          user: {
            name: onboardingData.name || "Clinician",
            bio: onboardingData.bio || "",
            slogan: onboardingData.slogan || "",
          },
          specialty: onboardingData.specialty,
          followingCategories: categories,
          isPremium: false,
        };

        const storedUsers = localStorage.getItem("clinaxion-users");
        const users = storedUsers ? JSON.parse(storedUsers) : [];
        const userIndex = users.findIndex((u: { id?: string }) => u.id === tempUserId);

        if (userIndex !== -1) {
          users[userIndex] = {
            ...users[userIndex],
            name: onboardingData.name,
            onboardingComplete: true,
          };
          localStorage.setItem("clinaxion-users", JSON.stringify(users));
        }

        localStorage.setItem(`${STORAGE_KEY}-${tempUserId}`, JSON.stringify(finalData));

        toast.success("Welcome to ClinAxion!");
        setIsOnboardingCompleted(true);
        navigate("/projects", { replace: true });
      },
      onOnboarding4Complete: (_isPremium: boolean) => {
        toast.success("Welcome to ClinAxion!");
        setIsOnboardingCompleted(true);
        navigate("/projects", { replace: true });
      },
    }),
    [navigate, onboardingData, tempIdentifier, tempIsNewUser, tempMethod, tempUserId],
  );

  useEffect(() => {
    try {
      const stored = localStorage.getItem(AUTH_KEY);
      const parsed = stored ? (JSON.parse(stored) as { token?: string }) : null;
      const token = parsed?.token ?? null;
      if (token) {
        setAuthState({ isAuthenticated: true, userId: null, userName: null });
      } else {
        localStorage.removeItem(AUTH_KEY);
      }
    } catch (e) {
      console.error("Failed to load auth:", e);
      localStorage.removeItem(AUTH_KEY);
    } finally {
      setIsAuthChecking(false);
    }
  }, []);

  useEffect(() => {
    if (authState.isAuthenticated && authState.userId) {
      localStorage.setItem(`${STORAGE_KEY}-${authState.userId}`, JSON.stringify(data));
    }
  }, [data, authState.isAuthenticated, authState.userId]);

  useEffect(() => {
    const fetchCurrentUser = async () => {
      if (!authState.isAuthenticated) {
        return;
      }

      const backend = import.meta.env.VITE_BACKEND as string | undefined;
      if (!backend) {
        return;
      }

      try {
        const response = await apiFetch(`${backend.replace(/\/$/, "")}/api/users/me`);

        if (!response.ok) {
          throw new Error("Failed to fetch current user");
        }

        const payload = (await response.json().catch(() => ({}))) as {
          name?: string;
          bio?: string;
          slogan?: string;
          profilePicture?: string;
          username?: string;
          email?: string;
          birthday?: string;
          onboardingCompleted?: boolean;
          onBoardingCompleted?: boolean;
          onBoardingStep?: number;
          role?: string | null;
        };

        const user = payload;
        const completed = user?.onBoardingCompleted ?? false;
        const step = Number(user?.onBoardingStep ?? 1);

        setData((prev) => ({
          ...prev,
          user: {
            ...prev.user,
            name: user?.name ?? prev.user.name,
            bio: user?.bio ?? prev.user.bio,
            slogan: user?.slogan ?? prev.user.slogan,
            profilePicture: user?.profilePicture ?? prev.user.profilePicture,
            username: user?.username ?? prev.user.username,
            email: user?.email ?? prev.user.email,
            birthday: user?.birthday ?? prev.user.birthday,
          },
        }));

        setUserRole(payload.role ?? null);
        setIsOnboardingCompleted(Boolean(completed));
        setCurrentOnboardingStep(Number.isFinite(step) && step > 0 ? step : 1);
      } catch (error) {
        console.error("Failed to fetch user profile:", error);
      }
    };

    void fetchCurrentUser();
  }, [authState.isAuthenticated, authState.userId]);

  const handleLogout = () => {
    setAuthState({
      isAuthenticated: false,
      userId: null,
      userName: null,
    });
    localStorage.removeItem(AUTH_KEY);
    navigate("/", { replace: true });
    toast.success("Logged out successfully");
  };

  const handleDashboardNavigate = (page: DashboardPage) => {
    navigate(pageToRoute(page), { replace: false });
  };

  if (isAuthChecking) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Checking session...</p>
      </div>
    );
  }

  const requireAuth = (element: React.JSX.Element) =>
    authState.isAuthenticated ? element : <Navigate to="/" replace />;

  const requireAdmin = (element: React.JSX.Element) => {
    if (!authState.isAuthenticated) return <Navigate to="/" replace />;
    return userRole === "admin" ? element : <Navigate to="/projects" replace />;
  };

  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route
        path="/login"
        element={
          authState.isAuthenticated ? (
            <Navigate to="/dashboard" replace />
          ) : (
            <AuthFlowScreens authFlow="landing" {...authScreensProps} />
          )
        }
      />
      <Route
        path="/verify-otp"
        element={
          authState.isAuthenticated ? (
            <Navigate to="/dashboard" replace />
          ) : tempIdentifier ? (
            <AuthFlowScreens authFlow="verify-otp" {...authScreensProps} />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
      <Route
        path="/password"
        element={
          authState.isAuthenticated ? (
            <Navigate to="/dashboard" replace />
          ) : tempIdentifier ? (
            <AuthFlowScreens authFlow="password" {...authScreensProps} />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />

      <Route
        path="/onboarding/1"
        element={requireAuth(<AuthFlowScreens authFlow="onboarding-1" {...authScreensProps} />)}
      />
      <Route
        path="/onboarding/2"
        element={requireAuth(<AuthFlowScreens authFlow="onboarding-2" {...authScreensProps} />)}
      />
      <Route
        path="/onboarding/3"
        element={requireAuth(<AuthFlowScreens authFlow="onboarding-3" {...authScreensProps} />)}
      />
      <Route
        path="/onboarding/4"
        element={requireAuth(<AuthFlowScreens authFlow="onboarding-4" {...authScreensProps} />)}
      />

      <Route
        path="/profile"
        element={requireAuth(
          <DashboardView
            data={data}
            editProfileOpen={editProfileOpen}
            isOnboardingCompleted={isOnboardingCompleted}
            activePage="profile"
            onNavigate={handleDashboardNavigate}
            onLogout={handleLogout}
            onCompleteProfile={() => navigate(`/onboarding/${currentOnboardingStep}`, { replace: false })}
            onEditProfileOpenChange={setEditProfileOpen}
          />,
        )}
      />
      <Route path="/dashboard" element={<Navigate to="/projects" replace />} />
      <Route
        path="/projects"
        element={requireAuth(
          <ProjectsPage
            activePage="projects"
            onNavigate={handleDashboardNavigate}
            onLogout={handleLogout}
          />,
        )}
      />
      <Route
        path="/projects/:projectId"
        element={requireAuth(<ProjectPage />)}
      />
      <Route
        path="/tasks/:taskId"
        element={requireAuth(<TaskWorkspace />)}
      />
      <Route path="/profiles/u/:username" element={<PublicProfileView />} />

      <Route path="/pages/privacy-policy"   element={<PrivacyPolicy />} />
      <Route path="/pages/terms-of-service" element={<TermsOfService />} />
      <Route path="/pages/cookie-consent"   element={<CookieConsent />} />
      <Route path="/pages/hipaa-notice"     element={<HipaaNotice />} />

      {/* Admin routes — only accessible when role === "admin" */}
      <Route path="/admin"                               element={requireAdmin(<Navigate to="/admin/projects" replace />)} />
      <Route path="/admin/projects"                      element={requireAdmin(<AdminProjects onLogout={handleLogout} />)} />
      <Route path="/admin/projects/new"                  element={requireAdmin(<AddProject onLogout={handleLogout} />)} />
      <Route path="/admin/projects/:projectId/tasks/new"  element={requireAdmin(<AddTask onLogout={handleLogout} />)} />
      <Route path="/admin/projects/:projectId/jobs/new"   element={requireAdmin(<AddJob onLogout={handleLogout} />)} />
      <Route path="/admin/projects/:projectId/edit"       element={requireAdmin(<EditProject onLogout={handleLogout} />)} />
      <Route path="/admin/projects/:projectId/members"    element={requireAdmin(<ProjectMembers onLogout={handleLogout} />)} />
      <Route path="/admin/jobs/:jobId/edit"               element={requireAdmin(<EditJob onLogout={handleLogout} />)} />
      <Route path="/admin/jobs/:jobId/tasks/new"          element={requireAdmin(<AddJobTask onLogout={handleLogout} />)} />
      <Route path="/admin/tasks/:taskId/edit"             element={requireAdmin(<EditTask onLogout={handleLogout} />)} />
      <Route path="/admin/users"                         element={requireAdmin(<AdminUsers onLogout={handleLogout} />)} />
      <Route path="/admin/submissions"                   element={requireAdmin(<AdminSubmissions onLogout={handleLogout} />)} />
      <Route path="/admin/submissions/:submissionId"     element={requireAdmin(<ManageSubmission onLogout={handleLogout} />)} />
      <Route path="/admin/prerequisites"                                    element={requireAdmin(<Prerequisites onLogout={handleLogout} />)} />
      <Route path="/admin/prerequisites/templates/:templateId/edit"         element={requireAdmin(<EditPrerequisiteTemplate onLogout={handleLogout} />)} />
      <Route path="/admin/assets"                                           element={requireAdmin(<AssetQueue onLogout={handleLogout} />)} />
      <Route path="/admin/assets/:assetId"                                  element={requireAdmin(<AssetReview onLogout={handleLogout} />)} />
      <Route path="/admin/messages"                                         element={requireAdmin(<Messages onLogout={handleLogout} />)} />

      <Route
        path="*"
        element={<Navigate to={authState.isAuthenticated ? "/projects" : "/"} replace />}
      />

    </Routes>
  );
}
