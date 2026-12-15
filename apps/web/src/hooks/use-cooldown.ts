import { useCallback, useEffect, useState } from "react";

/**
 * Contagem regressiva para botões de "reenviar".
 * A API só gera um novo código do mesmo tipo depois de 1 minuto;
 * o botão espera o mesmo tempo para não parecer que falhou.
 */
export function useCooldown(seconds = 60) {
  const [remaining, setRemaining] = useState(0);

  useEffect(() => {
    if (remaining <= 0) return;
    const timer = window.setTimeout(
      () => setRemaining((value) => value - 1),
      1000,
    );
    return () => window.clearTimeout(timer);
  }, [remaining]);

  const start = useCallback(() => setRemaining(seconds), [seconds]);

  return { remaining, active: remaining > 0, start };
}
