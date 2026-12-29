import { useQuery } from '@tanstack/react-query';
import { api } from './client';

/** New requests and reports show up without a reload. */
const LIVE = { refetchInterval: 60_000 } as const;

export const useDesk = () =>
  useQuery({ queryKey: ['doctor', 'desk'], queryFn: api.doctor.desk, ...LIVE });

export const useOverview = () =>
  useQuery({ queryKey: ['admin', 'overview'], queryFn: api.admin.overview, ...LIVE });
