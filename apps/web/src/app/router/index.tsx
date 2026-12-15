import { createBrowserRouter, Navigate } from "react-router-dom";

import { AppLayout } from "@/app/layouts/app-layout";
import DesignSystemPage from "@/app/pages/design-system-page";
import { ForbiddenPage } from "@/app/pages/forbidden-page";
import { LoadingPage } from "@/app/pages/loading-page";
import { NotFoundPage } from "@/app/pages/not-found-page";
import { AdministrationPage } from "@/features/administration/pages/administration-page";
import { AuditPage } from "@/features/administration/pages/audit-page";
import {
  EditUserPage,
  NewUserPage,
} from "@/features/administration/pages/user-form-page";
import { UserDetailsPage } from "@/features/administration/pages/user-details-page";
import { UsersPage } from "@/features/administration/pages/users-page";
import { ForgotPasswordPage } from "@/features/auth/pages/forgot-password-page";
import { LoginPage } from "@/features/auth/pages/login-page";
import { PasswordResetSuccessPage } from "@/features/auth/pages/password-reset-success-page";
import { ResetPasswordPage } from "@/features/auth/pages/reset-password-page";
import { VerificationCodePage } from "@/features/auth/pages/verification-code-page";
import { FeedPage } from "@/features/feed/pages/feed-page";
import { ImageAuthorizationDetailsPage } from "@/features/image-authorizations/pages/image-authorization-details-page";
import { ImageAuthorizationFormPage } from "@/features/image-authorizations/pages/image-authorization-form-page";
import { ImageAuthorizationsPage } from "@/features/image-authorizations/pages/image-authorizations-page";
import { OnboardingPage } from "@/features/onboarding/pages/onboarding-page";
import {
  EditPersonPage,
  NewPersonPage,
} from "@/features/people/pages/person-form-page";
import { PersonDetailsPage } from "@/features/people/pages/person-details-page";
import { PeoplePage } from "@/features/people/pages/people-page";
import { ChangePasswordPage } from "@/features/profile/pages/change-password-page";
import { EditProfilePage } from "@/features/profile/pages/edit-profile-page";
import { ProfilePage } from "@/features/profile/pages/profile-page";
import { EditPostPage } from "@/features/posts/pages/edit-post-page";
import { NewPostPage } from "@/features/posts/pages/new-post-page";
import { PostDetailsPage } from "@/features/posts/pages/post-details-page";
import { PostsPage } from "@/features/posts/pages/posts-page";
import { QuizCompletedPage } from "@/features/quizzes/pages/quiz-completed-page";
import { QuizDetailsPage } from "@/features/quizzes/pages/quiz-details-page";
import { QuizFormPage } from "@/features/quizzes/pages/quiz-form-page";
import { QuizPlayPage } from "@/features/quizzes/pages/quiz-play-page";
import { QuizQuestionsPage } from "@/features/quizzes/pages/quiz-questions-page";
import { QuizResultPage } from "@/features/quizzes/pages/quiz-result-page";
import { QuizzesPage } from "@/features/quizzes/pages/quizzes-page";
import { AchievementPage } from "@/features/ranking/pages/achievement-page";
import { RankingPage } from "@/features/ranking/pages/ranking-page";
import { RecitativeDetailsPage } from "@/features/recitatives/pages/recitative-details-page";
import { RecitativeFormPage } from "@/features/recitatives/pages/recitative-form-page";
import { RecitativesPage } from "@/features/recitatives/pages/recitatives-page";

export const router = createBrowserRouter([
  ...(import.meta.env.DEV
    ? [
        {
          path: "/dev/frontend-map",
          lazy: async () => {
            const { FrontendMapPage } = await import("@/dev/frontend-map-page");
            return { Component: FrontendMapPage };
          },
        },
      ]
    : []),
  {
    path: "/",
    element: <Navigate to="/feed" replace />,
  },
  {
    path: "/login",
    element: <LoginPage />,
  },
  {
    path: "/auth/forgot-password",
    element: <ForgotPasswordPage />,
  },
  {
    path: "/auth/verify-code",
    element: <VerificationCodePage />,
  },
  {
    path: "/auth/reset-password",
    element: <ResetPasswordPage />,
  },
  {
    path: "/auth/password-success",
    element: <PasswordResetSuccessPage />,
  },
  {
    path: "/onboarding",
    element: <OnboardingPage />,
  },
  {
    path: "/loading",
    element: <LoadingPage />,
  },
  {
    path: "/403",
    element: <ForbiddenPage />,
  },
  {
    path: "/design-system",
    element: <DesignSystemPage />,
  },
  {
    element: <AppLayout />,
    children: [
      {
        path: "/feed",
        element: <FeedPage />,
      },
      {
        path: "/posts",
        element: <PostsPage />,
      },
      {
        path: "/posts/new",
        element: <NewPostPage />,
      },
      {
        path: "/posts/:postId",
        element: <PostDetailsPage />,
      },
      {
        path: "/posts/:postId/edit",
        element: <EditPostPage />,
      },
      {
        path: "/quizzes",
        element: <QuizzesPage />,
      },
      {
        path: "/quizzes/new",
        element: <QuizFormPage />,
      },
      {
        path: "/quizzes/:quizId/edit",
        element: <QuizFormPage />,
      },
      {
        path: "/quizzes/new/questions",
        element: <QuizQuestionsPage />,
      },
      {
        path: "/quizzes/:quizId/questions",
        element: <QuizQuestionsPage />,
      },
      {
        path: "/quizzes/:quizId/play",
        element: <QuizPlayPage />,
      },
      {
        path: "/quizzes/:quizId/completed",
        element: <QuizCompletedPage />,
      },
      {
        path: "/quizzes/:quizId/result",
        element: <QuizResultPage />,
      },
      {
        path: "/quizzes/:quizId",
        element: <QuizDetailsPage />,
      },
      {
        path: "/ranking",
        element: <RankingPage />,
      },
      {
        path: "/achievement",
        element: <AchievementPage />,
      },
      {
        path: "/recitatives",
        element: <RecitativesPage />,
      },
      {
        path: "/recitatives/new",
        element: <RecitativeFormPage />,
      },
      {
        path: "/recitatives/:recitativeId/edit",
        element: <RecitativeFormPage />,
      },
      {
        path: "/recitatives/:recitativeId",
        element: <RecitativeDetailsPage />,
      },
      {
        path: "/profile",
        element: <ProfilePage />,
      },
      {
        path: "/profile/edit",
        element: <EditProfilePage />,
      },
      {
        path: "/profile/password",
        element: <ChangePasswordPage />,
      },
      {
        path: "/admin",
        element: <AdministrationPage />,
      },
      {
        path: "/admin/people",
        element: <PeoplePage />,
      },
      {
        path: "/admin/people/new",
        element: <NewPersonPage />,
      },
      {
        path: "/admin/people/:personId",
        element: <PersonDetailsPage />,
      },
      {
        path: "/admin/people/:personId/edit",
        element: <EditPersonPage />,
      },
      {
        path: "/admin/users",
        element: <UsersPage />,
      },
      {
        path: "/admin/users/new",
        element: <NewUserPage />,
      },
      {
        path: "/admin/users/:userId",
        element: <UserDetailsPage />,
      },
      {
        path: "/admin/users/:userId/edit",
        element: <EditUserPage />,
      },
      {
        path: "/admin/image-authorizations",
        element: <ImageAuthorizationsPage />,
      },
      {
        path: "/admin/image-authorizations/new",
        element: <ImageAuthorizationFormPage />,
      },
      {
        path: "/admin/image-authorizations/:authorizationId",
        element: <ImageAuthorizationDetailsPage />,
      },
      {
        path: "/admin/image-authorizations/:authorizationId/edit",
        element: <ImageAuthorizationFormPage />,
      },
      {
        path: "/admin/audit",
        element: <AuditPage />,
      },
    ],
  },
  {
    path: "*",
    element: <NotFoundPage />,
  },
]);
