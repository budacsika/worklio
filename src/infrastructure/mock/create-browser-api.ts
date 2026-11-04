import { createIndexedDbFileStore } from "./file-stores";
import { createMockApi, type MockApi } from "./create-mock-api";

const CHANNEL_NAME = "worklio-demo";

/** A böngészős mock összeállítása; a fülek BroadcastChannelen értesítik egymást. */
export function createBrowserApi(): MockApi {
  const channel = new BroadcastChannel(CHANNEL_NAME);
  const api = createMockApi({
    storage: window.localStorage,
    files: createIndexedDbFileStore(),
    broadcast: () => channel.postMessage("changed"),
  });
  channel.onmessage = () => api.db.notifyLocal();
  return api;
}
