const key='autodj-shift.issues.v1'
export const historyList=():string[]=>{
  try{
    const rows=JSON.parse(localStorage.getItem(key)??'[]')
    if(Array.isArray(rows))return rows.filter(s=>typeof s==='string').slice(0,40)
  }catch{}
  return []
}
export function recordIssue(message:string){
  try{
    const entry=new Date().toLocaleString('pl-PL')+' · '+message
    localStorage.setItem(key,JSON.stringify([entry,...historyList()].slice(0,40)))
  }catch{}
}
export function clearIssues(){try{localStorage.removeItem(key)}catch{}}
