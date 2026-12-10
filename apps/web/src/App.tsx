import { RouterProvider } from "react-router-dom";
import { Toaster } from "sonner";

import { router } from "@/app/router";
import { useAppearance } from "@/app/providers/use-appearance";

function App() {
  const { resolvedTheme } = useAppearance();

  return (
    <>
      <RouterProvider router={router} />

      <Toaster
        position="top-right"
        richColors
        closeButton
        theme={resolvedTheme}
      />
    </>
  );
}

export default App;
