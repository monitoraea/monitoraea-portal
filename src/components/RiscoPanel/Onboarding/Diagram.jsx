import { useId } from 'react';

const rkx = (vs) => Math.round((262 - 108 * vs + 214) / 2 + 2);
const rkf = (vs) => Math.max(11, Math.min(16.5, 16.5 * (vs - 0.3) / 0.9)).toFixed(1);

const A = { cx: 112, cy: 98, rx: 128, ry: 50, transform: 'rotate(38 112 98)' };
const E = { cx: 112, cy: 242, rx: 128, ry: 50, transform: 'rotate(-38 112 242)' };
const V = { cx: 262, cy: 170, rx: 108, ry: 54 };

/*
 * Diagrama do risco: ameaça × exposição × vulnerabilidade; vulnerabilidade = sensibilidade (+) e capacidade adaptativa (−), com a EA.
 * A animação entre cartões vem das transições de CSS sobre as variáveis (--vs, --ss, --cs, ...) e sobre r/cx/x do círculo da EA:
 * o mesmo <svg> é reaproveitado entre cartões, só mudam as props.
 */
export default function Diagram({ hl = '', arms = 1, noea = 0, vi = 0.5, si = 0.85, ci = 0.85, ea = 0.55, vs = 1, ss = 1, cs = 1, flow = null }) {
  const u = `onbd${useId().replace(/:/g, '')}`;
  const er = 40 + ea * 36;
  return (
    <svg
      className="ob-dg" viewBox={arms ? '0 0 600 340' : '-6 0 380 340'} data-hl={hl} data-arms={arms} data-noea={noea}
      style={{ '--vi': vi, '--si': si, '--ci': ci, '--vs': vs, '--ss': ss, '--cs': cs }} role="img"
      aria-label="Diagrama do risco: ameaça, exposição e vulnerabilidade se sobrepõem no risco; a vulnerabilidade se divide em sensibilidade, que a aumenta, e capacidade adaptativa, que a reduz e inclui a Educação Ambiental"
    >
      <defs>
        <linearGradient id={`${u}ga`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#C8323A" /><stop offset="1" stopColor="#C2563A" /></linearGradient>
        <linearGradient id={`${u}ge`} x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="#D99A1E" /><stop offset="1" stopColor="#B9852A" /></linearGradient>
        <linearGradient id={`${u}gs`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#B4559F" /><stop offset="1" stopColor="#4460D8" /></linearGradient>
        <linearGradient id={`${u}gea`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#149E8E" /><stop offset="1" stopColor="#B7AE4F" /></linearGradient>
        <clipPath id={`${u}ca`}><ellipse {...A} /></clipPath>
        <clipPath id={`${u}ce`}><ellipse {...E} /></clipPath>
      </defs>
      <g className="g ga"><ellipse {...A} fill={`url(#${u}ga)`} fillOpacity=".88" /><text className="t" x="96" y="88" fontSize="19" textAnchor="middle" transform="rotate(38 96 88)">Ameaça</text></g>
      <g className="g ge"><ellipse {...E} fill={`url(#${u}ge)`} fillOpacity=".88" /><text className="t" x="96" y="262" fontSize="19" textAnchor="middle" transform="rotate(-38 96 262)">Exposição</text></g>
      <g className="g gv"><ellipse className="sv vsz" {...V} fill="#8E4FBF" /><text className="t" x="304" y="176" fontSize="18" textAnchor="middle">Vulnerabilidade</text></g>
      <g className="g gr">
        <g clipPath={`url(#${u}ca)`}><g clipPath={`url(#${u}ce)`}><ellipse className="rk1 vsz" {...V} fill="#F2A7D8" /><ellipse className="rk2 vsz" {...V} fill="#B3124F" /></g></g>
        <text className="rkl" x={rkx(vs)} y="176" fontSize={rkf(vs)} fontWeight="700" textAnchor="middle" fill="#2A0A2E">Risco</text>
      </g>
      <g className="arm g gs">
        <path className="cn" d="M248 140V84Q248 74 258 74H284" /><circle cx="248" cy="140" r="4.5" fill="#FFFFFF" /><circle cx="288" cy="74" r="5" fill="#FFFFFF" />
        <path className={`flow fs${flow === 's' ? ' on' : ''}`} d="M284 74H258Q248 74 248 84V140" stroke="#FF9EC7" />
        <ellipse className="ss ssz" cx="394" cy="74" rx="104" ry="47" fill={`url(#${u}gs)`} /><text className="t" x="394" y="80" fontSize="17.5" textAnchor="middle">Sensibilidade</text>
        <circle cx="248" cy="108" r="13" fill="#FFFFFF" /><path d="M242 108h12M248 102v12" stroke="#B3124F" strokeWidth="2.6" strokeLinecap="round" />
      </g>
      <g className="arm g gc">
        <path className="cn" d="M248 200V250Q248 260 258 260H288" /><circle cx="248" cy="200" r="4.5" fill="#FFFFFF" /><circle cx="292" cy="260" r="5" fill="#FFFFFF" />
        <path className={`flow fc${flow === 'c' ? ' on' : ''}`} d="M288 260H258Q248 260 248 250V200" stroke="#5FE0C6" />
        <ellipse className="sc csz" cx="392" cy="260" rx="98" ry="50" fill={`url(#${u}gs)`} />
        <text className="t" x="378" y="254" fontSize="16.5" textAnchor="middle">Capacidade</text><text className="t" x="378" y="276" fontSize="16.5" textAnchor="middle">Adaptativa</text>
        <circle cx="248" cy="228" r="13" fill="#FFFFFF" /><path d="M242 228h12" stroke="#00664E" strokeWidth="2.6" strokeLinecap="round" />
      </g>
      <g className="arm g gea">
        <circle className="eac" cx={470 + er} cy="260" r={er} fill={`url(#${u}gea)`} fillOpacity=".92" />
        <text className="eat" x={470 + er} y={(268 + ea * 4).toFixed(1)} fontSize={Math.round(22 + ea * 10)} fontWeight="700" textAnchor="middle" fill="#0B2A45">EA</text>
      </g>
    </svg>
  );
}
