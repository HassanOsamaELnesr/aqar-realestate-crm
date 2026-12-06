import { Routes } from '@angular/router';
import { adminGuard, authGuard, guestGuard } from './core/auth.service';
import { Landing } from './features/landing/landing';

export const routes: Routes = [
  {
    path: '',
    component: Landing,
    title: 'Aqar — CRM for Egyptian real-estate brokerages',
  },
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/login').then((m) => m.Login),
    title: 'Sign in · Aqar',
  },
  {
    path: 'signup',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/signup').then((m) => m.Signup),
    title: 'Create workspace · Aqar',
  },
  {
    path: 'onboarding',
    canActivate: [authGuard],
    loadComponent: () => import('./features/onboarding/onboarding').then((m) => m.Onboarding),
    title: 'Set up · Aqar',
  },
  {
    path: 'listings',
    loadComponent: () => import('./features/portal/portal').then((m) => m.Portal),
    title: 'Listings · Dar El Nil Properties',
  },
  {
    path: 'app',
    canActivate: [authGuard],
    loadComponent: () => import('./features/shell/shell').then((m) => m.Shell),
    children: [
      {
        path: '',
        loadComponent: () => import('./features/overview/overview').then((m) => m.Overview),
        title: 'Overview · Aqar',
      },
      {
        path: 'pipeline',
        loadComponent: () => import('./features/pipeline/pipeline').then((m) => m.Pipeline),
        title: 'Pipeline · Aqar',
      },
      {
        path: 'leads',
        loadComponent: () => import('./features/leads/leads').then((m) => m.Leads),
        title: 'Leads · Aqar',
      },
      {
        path: 'leads/:id',
        loadComponent: () => import('./features/leads/leads').then((m) => m.Leads),
        title: 'Lead · Aqar',
      },
      {
        path: 'listings',
        loadComponent: () => import('./features/listings/listings').then((m) => m.Listings),
        title: 'Listings · Aqar',
      },
      {
        path: 'viewings',
        loadComponent: () => import('./features/viewings/viewings').then((m) => m.Viewings),
        title: 'Viewings · Aqar',
      },
      {
        path: 'team',
        canActivate: [adminGuard],
        loadComponent: () => import('./features/team/team').then((m) => m.Team),
        title: 'Team · Aqar',
      },
      {
        path: 'settings',
        loadComponent: () => import('./features/settings/settings').then((m) => m.Settings),
        title: 'Settings · Aqar',
      },
    ],
  },
  {
    path: '**',
    loadComponent: () => import('./features/not-found').then((m) => m.NotFound),
    title: 'Not found · Aqar',
  },
];
