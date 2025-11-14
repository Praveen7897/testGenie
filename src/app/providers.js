'use client';

import { DashboardProvider } from './dashboard/DashboardContext';

export function AppProviders({ children }) {
  return <DashboardProvider>{children}</DashboardProvider>;
}
