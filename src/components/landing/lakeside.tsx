// Deterministic scenery keeps the server and browser artwork identical.
function Pines({x,y,count,height,color,step,slope=0}:{
  x:number;y:number;count:number;height:number;color:string;step:number;slope?:number;
}) {
  return <g fill={color}>{Array.from({length:count},(_,i)=>{
    const h=height*(0.42+0.56*Math.pow(Math.sin(i*73.6+height),2));
    return <use key={i} href="#pine" transform={`translate(${x+i*step} ${y-i*slope}) scale(${(h/100).toFixed(4)})`}/>;
  })}</g>;
}

function Runner(){
  return <g transform="translate(571 208) scale(1.08)">
    <ellipse cx="4" cy="265" rx="94" ry="5" fill="#185175" opacity=".16"/>
    {/* Far arm and trailing leg */}
    <path fill="#ad513c" d="M-6 70Q-30 74-53 84L-66 117l-4 10 7 8 5-3 2-12 19-25 37-4Z"/>
    <path fill="#172c50" d="M-20 135Q-32 148-38 169l-19 39-60-26-6 13q38 34 70 40 10 3 17-7l56-71Z"/>
    <path fill="#eb8859" d="M-117 182l-12-5-5 12 13 7 7-11Z"/>
    <path fill="#fff" d="M-126 177l-8-6-9 3-6 21-12 19 5 5 13-7 9-17 9-5-3-5Z"/>
    <path d="M-158 218q10-3 15-12l11-22" fill="none" stroke="#1689ae" strokeWidth="4"/>
    {/* Near leg */}
    <path fill="#203e69" d="M-24 127q-18 26 8 39l57 18q2 26 22 66l14-4-9-72q0-8-7-13L9 126Z"/>
    <path fill="#315580" d="M-27 134q-6 16 20 23l59 19-6 11-62-21q-18-7-11-32Z"/>
    <path fill="#ed905f" d="M63 247l5 11 13-4-5-11Z"/>
    <path fill="white" d="M65 255l6 1 11-6q19 6 31 4 10 0 10 7l-49 9-8-3Z"/>
    <path d="M66 266l5 3 52-8" stroke="#157a9c" strokeWidth="4" fill="none"/>
    {/* Ponytail, face and neck */}
    <path fill="#102e4a" d="M14 22Q6-10-23 6T-69 19q-12 0-23-9 11 23 39 21-17 6-35-1 27 19 62 0T8 33Z"/>
    <path fill="#234c69" d="M7 18Q-5-1-27 11t-42 13q18 7 42-6T7 18Z"/>
    <path fill="#f39969" d="M16 34q6 11-10 24l19 9 6-20q13 5 13-9l5-3-5-9-1-11L22 9Z"/>
    <path fill="#c66848" d="M18 35l15 12-9 9-10-6Z"/>
    <path fill="#102e4a" d="M45 18Q42-1 23 3 0 5 6 28q1 10 12 15l9-15q4-1 8-11Z"/>
    <path stroke="#ff9473" strokeWidth="4" d="M8 13l-4 11"/>
    <ellipse fill="#f39969" cx="27" cy="28" rx="4" ry="5"/>
    <circle fill="white" cx="27" cy="32" r="1.9"/>
    <path d="M41 25h1" stroke="#482d36" strokeWidth="2" strokeLinecap="round"/>
    {/* Windblown coral jersey */}
    <path fill="#ff7659" d="M9 51q9 9 19 7l8 23q9 11-3 23l-19 35-51-3q16-24 18-50Q-14 58 9 51Z"/>
    <path fill="#e34b42" d="M-18 83q3 26-19 53l32 2 21-34-22 10 18-24Z"/>
    <path fill="#ffac75" d="M7 53q12 8 20 7l4 9-20 3Z"/>
    {/* Bent arm */}
    <path fill="#ffab77" d="M-2 82l-10 16q-6 11 7 16l39-6 30-26 9-2 4-8-4-8-11 1-5 8-28 17-17 1 7-9Z"/>
    <path d="M-1 82l-9 16q-6 11 6 14l36-6 29-25-31 17-29 3 11-16Z" fill="#ec8158"/>
    <path fill="#ff8867" d="M-8 82Q-2 54 14 60 34 64 18 93Z"/>
    <path d="M46 79l7 10" stroke="#0c3554" strokeWidth="6"/>
    <circle cx="49" cy="84" r="5" fill="#102d49"/><circle cx="49" cy="84" r="3" fill="#90f5f4"/>
  </g>;
}

export function Lakeside(){
  return <svg className="lake" viewBox="0 0 900 560" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs>
      <linearGradient id="sky" x2="0" y2="1">
        <stop stopColor="#a8e5ff"/><stop offset=".6" stopColor="#effffc"/>
      </linearGradient>
      <linearGradient id="lake" x2="0" y2="1">
        <stop stopColor="#a6edea"/><stop offset="1" stopColor="#42b4df"/>
      </linearGradient>
      <radialGradient id="glow"><stop stopColor="#fff8ce"/><stop offset="1" stopColor="#fffbe1" stopOpacity="0"/></radialGradient>
      <linearGradient id="mist"><stop stopColor="#effbff"/><stop offset=".5" stopColor="#effbff" stopOpacity="0"/></linearGradient>
      <path id="pine" d="M-2 0v-12l-20 2 13-25-9 3 13-26-7 2 9-23-4 1 7-22 8 25-4-3 9 24-7-3 13 27-10-4 14 25-21-3V0Z"/>
    </defs>
    <path fill="url(#sky)" d="M0 0h900v560H0z"/>
    <circle cx="486" cy="195" r="215" fill="url(#glow)"/>
    <circle cx="486" cy="195" r="72" fill="#fffdf0"/>
    <g fill="white" opacity=".7">
      <path d="M120 153q36-7 72-7 46-59 110-23 42-2 57 18l106 12Z"/>
      <path d="M602 108q45-8 77-8 18-29 51-20 22-42 81-16 19 8 24 22l65 19Z"/>
      <path d="M416 232q33-7 78-9 26-32 73-16 32-18 76 10l155 11Z"/>
    </g>
    <path d="M0 287L237 160 394 268l36-14 34 5 87-35 109-58 27 7 70-42 143 78v183H0Z" fill="#a1dfed"/>
    <path d="M651 172l36 1 70-42 105 62-73-23-31-21-10 19-10-5-32 26 4-11-58 15Z" fill="#dcf7fc"/>
    <path d="M0 252L222 203q68 18 127 64t177 33l83-31 50-26 58-15 83-40 100-33v240H0Z" fill="#72c9de"/>
    <path d="M900 211q-78-10-150 51T575 327l-92 21h417Z" fill="#3ca8c4"/>
    <path d="M0 223q192-21 294 41t219 83H0Z" fill="#4bb6cc"/>
    <Pines x={282} y={349} height={46} count={61} color="#40a9bd" step={5}/>
    <path fill="url(#lake)" d="M0 345h900v215H0z"/>
    <path d="M0 345h546l-178 14-110 28L0 369ZM899 348H638l68 17 99 34Z" fill="#259ab8" opacity=".3"/>
    {Array.from({length:48},(_,i)=><rect key={i} x={Math.round(462+Math.sin(i*33)*i*2.8)} y={347+i*2.6}
      width={Math.round(10+Math.abs(Math.sin(i))*50)} height={1+i/34} rx="2" fill="#ffffed" opacity={.85-i/65}/>)}
    {Array.from({length:32},(_,i)=><path key={i} d={`M${100+(i*127)%720} ${355+(i*79)%110}h${14+i}`} stroke="#e9ffff" strokeWidth="2" opacity=".64"/>)}
    <path d="M900 275L795 301 694 336l-101 19 307 5Z" fill="#137e9b"/>
    <Pines x={634} y={351} step={6} slope={1.3} height={92} count={48} color="#137e9b"/>
    <Pines x={735} y={372} step={11} slope={1} height={170} count={20} color="#09647f"/>
    <Pines x={814} y={389} step={28} slope={3} height={330} count={5} color="#094965"/>
    <path fill="#1c9197" d="M900 332Q791 390 654 424T247 487L0 560h900Z"/>
    <path fill="#69c8ab" d="M900 394Q786 402 658 441L194 507 0 560h900Z"/>
    <path fill="#ffedcb" d="M900 411Q665 435 552 469t-394 53L70 560h220Q484 522 647 474t253-41Z"/>
    <path fill="#f6cb97" d="M900 431q-201 15-351 66L235 560h-66q266-42 380-75t351-63Z" opacity=".7"/>
    <path fill="#15949c" d="M900 450Q704 469 563 526L295 560h605Z"/>
    <g fill="none" stroke="#285977" strokeWidth="2.4" strokeLinecap="round">
      <path d="M411 96q10-2 15 6 5-12 16-13M452 73q7 0 10 5 5-9 13-9M480 102q6-1 9 4 2-6 9-7"/>
    </g>
    <Runner/>
    <path d="M900 441Q774 470 736 507T470 560h430Z" fill="#07647a"/>
    {Array.from({length:54},(_,i)=>{
      const x=408+(i*47)%519,y=555-Math.pow((x-408)/520,3)*114;
      return <g key={i} transform={`translate(${x} ${y}) rotate(${Math.round(Math.sin(i)*54)}) scale(${(0.45+Math.abs(Math.cos(i))).toFixed(3)})`}>
        <path d="M0 16Q-17-15-5-39Q6-25 0 16" fill={["#137f85","#06526a","#4ac5ae"][i%3]}/>
        {i%4===0 && <circle cy="-32" r="4" fill="#ffe098"/>}
      </g>
    })}
    <path fill="url(#mist)" d="M0 0h900v560H0z"/>
  </svg>;
}
