import { lazy, Suspense, type ReactNode } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import { AppShell } from '@/shared/ui/AppShell';
import { Skeleton } from '@/shared/ui/Card';

const HomePage = lazy(() => import('@/features/home/HomePage').then((m) => ({ default: m.HomePage })));
const TutorListPage = lazy(() => import('@/features/tutors/TutorListPage').then((m) => ({ default: m.TutorListPage })));
const TutorProfilePage = lazy(() =>
  import('@/features/tutors/TutorProfilePage').then((m) => ({ default: m.TutorProfilePage })),
);
const StyleGuidePage = lazy(() => import('@/shared/ui/StyleGuidePage').then((m) => ({ default: m.StyleGuidePage })));
const SimplePage = lazy(() => import('@/features/content/SimplePage').then((m) => ({ default: m.SimplePage })));
const NotFoundPage = lazy(() => import('./NotFoundPage').then((m) => ({ default: m.NotFoundPage })));
const ServerErrorPage = lazy(() => import('./ServerErrorPage').then((m) => ({ default: m.ServerErrorPage })));

function Route({ children }: { children: ReactNode }) {
  return <Suspense fallback={<PageSkeleton />}>{children}</Suspense>;
}

function PageSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true">
      <Skeleton className="h-10 w-2/3" />
      <Skeleton className="h-5 w-1/2" />
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <Skeleton className="h-44" />
        <Skeleton className="h-44" />
        <Skeleton className="h-44" />
      </div>
    </div>
  );
}

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    errorElement: (
      <Route>
        <ServerErrorPage />
      </Route>
    ),
    children: [
      { index: true, element: <Route><HomePage /></Route> },
      { path: 'tutors', element: <Route><TutorListPage /></Route> },
      { path: 'tutors/:id', element: <Route><TutorProfilePage /></Route> },
      { path: 'style-guide', element: <Route><StyleGuidePage /></Route> },
      { path: 'courses', element: <Route><SimplePage variant="courses" /></Route> },
      { path: 'bookings', element: <Route><SimplePage variant="bookings" /></Route> },
      { path: 'payments', element: <Route><SimplePage variant="payments" /></Route> },
      { path: 'referrals', element: <Route><SimplePage variant="referrals" /></Route> },
      { path: 'help', element: <Route><SimplePage variant="help" /></Route> },
      { path: 'legal/terms', element: <Route><SimplePage variant="terms" /></Route> },
      { path: 'legal/privacy', element: <Route><SimplePage variant="privacy" /></Route> },
      { path: 'error', element: <Route><ServerErrorPage /></Route> },
      { path: '*', element: <Route><NotFoundPage /></Route> },
    ],
  },
]);
