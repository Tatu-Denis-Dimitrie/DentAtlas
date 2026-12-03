/**
 * Data hooks with a module-level cache (each resource is fetched once and shared by all components).
 * docs/SPEC.md §5.3.
 */
import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { api } from './client';
import type { Dentition, Overview, QuizQuestion, Tooth, ToothLayer, LayerKey } from '../types';

export interface Resource<T> {
  data: T | undefined;
  error: Error | undefined;
  loading: boolean;
  /** Forces a new request (keeps showing the previous data while loading). */
  reload: () => void;
}

interface Entry<T> {
  data: T | undefined;
  error: Error | undefined;
  loading: boolean;
  started: boolean;
  version: number;
  listeners: Set<() => void>;
  snapshot: { data: T | undefined; error: Error | undefined; loading: boolean };
}

const cache = new Map<string, Entry<unknown>>();

function getEntry<T>(key: string): Entry<T> {
  let e = cache.get(key) as Entry<T> | undefined;
  if (!e) {
    e = {
      data: undefined,
      error: undefined,
      loading: false,
      started: false,
      version: 0,
      listeners: new Set(),
      snapshot: { data: undefined, error: undefined, loading: true },
    };
    cache.set(key, e as Entry<unknown>);
  }
  return e;
}

function notify<T>(e: Entry<T>) {
  e.snapshot = { data: e.data, error: e.error, loading: e.loading };
  e.listeners.forEach((l) => l());
}

function load<T>(key: string, fetcher: () => Promise<T>, force = false): void {
  const e = getEntry<T>(key);
  if (e.started && !force) return;
  const firstStart = !e.started;
  e.started = true;
  e.loading = true;
  e.error = undefined;
  const version = ++e.version;
  // The initial snapshot already reports loading=true; notifying here could run during a render.
  if (!firstStart) notify(e);
  fetcher().then(
    (data) => {
      if (version !== e.version) return;
      e.data = data;
      e.loading = false;
      notify(e);
    },
    (error: Error) => {
      if (version !== e.version) return;
      e.error = error;
      e.loading = false;
      notify(e);
    },
  );
}

function useResource<T>(key: string, fetcher: () => Promise<T>): Resource<T> {
  const entry = getEntry<T>(key);
  const subscribe = useCallback(
    (l: () => void) => {
      entry.listeners.add(l);
      return () => {
        entry.listeners.delete(l);
      };
    },
    [entry],
  );
  // Kick off the request on first use (idempotent).
  if (!entry.started) load(key, fetcher);
  const snap = useSyncExternalStore(subscribe, () => entry.snapshot, () => entry.snapshot);
  const reload = useCallback(() => load(key, fetcher, true), [key, fetcher]);
  return { ...snap, reload };
}

const fetchAllTeeth = () => api.teeth('all');
const fetchLayers = () => api.layers();
const fetchOverview = () => api.overview();

/** Starts the main requests early (call once at startup). */
export function prefetchCoreData(): void {
  load('teeth:all', fetchAllTeeth);
  load('layers', fetchLayers);
  load('overview', fetchOverview);
}

/** All 52 teeth (32 permanent + 20 primary). */
export function useAllTeeth(): Resource<Tooth[]> {
  return useResource('teeth:all', fetchAllTeeth);
}

/** Teeth of one dentition, ordered by FDI. Derived from the shared "all" request. */
export function useTeeth(dentition: Dentition): Resource<Tooth[]> {
  const all = useAllTeeth();
  const data = useMemo(() => all.data?.filter((t) => t.dentition === dentition), [all.data, dentition]);
  return { ...all, data };
}

/** One tooth by FDI number (undefined while loading or when fdi is null/unknown). */
export function useTooth(fdi: number | null): Tooth | undefined {
  const all = useAllTeeth();
  return useMemo(() => (fdi == null ? undefined : all.data?.find((t) => t.fdi === fdi)), [all.data, fdi]);
}

export function useLayers(): Resource<ToothLayer[]> {
  return useResource('layers', fetchLayers);
}

/** Layer metadata as a lookup by key (undefined while loading). */
export function useLayerMap(): Partial<Record<LayerKey, ToothLayer>> | undefined {
  const { data } = useLayers();
  return useMemo(() => (data ? Object.fromEntries(data.map((l) => [l.key, l])) : undefined), [data]);
}

export function useOverview(): Resource<Overview> {
  return useResource('overview', fetchOverview);
}

/** A random set of quiz questions; `reload()` fetches a new random set. */
export function useQuiz(count = 8): Resource<QuizQuestion[]> {
  const fetcher = useMemo(() => () => api.quiz(count), [count]);
  return useResource(`quiz:${count}`, fetcher);
}
