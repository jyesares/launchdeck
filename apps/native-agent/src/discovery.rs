use serde::Serialize;
use std::path::{Path,PathBuf};
const LIMIT:usize=500;
#[derive(Serialize,Debug)]
pub struct Candidate { pub title:String, pub path:PathBuf }
fn scan(root:&Path,depth:usize,out:&mut Vec<Candidate>,budget:&mut usize){
 if depth>8||out.len()>=LIMIT||*budget==0{return}
 let Ok(entries)=std::fs::read_dir(root) else{return};
 for entry in entries {
  if out.len()>=LIMIT||*budget==0{break}
  *budget-=1;
  let Ok(entry)=entry else{continue};
  let Ok(kind)=entry.file_type() else{continue};
  let path=entry.path();
  #[cfg(windows)]
  {
   use std::os::windows::fs::MetadataExt;
   let Ok(meta)=std::fs::symlink_metadata(&path) else{continue};
   if meta.file_attributes()&0x400!=0{continue}
  }
  if kind.is_symlink(){continue}
  if kind.is_dir(){scan(&path,depth+1,out,budget)}
  else if kind.is_file()&&path.extension().and_then(|s|s.to_str()).is_some_and(|s|s.eq_ignore_ascii_case("lnk")){
   if let Some(title)=path.file_stem().and_then(|s|s.to_str()){
    out.push(Candidate{title:title.to_owned(),path});
   }
  }
 }
}
fn collect(roots:&[PathBuf])->Vec<Candidate>{
 let mut out=Vec::new();let mut budget=10000;
 for root in roots{scan(root,0,&mut out,&mut budget)}
 out.sort_by(|a,b|a.title.to_lowercase().cmp(&b.title.to_lowercase()).then(a.path.cmp(&b.path)));
 out.dedup_by(|a,b|a.path==b.path);out
}
#[cfg(windows)]
pub fn discover()->Vec<Candidate>{
 let roots=["APPDATA","ProgramData"].iter().filter_map(|key|std::env::var_os(key)).map(|base|PathBuf::from(base).join("Microsoft").join("Windows").join("Start Menu").join("Programs")).collect::<Vec<_>>();
 collect(&roots)
}
#[cfg(not(windows))]
pub fn discover()->Vec<Candidate>{Vec::new()}
#[cfg(test)]
mod tests{
 use super::*;
 #[test]fn scans_only_shortcuts(){
 let root=std::env::temp_dir().join(format!("launchdeck-discovery-{}",std::process::id()));
 std::fs::create_dir_all(root.join("nested")).unwrap();
 std::fs::write(root.join("nested").join("Editor.LNK"),b"").unwrap();
 std::fs::write(root.join("unsafe.exe"),b"").unwrap();
 let result=collect(&[root.clone()]);std::fs::remove_dir_all(root).unwrap();
 assert_eq!(result.len(),1);assert_eq!(result[0].title,"Editor");
 }
}

#[cfg(windows)]
pub fn valid_shortcut(path:&Path)->bool{
 use std::os::windows::fs::MetadataExt;
 if !path.extension().and_then(|s|s.to_str()).is_some_and(|s|s.eq_ignore_ascii_case("lnk")){return false}
 for key in ["APPDATA","ProgramData"]{
  let Some(base)=std::env::var_os(key) else{continue};
  let root=PathBuf::from(base).join("Microsoft").join("Windows").join("Start Menu").join("Programs");
  let Ok(relative)=path.strip_prefix(&root) else{continue};
  if relative.components().count()>9{continue}
  let mut current=root;let mut valid=true;
  for component in relative.components(){
   let std::path::Component::Normal(part)=component else{valid=false;break};
   current.push(part);
   match std::fs::symlink_metadata(&current){Ok(m) if m.file_attributes()&0x400==0=>{},_=>{valid=false;break}}
  }
  if valid&&current.is_file(){return true}
 }
 false
}
#[cfg(not(windows))]
pub fn valid_shortcut(_: &Path)->bool{false}
