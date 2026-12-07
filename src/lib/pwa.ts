import { registerSW } from "virtual:pwa-register";
import { useStore } from "../state/store";
let update: ReturnType<typeof registerSW> | undefined;
export function registerOfflineSupport() {
  update = registerSW({
    onOfflineReady() {
      useStore.setState({ offlineReady: true });
    },
    onNeedRefresh() {
      useStore.setState({ updateReady: true });
    },
  });
}
export async function activateUpdate() {
  await update?.(true);
}
