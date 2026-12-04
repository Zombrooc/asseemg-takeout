import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("desktopWindow", {
	minimize: () => ipcRenderer.invoke("window:minimize"),
	maximize: () => ipcRenderer.invoke("window:maximize"),
	close: () => ipcRenderer.invoke("window:close"),
	isMaximized: () =>
		ipcRenderer.invoke("window:is-maximized") as Promise<boolean>,
	firewallStatus: () => ipcRenderer.invoke("firewall:status"),
	allowFirewall: () => ipcRenderer.invoke("firewall:allow"),
	adminAccessToken: () => ipcRenderer.invoke("auth:admin-access-token") as Promise<string>,
	saveFile: (payload: {
		defaultPath: string;
		filters: Array<{ name: string; extensions: string[] }>;
		base64: string;
	}) => ipcRenderer.invoke("file:save-base64", payload) as Promise<{ saved: boolean; path: string }>,
});
