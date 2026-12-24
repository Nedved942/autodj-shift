export type Preferences={
  normalize?:boolean
  songFade?:number
  fallback?:boolean
  recall:boolean
  expanded:boolean
  fade:boolean
  fadeSeconds:number
  minutes:[number,number]
}
const key='autodj-shift.preferences.v1'
export const standard=():Preferences=>({normalize:false,songFade:0,fallback:false,recall:true,expanded:false,fade:false,fadeSeconds:3,minutes:[20,20]})
export function preferences(){
  try{
    const pref:Preferences=JSON.parse(localStorage.getItem(key)??'null')
    if(!pref||!Array.isArray(pref.minutes)||pref.minutes.length!==2||
       !pref.minutes.every(n=>Number.isInteger(n)&&n>=1&&n<=180)||
       !Number.isInteger(pref.fadeSeconds)||pref.fadeSeconds<1||pref.fadeSeconds>8||
       ![pref.recall,pref.expanded,pref.fade].every(b=>typeof b==='boolean'))return standard()
    return {...pref,normalize:pref.normalize===true,songFade:[1,2,3,4].includes(pref.songFade??0)?pref.songFade:0}
  }catch{return standard()}
}
export function writePreferences(pref:Preferences){
  localStorage.setItem(key,JSON.stringify(pref))
}
