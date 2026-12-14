import { useId } from "react";
import type { Role } from "../logic/mission.ts";
const ink = "#142f32",
  paste = "#fff7e2",
  orange = "#ff6b37",
  dark = "#295457";

function Wheel({ x, y }: { x: number; y: number }) {
  return (
    <g transform={"translate(" + x + " " + y + ") skewY(-20)"}>
      <path fill={ink} d="M0 -28h-13a23 27 0 1 0 0 54H0z" />
      <ellipse rx="23" ry="27" fill={dark} />
      <ellipse rx="15" ry="18" fill={paste} strokeWidth={3} />
      <ellipse rx="6" ry="8" fill={ink} />
      <path d="M0 -13v2m0 22v2m-11 -14h2m18 0h2" strokeWidth="3" />
    </g>
  );
}
function Van({ pattern }: { pattern: string }) {
  return (
    <g
      stroke={ink}
      strokeWidth="3"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path
        fill="#a1b8ac"
        stroke="none"
        d="M60 305L471 160l117 37-368 174-117-25z"
      />
      <path d="M142 262l336-97 72 55-13 33-301 110-106-50z" fill={ink} />
      <Wheel x={181} y={302} />
      <path d="M206 113L397 41l139 52v136l-191 76-139-52z" fill={paste} />
      <path d="M206 113l139 54 191-74M345 167v138" fill="none" />
      <path d="M208 115l135 53v134l-135-50z" fill="#bfd0bf" stroke="none" />
      <path d="M345 285l191-75v19l-191 76z" fill={orange} />
      <path
        d="M350 174l180-72v99l-180 71z"
        stroke="none"
        fill={"url(#" + pattern + ")"}
      />
      <path
        d="M211 120l134 52M354 173l176-70m-175 171l175-69m0-98v99"
        fill="none"
        strokeWidth="1.8"
      />
      <g transform="translate(408 175) skewY(-21)" strokeWidth={0}>
        <path
          fill={ink}
          d="M-21 0h34v9h-34zm-10 17H4v9h-35zm-11 17h40v9h-40z"
        />
        <path d="M7 0h32v-12L82 16 41 54V42H9l26-23z" fill={orange} />
        <path d="M25 0h14v-12l43 28-8 7-44-18z" fill={ink} />
      </g>
      <path d="M91 246l30-69 75-30 129 51 9 103-82 34-162-54z" fill={orange} />
      <path fill="#e85b29" d="M224 242l101-44 9 103-82 34-33-22z" />
      <path d="M121 177l75-30 129 51-79 30z" fill="#ff9863" />
      <path d="M155 165v-13l23-8 95 38v12l-23 9z" fill={paste} />
      <path d="M155 152l95 38 23-8m-23 8v13" fill="none" />
      <path d="M126 190l111 44-19 51-112-45z" fill={dark} />
      <path
        d="M127 193l45 18-33 41-31-13zM182 215l11 4-35 40-10-4z"
        fill="#50817b"
        stroke="none"
      />
      <path d="M247 235l56-23 7 44-78 32z" fill={dark} />
      <path d="M254 236l17-7-19 47-17 7z" fill="#608f83" stroke="none" />
      <path d="M308 213l4 47-1 21m-20-7 10-4" strokeWidth="2" fill="none" />
      <path d="M89 244l134 53v49l-134-54z" fill={orange} />
      <path fill={ink} d="M115 264l82 33v25l-82-32z" />
      <path d="M125 276l62 24m-62-16 62 24" stroke={paste} strokeWidth="2" />
      <path d="M93 254l16 6v14l-16-6zm111 44 17 7v15l-17-7z" fill={paste} />
      <path d="M84 280l141 55 25-9v16l-25 10-141-55z" fill={paste} />
      <path d="M225 335v17" fill="none" />
      <path
        d="M231 268l-8-4v-15l10-4 5 2v18zM98 217l-10 2v-17l11-3v17z"
        fill={ink}
      />
      <path d="M222 271l9-4m-128-43-10-9" fill="none" />
      <path d="M343 312l42-16v-21l-42 16z" fill={paste} />
      <Wheel x={285} y={319} />
      <Wheel x={421} y={272} />
      <Wheel x={477} y={252} />
      <path
        d="M250 316c4-48 53-66 69-28m64-12c5-40 44-63 64-40m-6-3c12-27 52-39 68-12"
        fill="none"
        strokeWidth="5"
      />
      <path d="M138 294l36 15v12l-36-15z" strokeWidth="1.5" fill={paste} />
    </g>
  );
}
function Cup() {
  return (
    <g
      stroke={ink}
      strokeWidth="3.3"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <ellipse
        cx="319"
        cy="293"
        rx="224"
        ry="50"
        fill="#8ab5a2"
        stroke="none"
      />
      <path d="M109 119l125-56 198 55v179l-139 44-184-66z" fill={paste} />
      <path d="M109 119l178 63 145-64m-144 66 5 157" fill="none" />
      <path fill={dark} d="M119 137l154 54 2 85-156-54z" />
      <path fill="#b3e3be" d="M132 151l130 46v62l-130-46z" />
      <path fill={ink} d="M146 174l47 17v9l-47-16zm0 15 31 11v9l-31-11z" />
      <path d="M219 214l10 17 18-22" strokeWidth={8} fill="none" />
      <path d="M168 120l101-44 108 32-97 50z" fill={ink} />
      <path
        d="M212 121V53l11-9 13 10 11-4 9 10 13-3 11 11 11-1 20 17v77z"
        fill={paste}
      />
      {[0, 1, 2, 3].map((i) => (
        <path
          key={i}
          d={
            "M227 " +
            (72 + i * 12) +
            "l" +
            (i === 2 ? 30 : 64) +
            " " +
            (i === 2 ? 12 : 25)
          }
          strokeWidth="4"
        />
      ))}
      <path d="M322 253l207-3 43 44-136 57-141-44z" fill={ink} stroke="none" />
      <path d="M346 150l17 138q61 56 128 8l15-145z" fill={paste} />
      <path d="M350 181q76 48 152 3l-8 84q-71 42-134-8z" fill={orange} />
      <ellipse
        cx="426"
        cy="224"
        rx="27"
        ry="19"
        transform="rotate(-30 426 224)"
        fill={ink}
      />
      <path
        d="M405 239q32-4 38-32"
        stroke={paste}
        strokeWidth="3"
        fill="none"
      />
      <path d="M336 134v20q91 52 177 0v-19z" fill={dark} />
      <ellipse cx="424" cy="134" rx="88" ry="29" fill={paste} />
      <ellipse cx="424" cy="131" rx="69" ry="19" fill="#bfdac4" />
      <path d="M388 135l16 3" strokeWidth={7} />
      <path
        d="M395 99c-31-29 16-28-4-58m39 51c-16-21 19-38 0-61m31 69c-16-17 17-27 1-46"
        strokeWidth="4"
        fill="none"
      />
      <path fill="#ffc85c" d="M133 274l30-13 108 39-50 23-114-37z" />
      <path fill={paste} d="M125 281l99 34-23 53-102-39z" />
      {[0, 1, 2].map((i) => (
        <path
          key={i}
          d={
            "M135 " +
            (296 + i * 10) +
            "l" +
            (i === 2 ? 30 : 56) +
            " " +
            (i === 2 ? 12 : 22)
          }
          strokeWidth="3"
        />
      ))}
    </g>
  );
}
function Book() {
  return (
    <g
      stroke={ink}
      strokeWidth="3"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <ellipse
        cx="326"
        cy="310"
        rx="234"
        ry="43"
        fill="#91aeb7"
        stroke="none"
      />
      <g transform="matrix(1 .34 -.48 .93 202 39)">
        <rect x="0" y="0" width="291" height="250" rx="8" fill={dark} />
        <path d="M15 12h264v222H15z" fill={paste} />
        <rect x="89" y="-6" width="102" height="23" rx="6" fill={orange} />
        <path d="M36 38h75v12H36z" fill={ink} />
        {[0, 1, 2].map((n) => (
          <g key={n} transform={"translate(35 " + (76 + n * 42) + ")"}>
            <path d="M0 0h21v21H0z" fill="#aedcb8" />
            <path d="M5 9l6 7 17-23" strokeWidth="4" fill="none" />
            <path d="M41 4h133M41 17h79m59 0h39" strokeWidth="4" />
          </g>
        ))}
      </g>
      <g transform="matrix(.95 -.34 .29 .85 327 157)">
        <rect x="4" y="11" width="170" height="227" rx="17" fill={ink} />
        <rect width="170" height="227" rx="17" fill={orange} />
        <rect x="15" y="17" width="140" height="53" rx="5" fill="#d2e6bc" />
        <path
          d="M117 28l-16 28M95 28h6v7h-6zm20 20h6v7h-6z"
          strokeWidth="4"
          fill="none"
        />
        {Array.from({ length: 16 }, (_, n) => (
          <rect
            key={n}
            x={15 + (n % 4) * 36}
            y={84 + Math.floor(n / 4) * 32}
            width="28"
            height="22"
            rx={3}
            fill={n % 4 === 3 ? dark : paste}
          />
        ))}
      </g>
      {[0, 1, 2, 3].map((i) => (
        <g key={i} transform={"translate(244 " + (332 - 13 * i) + ")"}>
          <path d="M-47 0v12c0 26 94 26 94 0V0z" fill="#fd9d36" />
          <ellipse rx="47" ry="18" fill="#ffd461" />
          <path d="M-19-7h38m-38 5h38M0-1v11" strokeWidth={4} />
        </g>
      ))}
    </g>
  );
}
export function Picture({ role, step = 0 }: { role: Role; step?: number }) {
  const id = "ink" + useId().replaceAll(":", "");
  return (
    <svg
      aria-hidden="true"
      className="picture"
      viewBox="0 0 640 410"
      fill="none"
    >
      <defs>
        <pattern
          id={id}
          width="7"
          height="7"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(26)"
        >
          <path d="M0 0V8" stroke={dark} opacity=".3" strokeWidth="1" />
        </pattern>
      </defs>
      <circle
        cx="117"
        cy="116"
        r="66"
        fill={
          role === "cargo" ? "#ffc14d" : role === "desk" ? "#ffac74" : "#f6cb53"
        }
      />
      <g stroke={ink} strokeWidth="2" strokeLinejoin="round">
        <path
          d="M44 114h132q-7-18-27-16-20-36-53-8-23-3-27 15-15-2-25 9zm413-40h123q-3-12-21-12-19-25-45-12-13-6-30 12-22 1-27 12z"
          fill={paste}
        />
        <path
          d="M-10 186l40-22 38 17 41-39 49 28 69-23 105 21 101-30 52 17 47-32 44 23 62-29 30 24v162H-10z"
          fill={role === "cargo" ? "#c3cebf" : "#b0cabb"}
          stroke="none"
        />
        <path
          d="M0 199h16v-31h17v9h13v-22h31v17h23v-33h14v66H0zm526-16v-33h17v10h15v-42h14v19h10v-20h23v34h14v-12h22v60H528z"
          fill="#7ea097"
          stroke="none"
        />
        <path
          d="M-11 240L640 157v103L270 419H0z"
          fill={paste}
          opacity=".6"
          stroke="none"
        />
        <path
          d="M-11 309L488 113m-199 302 383-162"
          fill="none"
          stroke={ink}
          opacity=".45"
        />
        <path
          d="M13 317l490-194m-265 290 413-165"
          fill="none"
          stroke={ink}
          strokeDasharray="24 16"
          strokeWidth="3"
          opacity=".6"
        />
        <path
          d="M13 269l31-12m-20 27 56-23m462 66 51-22m-16 24 28-11"
          fill="none"
          strokeWidth="3"
        />
      </g>
      <g className="object">
        {role === "cargo" ? (
          <Van pattern={id} />
        ) : role === "studio" ? (
          <Cup />
        ) : (
          <Book />
        )}
      </g>
      {step === 1 && (
        <g
          transform="translate(500 34) rotate(8)"
          stroke={ink}
          strokeWidth="4"
          strokeLinejoin="round"
        >
          <path d="M0 72L46 0l45 72z" fill="#ffd353" />
          <path d="M46 26v20m0 11v1" strokeWidth="8" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}
