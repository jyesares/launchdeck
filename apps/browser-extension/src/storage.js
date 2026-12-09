import {createStorage} from './storage-v2.mjs';
export const {loadState,saveState,storageUsage,readSyncedState}=createStorage(chrome.storage);
