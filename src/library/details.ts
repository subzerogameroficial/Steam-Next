import { React, shared, log, type Details } from "../compatibility/contracts";
export function useDetails(id: number | undefined, active: boolean) {
  const [result, setResult] = React.useState<{ id: number; details: Details | null }>();
  React.useEffect(() => {
    if (!id || !active) return;
    const ds = shared().appDetailsStore;
    let live = true;
    try {
      const sub = ds?.RegisterForAppData?.(id, (details) => {
        if (live) setResult({ id, details });
      });
      return () => {
        live = false;
        sub?.unregister();
      };
    } catch (e) {
      log("Detalhes", e);
    }
  }, [id, active]);
  return result?.id === id ? result?.details : undefined;
}
