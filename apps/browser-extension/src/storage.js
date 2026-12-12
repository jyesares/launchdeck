import {createV3Storage} from './storage-v3-adapter.mjs';
export const {loadState,initialize,saveState,storageUsage,readSyncedState}=createV3Storage(chrome.storage);
