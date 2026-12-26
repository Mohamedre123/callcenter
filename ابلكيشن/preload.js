const { contextBridge } = require('electron');

// Lets the page know it is running as the desktop app (system-audio loopback
// instead of tab capture). API keys stay in localStorage on this device only,
// exactly like the website — nothing is sent anywhere except the provider.
contextBridge.exposeInMainWorld('callCopilotDesktop', {
  isDesktop: true,
  platform: process.platform,
});
