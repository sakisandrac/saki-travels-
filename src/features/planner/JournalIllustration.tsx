type Tone='closet'|'travel'|'finance'|'library';
export function JournalIllustration({tone}:{tone:Tone}){
 return <svg className="journal-illustration" viewBox="0 0 160 94" aria-hidden="true" focusable="false" fill="none">
  {tone==='closet'?<>
   <g transform="rotate(-10 65 45)">
    <path d="M42 22L52 15H63Q69 29 76 15H87L99 24L91 40L81 34L93 82H40L51 34L41 40L32 26Z" fill="#f8ecf1" stroke="#ad8da9" strokeWidth="1.3"/>
    <path d="M49 51H86 M56 52L51 80 M72 52L78 80" stroke="#d6a8be"/>
    <path d="M52 15Q63 -2 76 15M64 6Q64 1 69 1" stroke="#7894b4" strokeWidth="2" strokeLinecap="round"/>
    <path d="M57 49Q45 39 47 48Q49 55 57 49Q70 38 69 48Q67 55 57 49M57 51L51 63M57 51L63 61" fill="#e9b4cb" stroke="#b482a2"/>
   </g>
   <g transform="translate(99 46) rotate(12)"><path d="M7 15Q4 -13 23 1Q29 5 29 15" stroke="#987e65" strokeWidth="3"/><rect y="12" width="38" height="28" rx="5" fill="#e2cdb4" stroke="#af9279"/><path d="M1 19L19 30L37 19" stroke="#af9279"/><circle cx="19" cy="30" r="3" fill="#c5a171"/></g>
   <text x="113" y="24" fontSize="19" fill="#7394b9">✧</text><text x="16" y="71" fontSize="17" fill="#7394b9">♡</text>
  </>:tone==='travel'?<>
   <g transform="translate(17 13) rotate(-9 30 36)"><rect width="48" height="68" rx="4" fill="#c78da5" stroke="#a96d87"/><rect x="5" y="5" width="38" height="58" rx="2" stroke="#f1d7b7"/><text x="24" y="20" fontSize="7" textAnchor="middle" fill="#fff1d9">PASSPORT</text><circle cx="24" cy="39" r="10" stroke="#ffe2bf"/><ellipse cx="24" cy="39" rx="5" ry="10" stroke="#ffe2bf"/><path d="M14 39H34" stroke="#ffe2bf"/></g>
   <g transform="translate(72 19) rotate(11 32 30)"><rect width="62" height="65" rx="1" fill="#fffdf5" stroke="#e0c5b7"/><rect x="6" y="6" width="50" height="43" fill="#e3c4d6"/><path d="M6 49L27 18L56 49Z" fill="#aabec7"/><path d="M18 29L27 18L36 29L29 26L25 30Z" fill="#fffaf1"/><circle cx="43" cy="17" r="7" fill="#fff4d3"/><path d="M10 55H43" stroke="#c7b0a7"/><rect x="18" y="-4" width="26" height="8" fill="#eed7ac" opacity=".8"/></g>
   <path d="M101 11Q113 -4 128 9" stroke="#b57591" strokeDasharray="2 3"/><path d="M125 9L143 1L137 18L133 12Z" fill="#c78da5" stroke="#b57591"/><text x="9" y="90" fontSize="13" fill="#b57591">♡</text>
  </>:tone==='finance'?<>
   <g transform="translate(37 14) rotate(-7 39 35)"><rect width="75" height="70" rx="5" fill="#fcf8ec" stroke="#a6b698"/>
    {[17,28,39,50,61].map(y=><path key={y} d={'M11 '+y+'H64'} stroke="#c5cfbc"/>)}
    {[10,22,34,46,58].map(y=><rect key={y} x="-3" y={y-2} width="9" height="4" rx="2" fill="#809276"/>)}
    <text x="38" y="14" textAnchor="middle" fontFamily="Georgia" fontSize="9" fill="#66805e">little savings</text><path d="M14 25L17 28L22 22M14 36L17 39L22 33" stroke="#88a57b" strokeWidth="1.5"/>
   </g>
   {[0,1,2].map(i=><g key={i} transform={'translate('+(112+i*7)+' '+(62-i*5)+')'}><circle r="12" fill="#e5d3a1" stroke="#bda16e"/><circle r="9" stroke="#c8ae7e"/><text y="4" textAnchor="middle" fontSize="11" fill="#998152">$</text></g>)}
   <path d="M26 75Q17 52 23 25M23 45Q9 35 12 28Q23 30 23 45M23 58Q39 48 36 40Q24 45 23 58M23 31Q31 18 29 13Q18 18 23 31" stroke="#789774" fill="#a7bc9d"/><text x="130" y="24" fontSize="16" fill="#a68b55">✧</text>
  </>:<>
   <g transform="translate(22 54) rotate(-4 50 10)"><rect width="105" height="15" rx="2" fill="#ae95c5"/><rect x="6" y="3" width="94" height="9" fill="#fff9e9"/><rect y="17" width="113" height="15" rx="2" fill="#d6a5bb"/><rect x="6" y="20" width="102" height="9" fill="#fff9e9"/><path d="M7 7H97M7 24H105" stroke="#dfd4cc" strokeWidth=".7"/></g>
   <g transform="translate(24 10) rotate(5 52 23)"><path d="M0 6Q25 -3 52 11Q78 -3 104 6V44Q78 36 52 48Q26 36 0 44Z" fill="#fffaf1" stroke="#ab92bd"/><path d="M52 11V48M9 16Q29 11 44 21M9 25Q29 20 44 30M60 21Q81 11 95 16M60 30Q81 20 95 25" stroke="#d6c5df"/><path d="M76 4V30L82 25L88 30V3" fill="#bc91ce"/></g>
   <text x="131" y="28" fill="#ac83c1" fontSize="22">♡</text><text x="9" y="36" fill="#ac83c1" fontSize="15">✧</text>
  </>}
 </svg>;
}
