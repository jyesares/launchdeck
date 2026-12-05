use crate::{catalog,ACTIONS};
use serde::{Deserialize,Serialize};
use serde_json::{json,Value};
use std::{collections::BTreeMap,path::PathBuf};
#[derive(Serialize,Deserialize)]
struct Grant{fingerprint:String,alias:String,#[serde(default)] path:Option<PathBuf>}
type Grants=BTreeMap<String,Grant>;
fn path()->Result<PathBuf,String>{Ok(PathBuf::from(std::env::var_os("LOCALAPPDATA").ok_or("Missing LOCALAPPDATA")?).join("LaunchDeck").join("grants.json"))}
fn load()->Result<Grants,String>{match std::fs::read(path()?){Ok(b)=>serde_json::from_slice(&b).map_err(|e|e.to_string()),Err(e) if e.kind()==std::io::ErrorKind::NotFound=>Ok(Grants::new()),Err(e)=>Err(e.to_string())}}
fn lock()->Result<std::fs::File,String>{
 let p=path()?;let dir=p.parent().ok_or("Missing grants directory")?;
 std::fs::create_dir_all(dir).map_err(|e|e.to_string())?;
 let file=std::fs::OpenOptions::new().read(true).write(true).create(true).truncate(false).open(dir.join("grants.lock")).map_err(|e|e.to_string())?;
 fs2::FileExt::lock_exclusive(&file).map_err(|e|e.to_string())?;Ok(file)
}
fn save(g:&Grants)->Result<(),String>{
 use std::io::Write;
 let p=path()?;let dir=p.parent().ok_or("Missing grants directory")?;
 let mut tmp=tempfile::NamedTempFile::new_in(dir).map_err(|e|e.to_string())?;
 serde_json::to_writer(&mut tmp,g).map_err(|e|e.to_string())?;
 tmp.flush().map_err(|e|e.to_string())?;tmp.as_file().sync_all().map_err(|e|e.to_string())?;
 tmp.persist(p).map_err(|e|e.to_string())?;Ok(())
}
fn error(e:String)->Value{json!({"ok":false,"error":e})}
fn entries(resolve:bool)->Vec<catalog::Application>{let mut a=if resolve{catalog::applications()}else{catalog::lightweight()};for (id,title,_) in ACTIONS{a.push(catalog::Application{id:id.to_string(),title:title.to_string(),path:PathBuf::new(),fingerprint:"builtin-v1".into(),auxiliary:false,identity:None});}a}
fn grouped(g:&Grants)->Vec<catalog::Application>{
 let mut entries=entries(true);
 entries.sort_by_key(|a|(!active(a,g),a.auxiliary,a.title.to_lowercase(),a.id.clone()));
 let mut seen=std::collections::BTreeSet::new();
 entries.retain(|a|active(a,g)||a.identity.as_ref().map(|key|seen.insert(key.clone())).unwrap_or(true));
 // Active entries must also suppress unapproved equivalents.
 let approved:std::collections::BTreeSet<_>=entries.iter().filter(|a|active(a,g)).filter_map(|a|a.identity.clone()).collect();
 entries.retain(|a|active(a,g)||a.identity.as_ref().map(|key|!approved.contains(key)).unwrap_or(true));
 entries.sort_by_key(|a|a.title.to_lowercase());entries
}
fn approved_entries(g:&Grants)->Vec<catalog::Application>{
 let mut result=Vec::new();
 let legacy=g.iter().any(|(id,v)|v.path.is_none()&&!ACTIONS.iter().any(|(key,_,_)|*key==id.as_str()));
 if legacy{return entries(false).into_iter().filter(|a|active(a,g)).collect()}
 for (id,v) in g{if let Some((_,title,_))=ACTIONS.iter().find(|(key,_,_)|*key==id.as_str()){result.push(catalog::Application{id:id.clone(),title:title.to_string(),path:PathBuf::new(),fingerprint:"builtin-v1".into(),auxiliary:false,identity:None});}else if let Some(p)=&v.path{if let Some(a)=catalog::approved_shortcut(p){if a.id==*id{result.push(a)}}}}
 result.retain(|a|active(a,g));result
}
fn active(a:&catalog::Application,g:&Grants)->bool{g.get(&a.id).is_some_and(|x|x.fingerprint==a.fingerprint)}
pub fn catalog()->Value{let g=match load(){Ok(g)=>g,Err(e)=>return error(e)};json!({"ok":true,"version":1,"candidates":grouped(&g).iter().map(|a|json!({"id":a.id,"title":a.title,"path":a.path,"auxiliary":a.auxiliary,"enabled":active(a,&g),"alias":g.get(&a.id).map(|x|x.alias.as_str()).unwrap_or("")})).collect::<Vec<_>>()})}
pub fn list()->Value{let mut g=match load(){Ok(g)=>g,Err(e)=>return error(e)};if g.is_empty(){return json!({"ok":true,"version":1,"actions":[]})}let actions=approved_entries(&g);if actions.iter().any(|a|!a.path.as_os_str().is_empty()&&g[&a.id].path.is_none()){let _lock=match lock(){Ok(l)=>l,Err(e)=>return error(e)};g=match load(){Ok(g)=>g,Err(e)=>return error(e)};for a in &actions{if active(a,&g)&&!a.path.as_os_str().is_empty(){if let Some(v)=g.get_mut(&a.id){v.path=Some(a.path.clone());}}}if let Err(e)=save(&g){return error(e)}}json!({"ok":true,"version":1,"actions":actions.iter().filter(|a|active(a,&g)).map(|a|json!({"id":a.id,"title":a.title,"alias":g[&a.id].alias})).collect::<Vec<_>>()})}
pub fn enable(id:&str,alias:&str)->Value{if alias.len()>32||!alias.bytes().all(|c|c.is_ascii_alphanumeric()||c==b'-'||c==b'_'){return error("Invalid alias".into())}let Some(a)=entries(false).into_iter().find(|a|a.id==id) else{return error("Unknown application".into())};let _lock=match lock(){Ok(l)=>l,Err(e)=>return error(e)};let mut g=match load(){Ok(g)=>g,Err(e)=>return error(e)};g.insert(id.into(),Grant{fingerprint:a.fingerprint,alias:alias.to_lowercase(),path:if a.path.as_os_str().is_empty(){None}else{Some(a.path)}});match save(&g){Ok(())=>json!({"ok":true}),Err(e)=>error(e)}}
pub fn disable(id:&str)->Value{let _lock=match lock(){Ok(l)=>l,Err(e)=>return error(e)};let mut g=match load(){Ok(g)=>g,Err(e)=>return error(e)};g.remove(id);match save(&g){Ok(())=>json!({"ok":true}),Err(e)=>error(e)}}
pub fn launch(id:&str,builtin:impl FnOnce(&str)->bool)->Value{let _lock=match lock(){Ok(l)=>l,Err(e)=>return error(e)};let g=match load(){Ok(g)=>g,Err(e)=>return error(e)};let Some(a)=approved_entries(&g).into_iter().find(|a|a.id==id) else{return error("Action not approved or changed".into())};let ok=if let Some((_,_,exe))=ACTIONS.iter().find(|(key,_,_)|*key==id){builtin(exe)}else{open_shortcut(&a.path)};if ok{json!({"ok":true})}else{error("Launch failed".into())}}
#[cfg(windows)]
fn open_shortcut(path:&std::path::Path)->bool{
 use std::os::windows::ffi::OsStrExt;
 #[link(name="shell32")]extern "system"{fn ShellExecuteW(hwnd:isize,operation:*const u16,file:*const u16,parameters:*const u16,directory:*const u16,show:i32)->isize;}
 let file:Vec<u16>=path.as_os_str().encode_wide().chain(Some(0)).collect();
 unsafe{ShellExecuteW(0,std::ptr::null(),file.as_ptr(),std::ptr::null(),std::ptr::null(),1)>32}
}
#[cfg(not(windows))]
fn open_shortcut(_: &std::path::Path)->bool{false}
