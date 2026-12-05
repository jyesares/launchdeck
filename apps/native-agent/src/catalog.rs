use crate::discovery;
use serde::Serialize;
use sha2::{Digest,Sha256};
use std::{io::Read,path::{Path,PathBuf}};
#[derive(Debug,Serialize)]
pub struct Application {
 pub id:String,
 pub title:String,
 pub path:PathBuf,
 pub fingerprint:String,
 pub auxiliary:bool,
 pub identity:Option<String>,
}
fn hash(bytes:&[u8])->String{format!("{:x}",Sha256::digest(bytes))}
fn auxiliary(title:&str)->bool{
 let title=title.to_lowercase();
 ["uninstall","desinstalar","documentation","documentación","readme","release notes","user manual","website","sitio web","updater","help file","reset preferences"].iter().any(|s|title.contains(s))
}
fn fingerprint(path:&Path)->Option<String>{
 let file=std::fs::File::open(path).ok()?;
 let mut bytes=Vec::new();
 file.take(1024*1024+1).read_to_end(&mut bytes).ok()?;
 if bytes.len()>1024*1024{return None}
 Some(hash(&bytes))
}
pub fn applications()->Vec<Application>{collect(true)}
pub fn lightweight()->Vec<Application>{collect(false)}
fn collect(resolve:bool)->Vec<Application>{
 discovery::discover().into_iter().filter_map(|c|{
 let fingerprint=fingerprint(&c.path)?;
 let id=hash(c.path.to_str()?.as_bytes());
 let auxiliary=auxiliary(&c.title);
 let identity=if resolve{shortcut_identity(&c.path)}else{None};
 Some(Application{id,title:c.title,path:c.path,fingerprint,auxiliary,identity})
 }).collect()
}
#[cfg(test)]
mod tests{
 use super::*;
 #[test]fn classification(){assert!(auxiliary("Desinstalar VLC"));assert!(auxiliary("VLC reset preferences"));assert!(!auxiliary("Visual Studio Code"));}
 #[test]fn fingerprint_changes(){assert_ne!(hash(b"one"),hash(b"two"));assert_eq!(hash(b"one").len(),64);}
}

#[cfg(not(windows))]
fn shortcut_identity(_: &Path)->Option<String>{None}

#[cfg(windows)]
fn shortcut_identity(path:&Path)->Option<String>{
 use std::os::windows::ffi::OsStrExt;
 use windows::{core::{PCWSTR,Interface},Win32::System::Com::{CoInitializeEx,CoUninitialize,CoCreateInstance,CLSCTX_INPROC_SERVER,COINIT_APARTMENTTHREADED,IPersistFile,STGM_READ},Win32::UI::Shell::{IShellLinkW,ShellLink}};
 unsafe {
  CoInitializeEx(None,COINIT_APARTMENTTHREADED).ok().ok()?;
  struct Apartment;
  impl Drop for Apartment{fn drop(&mut self){unsafe{CoUninitialize()}}}
  let _apartment=Apartment;
  let link:IShellLinkW=CoCreateInstance(&ShellLink,None,CLSCTX_INPROC_SERVER).ok()?;
  let persist:IPersistFile=link.cast().ok()?;
  let wide:Vec<u16>=path.as_os_str().encode_wide().chain(Some(0)).collect();
  persist.Load(PCWSTR(wide.as_ptr()),STGM_READ).ok()?;
  let mut target=vec![0u16;32768];let mut args=vec![0u16;32768];let mut work=vec![0u16;32768];
  link.GetPath(&mut target,std::ptr::null_mut(),0).ok()?;
  link.GetArguments(&mut args).ok()?;
  link.GetWorkingDirectory(&mut work).ok()?;
  fn decode(v:&[u16])->Option<String>{let end=v.iter().position(|x|*x==0)?;if end>=v.len()-1{return None}String::from_utf16(&v[..end]).ok()}
  let target=decode(&target)?;
  if target.is_empty()||!Path::new(&target).is_absolute(){return None}
  let target=std::fs::canonicalize(target).ok()?;
  if !target.is_file(){return None}
  let show=link.GetShowCmd().ok()?.0;
  Some(hash(serde_json::to_string(&(target.to_str()?,decode(&args)?,decode(&work)?,show)).ok()?.as_bytes()))
 }
}

pub fn approved_shortcut(path:&Path)->Option<Application>{
 if !discovery::valid_shortcut(path){return None}
 let title=path.file_stem()?.to_str()?.to_owned();
 Some(Application{id:hash(path.to_str()?.as_bytes()),fingerprint:fingerprint(path)?,auxiliary:auxiliary(&title),title,path:path.to_owned(),identity:None})
}
