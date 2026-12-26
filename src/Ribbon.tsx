export function Ribbon(){
  return <svg className="ribbon" viewBox="0 0 430 140" preserveAspectRatio="none" fill="none" stroke="var(--accent)" aria-hidden="true">
    {Array.from({length:28},(_,j)=>{
      const v=j/27
      return <path key={j} d={`M-25 ${86-v*24} C 100 ${12+84*v} 145 ${160-65*v} 245 ${67-29*v} S 345 ${33+118*v} 467 ${54-32*v}`} opacity={.25+v*.54}/>
    })}
  </svg>
}
