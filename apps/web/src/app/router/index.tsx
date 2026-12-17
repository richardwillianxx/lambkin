import type { ComponentType } from "react";
import {
  createBrowserRouter,
  Navigate,
  type RouteObject,
} from "react-router-dom";

import { AppLayout } from "@/app/layouts/app-layout";
import { ForbiddenPage } from "@/app/pages/forbidden-page";
import { NotFoundPage } from "@/app/pages/not-found-page";
import { RouteErrorPage } from "@/app/pages/route-error-page";
import { RequireAdmin, RequireAuth, RequireGuest } from "@/app/router/guards";

/**
 * Carrega a página sob demanda (code splitting por rota).
 * Cada página exporta um componente nomeado.
 */
function page<M extends Record<string, unknown>>(
  load: () => Promise<M>,
  name: keyof M,
): Pick<RouteObject, "lazy"> {
  return {
    lazy: async () => {
      const module = await load();
      return { Component: module[name] as ComponentType };
    },
  };
}

const devRoutes: RouteObject[] = import.meta.env.DEV
  ? [
      {
        path: "/dev/frontend-map",
        ...page(() => import("@/dev/frontend-map-page"), "FrontendMapPage"),
      },
      {
        path: "/design-system",
        ...page(() => import("@/app/pages/design-system-page"), "default"),
      },
    ]
  : [];

export const router = createBrowserRouter([
  {
    errorElement: <RouteErrorPage />,
    children: [
      ...devRoutes,
      { path: "/", element: <Navigate to="/feed" replace /> },
      { path: "/403", element: <ForbiddenPage /> },
      // Enquete pública: abre com ou sem login (link mandado no WhatsApp).
      {
        path: "/enquete/:token",
        ...page(
          () => import("@/features/polls/pages/public-poll-page"),
          "PublicPollPage",
        ),
      },

      // ---------------------------------------------------------- Públicas
      {
        element: <RequireGuest />,
        children: [
          {
            path: "/login",
            ...page(
              () => import("@/features/auth/pages/login-page"),
              "LoginPage",
            ),
          },
          {
            path: "/auth/forgot-password",
            ...page(
              () => import("@/features/auth/pages/forgot-password-page"),
              "ForgotPasswordPage",
            ),
          },
          {
            path: "/auth/reset-password",
            ...page(
              () => import("@/features/auth/pages/reset-password-page"),
              "ResetPasswordPage",
            ),
          },
          {
            path: "/auth/verify-code",
            ...page(
              () => import("@/features/auth/pages/verification-code-page"),
              "VerificationCodePage",
            ),
          },
          {
            path: "/convite/:token",
            ...page(
              () => import("@/features/invites/pages/accept-invite-page"),
              "AcceptInvitePage",
            ),
          },
          {
            path: "/auth/password-success",
            ...page(
              () => import("@/features/auth/pages/password-reset-success-page"),
              "PasswordResetSuccessPage",
            ),
          },
        ],
      },

      // ---------------------------------------------------------- Autenticadas
      {
        element: <RequireAuth />,
        children: [
          {
            // Impressão das fichas: tela cheia, sem menu.
            path: "/recitatives/print",
            ...page(
              () =>
                import("@/features/recitatives/pages/recitative-print-page"),
              "RecitativePrintPage",
            ),
          },
          {
            path: "/onboarding",
            ...page(
              () => import("@/features/onboarding/pages/onboarding-page"),
              "OnboardingPage",
            ),
          },
          {
            element: <AppLayout />,
            children: [
              {
                path: "/agenda",
                ...page(
                  () => import("@/features/agenda/pages/agenda-page"),
                  "AgendaPage",
                ),
              },
              {
                path: "/agenda/new",
                ...page(
                  () => import("@/features/agenda/pages/event-form-page"),
                  "NewEventPage",
                ),
              },
              {
                path: "/agenda/:eventId",
                ...page(
                  () => import("@/features/agenda/pages/event-details-page"),
                  "EventDetailsPage",
                ),
              },
              {
                path: "/agenda/:eventId/edit",
                ...page(
                  () => import("@/features/agenda/pages/event-form-page"),
                  "EditEventPage",
                ),
              },
              {
                path: "/polls",
                ...page(
                  () => import("@/features/polls/pages/polls-page"),
                  "PollsPage",
                ),
              },
              {
                path: "/polls/new",
                ...page(
                  () => import("@/features/polls/pages/new-poll-page"),
                  "NewPollPage",
                ),
              },
              {
                path: "/videos",
                ...page(
                  () => import("@/features/videos/pages/videos-page"),
                  "VideosPage",
                ),
              },
              {
                path: "/videos/new",
                ...page(
                  () => import("@/features/videos/pages/video-form-page"),
                  "NewVideoPage",
                ),
              },
              {
                path: "/videos/organize",
                ...page(
                  () => import("@/features/videos/pages/organize-videos-page"),
                  "OrganizeVideosPage",
                ),
              },
              {
                path: "/videos/:videoId/edit",
                ...page(
                  () => import("@/features/videos/pages/video-form-page"),
                  "EditVideoPage",
                ),
              },
              {
                path: "/notifications",
                ...page(
                  () =>
                    import("@/features/notifications/pages/notifications-page"),
                  "NotificationsPage",
                ),
              },
              {
                path: "/feed",
                ...page(
                  () => import("@/features/feed/pages/feed-page"),
                  "FeedPage",
                ),
              },

              {
                path: "/posts",
                ...page(
                  () => import("@/features/posts/pages/posts-page"),
                  "PostsPage",
                ),
              },
              {
                path: "/posts/new",
                ...page(
                  () => import("@/features/posts/pages/new-post-page"),
                  "NewPostPage",
                ),
              },
              {
                path: "/posts/:postId",
                ...page(
                  () => import("@/features/posts/pages/post-details-page"),
                  "PostDetailsPage",
                ),
              },
              {
                path: "/posts/:postId/edit",
                ...page(
                  () => import("@/features/posts/pages/edit-post-page"),
                  "EditPostPage",
                ),
              },

              {
                path: "/quizzes",
                ...page(
                  () => import("@/features/quizzes/pages/quizzes-page"),
                  "QuizzesPage",
                ),
              },
              {
                path: "/quizzes/new",
                ...page(
                  () => import("@/features/quizzes/pages/quiz-form-page"),
                  "NewQuizPage",
                ),
              },
              {
                path: "/quizzes/:quizId",
                ...page(
                  () => import("@/features/quizzes/pages/quiz-details-page"),
                  "QuizDetailsPage",
                ),
              },
              {
                path: "/quizzes/:quizId/edit",
                ...page(
                  () => import("@/features/quizzes/pages/quiz-form-page"),
                  "EditQuizPage",
                ),
              },
              {
                path: "/quizzes/:quizId/questions",
                ...page(
                  () => import("@/features/quizzes/pages/quiz-questions-page"),
                  "QuizQuestionsPage",
                ),
              },
              {
                path: "/quizzes/:quizId/play",
                ...page(
                  () => import("@/features/quizzes/pages/quiz-play-page"),
                  "QuizPlayPage",
                ),
              },
              {
                path: "/quizzes/:quizId/completed",
                ...page(
                  () => import("@/features/quizzes/pages/quiz-completed-page"),
                  "QuizCompletedPage",
                ),
              },
              {
                path: "/quizzes/:quizId/attempts/:attemptId",
                ...page(
                  () => import("@/features/quizzes/pages/quiz-result-page"),
                  "QuizResultPage",
                ),
              },

              {
                path: "/ranking",
                ...page(
                  () => import("@/features/ranking/pages/ranking-page"),
                  "RankingPage",
                ),
              },

              {
                path: "/recitatives",
                ...page(
                  () => import("@/features/recitatives/pages/recitatives-page"),
                  "RecitativesPage",
                ),
              },
              {
                path: "/recitatives/new",
                ...page(
                  () =>
                    import("@/features/recitatives/pages/recitative-form-page"),
                  "NewRecitativePage",
                ),
              },
              {
                path: "/recitatives/designs",
                ...page(
                  () =>
                    import("@/features/sheet-designs/pages/sheet-designs-page"),
                  "SheetDesignsPage",
                ),
              },
              {
                path: "/recitatives/designs/new",
                ...page(
                  () =>
                    import("@/features/sheet-designs/pages/sheet-design-editor-page"),
                  "NewSheetDesignPage",
                ),
              },
              {
                path: "/recitatives/designs/:designId/edit",
                ...page(
                  () =>
                    import("@/features/sheet-designs/pages/sheet-design-editor-page"),
                  "EditSheetDesignPage",
                ),
              },
              {
                path: "/recitatives/:recitativeId",
                ...page(
                  () =>
                    import("@/features/recitatives/pages/recitative-details-page"),
                  "RecitativeDetailsPage",
                ),
              },
              {
                path: "/recitatives/:recitativeId/edit",
                ...page(
                  () =>
                    import("@/features/recitatives/pages/recitative-form-page"),
                  "EditRecitativePage",
                ),
              },

              {
                path: "/profile",
                ...page(
                  () => import("@/features/profile/pages/profile-page"),
                  "ProfilePage",
                ),
              },
              {
                path: "/profile/edit",
                ...page(
                  () => import("@/features/profile/pages/edit-profile-page"),
                  "EditProfilePage",
                ),
              },
              {
                path: "/profile/password",
                ...page(
                  () => import("@/features/profile/pages/change-password-page"),
                  "ChangePasswordPage",
                ),
              },

              {
                element: <RequireAdmin />,
                children: [
                  {
                    path: "/admin",
                    ...page(
                      () =>
                        import("@/features/administration/pages/administration-page"),
                      "AdministrationPage",
                    ),
                  },
                  {
                    path: "/admin/audit",
                    ...page(
                      () =>
                        import("@/features/administration/pages/audit-page"),
                      "AuditPage",
                    ),
                  },
                  {
                    path: "/admin/users",
                    ...page(
                      () =>
                        import("@/features/administration/pages/users-page"),
                      "UsersPage",
                    ),
                  },
                  {
                    path: "/admin/congregations",
                    ...page(
                      () =>
                        import("@/features/congregations/pages/congregations-page"),
                      "CongregationsPage",
                    ),
                  },
                  {
                    path: "/admin/people",
                    ...page(
                      () => import("@/features/people/pages/people-page"),
                      "PeoplePage",
                    ),
                  },
                  {
                    path: "/admin/people/new",
                    ...page(
                      () => import("@/features/people/pages/person-form-page"),
                      "NewPersonPage",
                    ),
                  },
                  {
                    path: "/admin/people/:personId",
                    ...page(
                      () =>
                        import("@/features/people/pages/person-details-page"),
                      "PersonDetailsPage",
                    ),
                  },
                  {
                    path: "/admin/people/:personId/edit",
                    ...page(
                      () => import("@/features/people/pages/person-form-page"),
                      "EditPersonPage",
                    ),
                  },
                  {
                    path: "/admin/invites",
                    ...page(
                      () => import("@/features/invites/pages/invites-page"),
                      "InvitesPage",
                    ),
                  },
                  {
                    path: "/admin/moderation",
                    ...page(
                      () =>
                        import("@/features/moderation/pages/moderation-page"),
                      "ModerationPage",
                    ),
                  },
                  {
                    path: "/admin/image-authorizations",
                    ...page(
                      () =>
                        import("@/features/image-authorizations/pages/image-authorizations-page"),
                      "ImageAuthorizationsPage",
                    ),
                  },
                ],
              },
            ],
          },
        ],
      },

      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);
