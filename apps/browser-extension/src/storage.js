import {createStorage} from './storage-v2.mjs';
export const {loadState,saveState,storageUsage}=createStorage(chrome.storage);
