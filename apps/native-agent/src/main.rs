mod discovery;
use serde::Deserialize;
use serde_json::{json,Value};
use std::io::{self,Read,Write};
const MAX:usize=65536;
const ACTIONS:&[(&str,&str,&str)]=&[("calc","Calculator","calc.exe"),("notepad","Notepad","notepad.exe"),("explorer","File Explorer","explorer.exe")];
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Request{version:u32,op:String,id:Option<String>}
fn read_frame(r:&mut impl Read)->io::Result<Option<Vec<u8>>>{
 let mut h=[0;4];if r.read(&mut h[..1])?==0{return Ok(None)} r.read_exact(&mut h[1..])?;
 let n=u32::from_le_bytes(h) as usize;if n==0||n>MAX{return Err(io::Error::new(io::ErrorKind::InvalidData,"Invalid frame size"))}
 let mut b=vec![0;n];r.read_exact(&mut b)?;Ok(Some(b))
}
fn handle(b:&[u8],launch:impl FnOnce(&str)->bool)->Value{
 let Ok(r)=serde_json::from_slice::<Request>(b) else{return json!({"ok":false,"error":"Invalid request"})};
 if r.version!=1{return json!({"ok":false,"error":"Unsupported version"})}
 match (r.op.as_str(),r.id.as_deref()){
 ("discover",None)=>json!({"ok":true,"version":1,"candidates":discovery::discover()}),
 ("list",None)=>json!({"ok":true,"version":1,"actions":ACTIONS.iter().map(|(id,title,_)|json!({"id":id,"title":title})).collect::<Vec<_>>()}),
 ("launch",Some(id))=>match ACTIONS.iter().find(|(key,_,_)|*key==id){Some((_,_,exe)) if launch(exe)=>json!({"ok":true}),Some(_)=>json!({"ok":false,"error":"Launch failed"}),None=>json!({"ok":false,"error":"Action not approved"})},
 _=>json!({"ok":false,"error":"Unsupported operation"})
 }
}
#[cfg(windows)]
fn launch(exe:&str)->bool{
 use std::os::windows::ffi::OsStringExt;
 #[link(name="kernel32")]
 extern "system"{fn GetSystemWindowsDirectoryW(buffer:*mut u16,size:u32)->u32;}
 let mut b=[0u16;32768];let n=unsafe{GetSystemWindowsDirectoryW(b.as_mut_ptr(),b.len() as u32)} as usize;
 if n==0||n>=b.len(){return false}
 let root=std::path::PathBuf::from(std::ffi::OsString::from_wide(&b[..n]));
 let path=if exe=="explorer.exe"{root.join(exe)}else{root.join("System32").join(exe)};
 std::process::Command::new(path).stdin(std::process::Stdio::null()).stdout(std::process::Stdio::null()).stderr(std::process::Stdio::null()).spawn().is_ok()
}
#[cfg(not(windows))]
fn launch(_: &str)->bool{false}
fn main()->io::Result<()>{
 let mut input=io::stdin().lock();let mut output=io::stdout().lock();
 while let Some(b)=read_frame(&mut input)?{let response=serde_json::to_vec(&handle(&b,launch))?;output.write_all(&(response.len() as u32).to_le_bytes())?;output.write_all(&response)?;output.flush()?;}Ok(())
}
#[cfg(test)]
mod tests{
 use super::*;
 #[test]fn list(){assert_eq!(handle(br#"{"version":1,"op":"list"}"#, |_|panic!())["actions"].as_array().unwrap().len(),3);}
 #[test]fn approved(){assert_eq!(handle(br#"{"version":1,"op":"launch","id":"calc"}"#,|e|e=="calc.exe")["ok"],true);}
 #[test]fn unknown(){assert_eq!(handle(br#"{"version":1,"op":"launch","id":"cmd"}"#, |_|panic!())["ok"],false);}
 #[test]fn arguments(){assert_eq!(handle(br#"{"version":1,"op":"launch","id":"calc","args":[]}"#, |_|panic!())["ok"],false);}
 #[test]fn version(){assert_eq!(handle(br#"{"version":2,"op":"list"}"#, |_|panic!())["ok"],false);}
 #[test]fn frame(){assert_eq!(read_frame(&mut &b"\x02\x00\x00\x00{}"[..]).unwrap().unwrap(),b"{}");}
 #[test]fn oversized(){assert!(read_frame(&mut ((MAX+1) as u32).to_le_bytes().as_slice()).is_err());}
}
