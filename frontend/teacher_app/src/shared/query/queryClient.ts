/**
 * @file shared/query/queryClient.ts
 * @description React Query客户端配置 - 管理服务器状态、缓存和数据同步
 * @lastModified 2026-04-04
 */
import { QueryClient, QueryCache, MutationCache } from '@tanstack/react-query';

// Create query cache with error handling
const queryCache = new QueryCache({
  onError: (error, query) => {
    console.error('Query error:', error, 'Query key:', query.queryKey);
    // You can add global error handling here
    // For example, show a toast notification
  },
  onSuccess: (_data, query) => {
    // Optional: Log successful queries in development
    if (process.env.NODE_ENV === 'development') {
      console.log('Query success:', query.queryKey);
    }
  },
});

// Create mutation cache with error handling
const mutationCache = new MutationCache({
  onError: (error, variables, _context, _mutation) => {
    console.error('Mutation error:', error, 'Variables:', variables);
    // You can add global mutation error handling here
  },
  onSuccess: (_data, _variables, _context, mutation) => {
    // Optional: Log successful mutations in development
    if (process.env.NODE_ENV === 'development') {
      console.log('Mutation success:', mutation.options.mutationKey);
    }
  },
});

// Configure React Query client with optimized defaults
export const queryClient = new QueryClient({
  queryCache,
  mutationCache,
  defaultOptions: {
    queries: {
      // Stale time: how long data is considered fresh (5 minutes)
      staleTime: 5 * 60 * 1000,
      
      // Cache time: how long inactive data stays in cache (10 minutes)
      gcTime: 10 * 60 * 1000,
      
      // Retry failed requests
      retry: (failureCount, error: any) => {
        // Don't retry on 4xx errors (client errors)
        if (error?.response?.status >= 400 && error?.response?.status < 500) {
          return false;
        }
        // Retry up to 3 times for other errors
        return failureCount < 3;
      },
      
      // Retry delay with exponential backoff
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
      
      // Refetch on window focus for real-time data
      refetchOnWindowFocus: true,
      
      // Refetch on reconnect
      refetchOnReconnect: true,
      
      // Don't refetch on mount if data is fresh
      refetchOnMount: false,
      
      // Network mode: online-first with offline support
      networkMode: 'online',
    },
    mutations: {
      // Retry failed mutations
      retry: 1,
      
      // Retry delay
      retryDelay: 1000,
      
      // Network mode for mutations
      networkMode: 'online',
    },
  },
});

// Query key factory for consistent key generation
export const queryKeys = {
  // Course queries
  courses: {
    all: ['courses'] as const,
    lists: () => [...queryKeys.courses.all, 'list'] as const,
    list: (filters?: any) => [...queryKeys.courses.lists(), filters] as const,
    details: () => [...queryKeys.courses.all, 'detail'] as const,
    detail: (id: number) => [...queryKeys.courses.details(), id] as const,
  },
  
  // Student queries
  students: {
    all: ['students'] as const,
    lists: () => [...queryKeys.students.all, 'list'] as const,
    list: (filters?: any) => [...queryKeys.students.lists(), filters] as const,
    details: () => [...queryKeys.students.all, 'detail'] as const,
    detail: (id: number) => [...queryKeys.students.details(), id] as const,
  },
  
  // Classroom queries
  classroom: {
    all: ['classroom'] as const,
    session: (sessionId: string) => [...queryKeys.classroom.all, 'session', sessionId] as const,
    attendance: (sessionId: string) => [...queryKeys.classroom.all, 'attendance', sessionId] as const,
    interactions: (sessionId: string) => [...queryKeys.classroom.all, 'interactions', sessionId] as const,
  },
  
  // Analytics queries
  analytics: {
    all: ['analytics'] as const,
    dashboard: () => [...queryKeys.analytics.all, 'dashboard'] as const,
    course: (courseId: number) => [...queryKeys.analytics.all, 'course', courseId] as const,
    student: (studentId: number) => [...queryKeys.analytics.all, 'student', studentId] as const,
  },
  
  // Homework queries
  homework: {
    all: ['homework'] as const,
    lists: () => [...queryKeys.homework.all, 'list'] as const,
    list: (filters?: any) => [...queryKeys.homework.lists(), filters] as const,
    details: () => [...queryKeys.homework.all, 'detail'] as const,
    detail: (id: number) => [...queryKeys.homework.details(), id] as const,
    submissions: (homeworkId: number) => [...queryKeys.homework.all, 'submissions', homeworkId] as const,
  },
  
  // Messages queries
  messages: {
    all: ['messages'] as const,
    lists: () => [...queryKeys.messages.all, 'list'] as const,
    list: (filters?: any) => [...queryKeys.messages.lists(), filters] as const,
    unread: () => [...queryKeys.messages.all, 'unread'] as const,
  },
};

// Helper function to invalidate related queries
export const invalidateQueries = {
  courses: () => queryClient.invalidateQueries({ queryKey: queryKeys.courses.all }),
  students: () => queryClient.invalidateQueries({ queryKey: queryKeys.students.all }),
  classroom: () => queryClient.invalidateQueries({ queryKey: queryKeys.classroom.all }),
  analytics: () => queryClient.invalidateQueries({ queryKey: queryKeys.analytics.all }),
  homework: () => queryClient.invalidateQueries({ queryKey: queryKeys.homework.all }),
  messages: () => queryClient.invalidateQueries({ queryKey: queryKeys.messages.all }),
};

// Helper function to prefetch data
export const prefetchQueries = {
  courses: async () => {
    // Implement prefetch logic when API is ready
    // await queryClient.prefetchQuery({
    //   queryKey: queryKeys.courses.lists(),
    //   queryFn: fetchCourses,
    // });
  },
  // Add more prefetch helpers as needed
};
