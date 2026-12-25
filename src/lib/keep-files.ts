/**
 * Has the service worker keep these files (public/sw.js) for a day without a network. The page may have loaded them
 * before the worker was there, on a first visit: they are asked for once more when it is.
 */
export function keepFiles(files: readonly (string | null)[]): void {
  const worker = navigator.serviceWorker as ServiceWorkerContainer | undefined;
  if (!worker) return;
  const ask = () => {
    for (const file of new Set(files)) if (file) fetch(file).catch(() => undefined);
  };
  if (worker.controller) ask();
  else worker.addEventListener("controllerchange", ask, { once: true });
}
