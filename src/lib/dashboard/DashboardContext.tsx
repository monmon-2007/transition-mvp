"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { fetchLayoffIntake, type LayoffIntakeApiResponse } from "@/lib/api/layoffIntake";
import { fetchTasks, saveTasks } from "@/lib/api/tasks";
import { userScopedKey } from "@/lib/userStorage";
import { computeRunway, type RunwayResult } from "@/lib/runway";
import {
  type Task,
  type ResumeVersion,
  type JobApplication,
  type NetworkContact,
  type LayoffData,
  type TimelinePhase,
  apiResumeToLocal,
  apiAppToLocal,
  apiContactToLocal,
  readLocalStorage,
  clearLocalStorage,
} from "./types";
import { buildRoadmap, buildSmartRoadmap, intakeToLayoffData, applyRunwayContext, getTaskPhase } from "./utils";
import {
  fetchResumes,
  createResume as apiCreateResume,
} from "@/lib/api/resumes";
import {
  fetchApplications,
  createApplication as apiCreateApplication,
} from "@/lib/api/applications";
import {
  fetchContacts,
  createContact as apiCreateContact,
} from "@/lib/api/contacts";
import {
  computeJobSearchInsights,
  getNextBestAction,
  type Insight,
  type NextBestAction,
} from "@/lib/jobSearchInsights";

export type DashboardContextValue = {
  intake: LayoffIntakeApiResponse | null;
  refreshIntake: () => Promise<void>;
  layoffData: LayoffData | null;
  tasks: Task[];
  setTasks: React.Dispatch<React.SetStateAction<Task[]>>;
  displayTasks: Task[];
  resumes: ResumeVersion[];
  setResumes: React.Dispatch<React.SetStateAction<ResumeVersion[]>>;
  applications: JobApplication[];
  setApplications: React.Dispatch<React.SetStateAction<JobApplication[]>>;
  contacts: NetworkContact[];
  setContacts: React.Dispatch<React.SetStateAction<NetworkContact[]>>;
  monthlyExpenses: number | null;
  setMonthlyExpenses: (n: number | null) => void;
  runway: RunwayResult | null;
  weeksSinceLayoff: number;
  progress: number;
  jobSearchInsights: Insight[];
  nextBestAction: NextBestAction | null;
  isQuickStart: boolean;
  isGeneralSearch: boolean;
  timelinePhase: TimelinePhase;
  profileCompleteness: number;
  loading: boolean;
  dataLoaded: boolean;
  /** Set when the initial load failed; nothing is auto-saved while this is set. */
  loadError: string | null;
  retryLoad: () => void;
};

const DashboardContext = createContext<DashboardContextValue | null>(null);

export function useDashboard(): DashboardContextValue {
  const ctx = useContext(DashboardContext);
  if (!ctx) throw new Error("useDashboard must be used within DashboardProvider");
  return ctx;
}

export function DashboardProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { status: sessionStatus, data: session } = useSession();
  const userId = ((session?.user as any)?.id as string | undefined) ?? null;

  const [intake, setIntake] = useState<LayoffIntakeApiResponse | null>(null);
  const [layoffData, setLayoffData] = useState<LayoffData | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [tasksLoaded, setTasksLoaded] = useState(false);
  const [monthlyExpenses, setMonthlyExpenses] = useState<number | null>(null);
  const [resumes, setResumes] = useState<ResumeVersion[]>([]);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [contacts, setContacts] = useState<NetworkContact[]>([]);
  const [loading, setLoading] = useState(true);
  const [dataLoaded, setDataLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const retryLoad = useCallback(() => setLoadAttempt((n) => n + 1), []);

  // Main data load
  useEffect(() => {
    if (sessionStatus !== "authenticated") return;

    // Ignore results from a superseded load (retry, session change, unmount).
    let cancelled = false;

    async function load() {
      setLoading(true);
      setLoadError(null);
      setTasksLoaded(false);
      try {
        const intakeData = await fetchLayoffIntake();
        if (cancelled) return;
        if (!intakeData || intakeData.status === "draft" || !intakeData.status) {
          router.replace("/onboarding");
          return;
        }
        setIntake(intakeData);
        if (intakeData.monthlyExpenses) {
          setMonthlyExpenses(intakeData.monthlyExpenses);
        }
        const data = intakeToLayoffData(intakeData);
        setLayoffData(data);

        // fetchTasks throws on any real failure; only a genuine "no tasks yet"
        // (204/404) returns null, and only then do we build a starter roadmap.
        const backendTasks = await fetchTasks<Task>();
        if (cancelled) return;
        if (backendTasks && backendTasks.length > 0) {
          setTasks(backendTasks);
        } else {
          // Compute weeks for time-aware task generation
          const weeks = data.terminationDate
            ? Math.max(0, Math.floor((Date.now() - new Date(data.terminationDate).getTime()) / (1000 * 60 * 60 * 24 * 7)))
            : 0;
          const initial = buildSmartRoadmap(data, intakeData, weeks);
          setTasks(initial);
          await saveTasks(initial);
          if (cancelled) return;
        }
        setTasksLoaded(true);

        // Load resumes, applications, contacts
        await loadAndMigrateData();
      } catch (err: any) {
        if (cancelled) return;
        console.error("Dashboard load error:", err);
        setLoadError(
          err?.message && !/^Failed to fetch/.test(err.message)
            ? err.message
            : "We couldn't load your dashboard. Your saved data is safe — please try again."
        );
      } finally {
        if (!cancelled) {
          // Always mark loading finished so pages never spin forever.
          setDataLoaded(true);
          setLoading(false);
        }
      }
    }

    async function loadAndMigrateData() {
      // A failed fetch is NOT the same as "none": never migrate local copies
      // (which would create duplicates) when the backend list failed to load.
      const [backendResumes, backendApps, backendContacts] = await Promise.all([
        fetchResumes().catch(() => null),
        fetchApplications().catch(() => null),
        fetchContacts().catch(() => null),
      ]);
      if (cancelled) return;
      const keyFor = (name: string) => userScopedKey(`career-transition:user:${name}`, userId);
      const resumesKey = keyFor("resumes");
      const appsKey = keyFor("applications");
      const contactsKey = keyFor("contacts");

      // Resumes
      if (backendResumes && backendResumes.length > 0) {
        setResumes(backendResumes.map(apiResumeToLocal));
      } else if (backendResumes && resumesKey) {
        const local = readLocalStorage<ResumeVersion[]>(resumesKey);
        if (local && local.length > 0) {
          const migrated = await Promise.all(
            local.map((r) =>
              apiCreateResume({
                name: r.name,
                targetRole: r.targetRole,
                seniorityLevel: r.seniorityLevel,
                content: r.sourceText,
                status: r.status,
              }).catch(() => null)
            )
          );
          const saved = migrated.filter(Boolean).map((r) => apiResumeToLocal(r!));
          setResumes(saved);
          clearLocalStorage(resumesKey);
        }
      }

      // Applications
      if (backendApps && backendApps.length > 0) {
        setApplications(backendApps.map(apiAppToLocal));
      } else if (backendApps && appsKey) {
        const local = readLocalStorage<JobApplication[]>(appsKey);
        if (local && local.length > 0) {
          const migrated = await Promise.all(
            local.map((a) =>
              apiCreateApplication({
                company: a.company,
                role: a.role,
                jobLink: a.jobLink,
                status: a.status,
                interviewDate: a.interviewDate,
                notes: a.notes,
                dateApplied: a.dateApplied,
                resumeVersionName: a.resumeVersion,
              }).catch(() => null)
            )
          );
          const saved = migrated.filter(Boolean).map((a) => apiAppToLocal(a!));
          setApplications(saved);
          clearLocalStorage(appsKey);
        }
      }

      // Contacts
      if (backendContacts && backendContacts.length > 0) {
        setContacts(backendContacts.map(apiContactToLocal));
      } else if (backendContacts && contactsKey) {
        const local = readLocalStorage<NetworkContact[]>(contactsKey);
        if (local && local.length > 0) {
          const migrated = await Promise.all(
            local.map((c) =>
              apiCreateContact({
                name: c.name,
                company: c.company,
                relationship: c.relationship,
                lastContactDate: c.lastContact,
                nextFollowUpDate: c.nextFollowUp,
                notes: c.notes,
              }).catch(() => null)
            )
          );
          const saved = migrated.filter(Boolean).map((c) => apiContactToLocal(c!));
          setContacts(saved);
          clearLocalStorage(contactsKey);
        }
      }

      if (!backendResumes || !backendApps || !backendContacts) {
        throw new Error("Some of your dashboard data couldn't be loaded. Please try again.");
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [router, sessionStatus, userId, loadAttempt]);

  // Auto-save tasks: debounced, serialized (so an older save can never land
  // after a newer one), and only after tasks were loaded successfully.
  const pendingTasksRef = useRef<Task[] | null>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveChainRef = useRef<Promise<void>>(Promise.resolve());
  const lastSavedJsonRef = useRef<string | null>(null);

  const flushTaskSave = useCallback((opts: { keepalive?: boolean } = {}) => {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    const toSave = pendingTasksRef.current;
    pendingTasksRef.current = null;
    if (!toSave) return;
    const json = JSON.stringify(toSave);
    if (json === lastSavedJsonRef.current) return;
    saveChainRef.current = saveChainRef.current
      .then(() => saveTasks(toSave, opts))
      .then(() => {
        lastSavedJsonRef.current = json;
      })
      .catch((err) => console.error("Error saving tasks:", err));
  }, []);

  useEffect(() => {
    if (!tasksLoaded) {
      // Remember what came from the backend so the first effect run is a no-op.
      lastSavedJsonRef.current = null;
      return;
    }
    if (lastSavedJsonRef.current === null) {
      lastSavedJsonRef.current = JSON.stringify(tasks);
      return;
    }
    pendingTasksRef.current = tasks;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => flushTaskSave(), 800);
  }, [tasks, tasksLoaded, flushTaskSave]);

  // Flush any pending save when leaving the page or unmounting.
  useEffect(() => {
    const onHide = () => flushTaskSave({ keepalive: true });
    window.addEventListener("pagehide", onHide);
    return () => {
      window.removeEventListener("pagehide", onHide);
      flushTaskSave({ keepalive: true });
    };
  }, [flushTaskSave]);

  // Derived state
  const progress = useMemo(() => {
    if (!tasks.length) return 0;
    return Math.round((tasks.filter((t) => t.status === "Done").length / tasks.length) * 100);
  }, [tasks]);

  const weeksSinceLayoff = useMemo(() => {
    if (!layoffData?.terminationDate) return 0;
    const diff = new Date().getTime() - new Date(layoffData.terminationDate).getTime();
    return Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24 * 7)));
  }, [layoffData?.terminationDate]);

  const runway = useMemo(() => {
    if (!intake || monthlyExpenses === null) return null;
    return computeRunway(intake, monthlyExpenses);
  }, [intake, monthlyExpenses]);

  const displayTasks = useMemo(
    () => applyRunwayContext(tasks, runway?.runwayMonths ?? null),
    [tasks, runway]
  );

  const jobSearchInsights = useMemo(
    () =>
      computeJobSearchInsights({
        applications: applications.map((a) => ({
          id: a.id,
          company: a.company,
          role: a.role,
          status: a.status,
          dateApplied: a.dateApplied,
          resumeId: a.resumeId,
          tailored: a.tailored,
        })),
        contacts: contacts.map((c) => ({ id: c.id })),
        resumes: resumes.map((r) => ({
          id: r.id,
          name: r.name,
          targetRole: r.targetRole,
        })),
      }),
    [applications, contacts, resumes]
  );

  const isQuickStart = intake?.status === "quick-start";
  const isGeneralSearch = intake?.quickStartPath === "general-search";

  const timelinePhase: TimelinePhase = useMemo(() => {
    if (weeksSinceLayoff <= 2) return "stabilize";
    if (weeksSinceLayoff <= 4) return "prepare";
    if (weeksSinceLayoff <= 8) return "execute";
    return "persist";
  }, [weeksSinceLayoff]);

  const profileCompleteness = useMemo(() => {
    if (!intake) return 0;
    const fields = [
      intake.employer, intake.jobTitle, intake.terminationDate,
      intake.severanceOffered, intake.healthActive, intake.healthEndDate,
      intake.activelyLooking, intake.desiredUrgency,
      intake.location, intake.employmentType,
    ];
    const filled = fields.filter((f) => f !== null && f !== undefined && f !== "").length;
    return Math.round((filled / fields.length) * 100);
  }, [intake]);

  const refreshIntake = async () => {
    try {
      const intakeData = await fetchLayoffIntake();
      if (intakeData) {
        setIntake(intakeData);
        if (intakeData.monthlyExpenses) setMonthlyExpenses(intakeData.monthlyExpenses);
        setLayoffData(intakeToLayoffData(intakeData));
      }
    } catch (err) {
      console.error("Failed to refresh intake:", err);
    }
  };

  const nextBestAction = useMemo(
    () =>
      getNextBestAction({
        insights: jobSearchInsights,
        tasks: displayTasks.map((t) => ({
          id: t.id,
          title: t.title,
          explanation: t.explanation,
          status: t.status,
          priority: t.priority,
          phase: getTaskPhase(t),
        })),
      }),
    [jobSearchInsights, displayTasks]
  );

  const value: DashboardContextValue = {
    intake,
    refreshIntake,
    layoffData,
    tasks,
    setTasks,
    displayTasks,
    resumes,
    setResumes,
    applications,
    setApplications,
    contacts,
    setContacts,
    monthlyExpenses,
    setMonthlyExpenses,
    runway,
    weeksSinceLayoff,
    progress,
    jobSearchInsights,
    nextBestAction,
    isQuickStart,
    isGeneralSearch,
    timelinePhase,
    profileCompleteness,
    loading,
    dataLoaded,
    loadError,
    retryLoad,
  };

  return (
    <DashboardContext.Provider value={value}>
      {children}
    </DashboardContext.Provider>
  );
}
