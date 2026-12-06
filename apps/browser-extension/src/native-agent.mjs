const HOST='com.launchdeck.agent';
export async function nativeRequest(op,id,alias){
 const response=await chrome.runtime.sendNativeMessage(HOST,{version:1,op,...(id?{id}:{}),...(alias!==undefined?{alias}:{})});
 if(!response?.ok)throw Error(response?.error||'Native agent unavailable');
 return response;
}
export async function nativeActions(){
 if(!await chrome.permissions.contains({permissions:['nativeMessaging']}))return [];
 const response=await nativeRequest('list');
 if(response.version!==1||!Array.isArray(response.actions))throw Error('Unsupported agent');
 return response.actions.filter(a=>typeof a.id==='string'&&/^[a-z0-9_-]{1,64}$/.test(a.id)&&typeof a.title==='string');
}
