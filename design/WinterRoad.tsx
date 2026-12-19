// Original dusk scene for the public walkthrough. All geometry is inline for offline use.
export function WinterRoad({ compact = false }: { compact?: boolean }) {
  return (
    <svg
      className="winterRoad"
      viewBox={compact ? '0 191 640 284' : '0 0 640 520'}
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label="A KindWays van carrying folded blankets past a hillside town at dusk"
    >
      <defs>
        <linearGradient id="kwDusk" x2="0" y2="1">
          <stop stopColor="#282155" />
          <stop offset=".32" stopColor="#7953cd" />
          <stop offset=".56" stopColor="#ff9684" />
          <stop offset=".7" stopColor="#ffca86" />
        </linearGradient>
        <linearGradient id="kwHill" x2="0" y2="1">
          <stop stopColor="#6547ae" />
          <stop offset="1" stopColor="#302459" />
        </linearGradient>
        <g id="kwFir">
          <path
            fill="#1e1a49"
            d="M0 0l-20 54h9l-19 38h15l-24 39h78l-22-39h13L11 54h9Z"
          />
          <path d="M0 0l-20 54h9l-19 38h15l-24 39H0Z" fill="#392778" />
          <path d="M0 0l-13 35 15-7 10 5Z" fill="#b2a5f5" />
        </g>
        <g id="kwHouse">
          <rect width="62" height="66" y="23" rx="3" fill="currentColor" />
          <path d="M-6 30 25 0h17l27 30" fill="#3a296c" />
          <path
            d="M-7 31 24 0h19l27 31"
            fill="none"
            stroke="#c5b5fe"
            strokeWidth="5"
          />
          {[9, 28, 47].map((x) => (
            <g key={x}>
              <rect x={x} y="39" width="9" height="13" rx="1" fill="#ffe395" />
              <rect x={x} y="64" width="9" height="13" rx="1" fill="#ff965c" />
            </g>
          ))}
        </g>
      </defs>
      <path fill="url(#kwDusk)" d="M0 0h640v520H0z" />
      <circle cx="462" cy="113" r="91" fill="#fff1ce" opacity=".07" />
      <circle cx="462" cy="113" r="67" fill="#ffdab2" opacity=".13" />
      <circle cx="462" cy="113" r="47" fill="#fff1ca" />
      {Array.from({ length: 45 }, (_, i) => (
        <circle
          key={i}
          cx={(i * 107 + 46) % 640}
          cy={12 + ((i * 47) % 164)}
          r={i % 4 === 0 ? 2 : 1.2}
          fill="#fff2db"
          opacity={i % 3 === 0 ? 0.5 : 0.94}
        />
      ))}
      {[
        [154, 92],
        [340, 64],
        [520, 184],
        [96, 165],
        [569, 67],
      ].map(([x, y]) => (
        <path
          key={x}
          transform={'translate(' + x + ' ' + y + ')'}
          fill="#ffe7ac"
          d="M0-10Q1 0 8 0Q0 0 0 10Q-1 0-8 0Q0 0 0-10"
        />
      ))}
      <path
        fill="none"
        stroke="#ffa5b3"
        opacity=".57"
        strokeWidth="7"
        strokeLinecap="round"
        d="M50 186h112m205-34h105m11 0h36m-247 46h85m237-54h52"
      />
      <path
        fill="#9577df"
        d="M0 256 91 195l46 28 92-99 110 110 29-24 65 47 116-78 91 66v155H0Z"
      />
      <path
        fill="#d9cfff"
        d="m135 225 94-101 110 110-68-45 2 16-40-35-26 29-2-15ZM466 237l83-58 78 57-60-30-10 11-14-15-38 29 6-13Z"
      />
      <path fill="#7762cc" d="m229 124 110 110-68-45 2 16-40-35-20 12Z" />
      <path fill="url(#kwHill)" d="M0 194 Q148 314 363 261T640 194v273H0Z" />
      {Array.from({ length: 47 }, (_, i) => (
        <circle
          key={i}
          cx={(73 * i) % 640}
          cy={270 + (i % 6) * 6 + 13 * Math.sin(i * 2)}
          r={1 + (i % 2)}
          fill="#ffca8e"
        />
      ))}
      <path fill="#493594" d="M0 245q101-2 242 55t398-38v144H0Z" />
      {[
        [-20, 286, 1],
        [48, 273, 1.16],
        [129, 311, 0.7],
        [179, 303, 0.8],
        [418, 288, 0.9],
        [482, 266, 1.3],
        [570, 274, 1.2],
      ].map(([x, y, k], i) => (
        <use
          href="#kwHouse"
          key={x}
          color={['#6d42a2', '#9156af', '#624093'][i % 3]}
          transform={'translate(' + x + ' ' + y + ') scale(' + k + ')'}
        />
      ))}
      <path fill="#241d55" d="M0 334q177 27 292 22t348-35v151H0Z" />
      {[
        [22, 167, 1.7],
        [88, 274, 0.94],
        [147, 308, 0.65],
        [543, 288, 0.8],
        [605, 160, 1.8],
        [570, 239, 1.2],
      ].map(([x, y, k]) => (
        <use
          href="#kwFir"
          key={x}
          transform={'translate(' + x + ' ' + y + ') scale(' + k + ')'}
        />
      ))}
      <path fill="#c7c5ff" d="M0 398q70-30 162-11t300 4q119-30 178-15v144H0Z" />
      <path fill="#564094" d="M0 426q229-20 640-17v111H0Z" />
      <path
        fill="none"
        d="M0 460q270-18 640-19"
        stroke="#aa90e5"
        strokeWidth="5"
        strokeDasharray="60 42"
      />
      <path fill="#27204e" d="M0 476q144-29 314 9t326-25v60H0Z" />
      <ellipse cx="321" cy="437" rx="172" ry="10" fill="#211847" opacity=".8" />
      <g className="kwVan">
        <path d="M456 390 640 363v57l-184-17Z" fill="#ffe999" opacity=".28" />
        <path
          fill="#fc633a"
          d="M177 400V297q0-17 18-17h164q26 0 39 17l39 56q29 2 29 27v34H177Z"
        />
        <path
          fill="#fff2d9"
          d="M177 361v-64q0-17 18-17h164q26 0 39 17l39 56 17 8Z"
        />
        <path fill="#492c72" d="M349 295h20q11 0 18 9l32 46h-70Z" />
        <path d="M355 297h18l28 50h-16Z" fill="#9c78d9" opacity=".58" />
        <path d="M183 394h261v16H183Z" fill="#ce3936" />
        <rect x="171" y="407" width="303" height="14" rx="6" fill="#251e49" />
        <rect x="448" y="380" width="19" height="20" rx="7" fill="#fff1a4" />
        <rect x="170" y="373" width="13" height="21" rx="4" fill="#ffb466" />
        <path
          d="M335 296v98m16-25h15"
          stroke="#c34545"
          strokeWidth="4"
          fill="none"
          strokeLinecap="round"
        />
        <g transform="translate(228 296) scale(1.46)">
          <path
            d="M22 40C20 35 3 24 3 14Q4-2 22 10Q39-3 41 14Q42 22 22 40"
            fill="#fa5935"
          />
          <path
            d="M12 28q21-6 11-10Q13 15 22 9"
            stroke="white"
            strokeLinecap="round"
            strokeWidth="3"
            fill="none"
          />
        </g>
        {[229, 405].map((x) => (
          <g key={x}>
            <circle cx={x} cy="415" r="27" fill="#21183f" />
            <circle cx={x} cy="415" r="14" fill="#b7abe8" />
            <circle cx={x} cy="415" r="7" fill="#544184" />
          </g>
        ))}
        <rect x="197" y="273" width="140" height="8" rx="4" fill="#251d51" />
        {['#fda74a', '#ed5e5b', '#93dec6'].map((color, i) => (
          <g
            key={color}
            transform={
              'translate(' + (202 + i * 5) + ' ' + (255 - i * 19) + ')'
            }
          >
            <rect width={129 - i * 10} height="19" rx="9.5" fill={color} />
            <path
              d={'M10 10h' + (110 - i * 10)}
              stroke="#422257"
              opacity=".24"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </g>
        ))}
        <path d="M228 216v60m75-60v60" stroke="#392052" strokeWidth="8" />
      </g>
    </svg>
  )
}
