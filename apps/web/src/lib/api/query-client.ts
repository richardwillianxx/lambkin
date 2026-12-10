import { MutationCache, QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { ApiError, getErrorMessage } from "./client";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: true,
      retry: (failureCount, error) => {
        if (
          error instanceof ApiError &&
          error.status > 0 &&
          error.status < 500
        ) {
          return false;
        }
        return failureCount < 2;
      },
    },
  },
  mutationCache: new MutationCache({
    // Toast padrão para mutações sem onError próprio.
    onError: (error, _variables, _context, mutation) => {
      if (mutation.options.onError) return;
      toast.error(getErrorMessage(error));
    },
  }),
});
