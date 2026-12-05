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
pub fn applications()->Vec<Application>{
 discovery::discover().into_iter().filter_map(|c|{
 let fingerprint=fingerprint(&c.path)?;
 let id=hash(c.path.to_str()?.as_bytes());
 let auxiliary=auxiliary(&c.title);
 Some(Application{id,title:c.title,path:c.path,fingerprint,auxiliary})
 }).collect()
}
#[cfg(test)]
mod tests{
 use super::*;
 #[test]fn classification(){assert!(auxiliary("Desinstalar VLC"));assert!(auxiliary("VLC reset preferences"));assert!(!auxiliary("Visual Studio Code"));}
 #[test]fn fingerprint_changes(){assert_ne!(hash(b"one"),hash(b"two"));assert_eq!(hash(b"one").len(),64);}
}
