export function Mark() {
  return (
    <svg
      width="41"
      height="41"
      viewBox="0 0 44 44"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M21 39C16 31 3 24 3 14.7 3 5 15 1 22 10.3 30 1 41 5.4 41 14.5 41 25 28 31 23 39Q22 41 21 39Z"
        fill="#ff633b"
      />
      <path
        d="M12 28.7c3.5-4.4 16.7-3.2 16.7-8.3 0-4.5-12.4-1-12.4-5 0-2 3.3-3.7 6-5.2"
        stroke="#fff"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <circle cx="22" cy="10.3" r="3" fill="#fff" />
    </svg>
  )
}
export function Blankets() {
  return (
    <svg className="blankets" viewBox="0 0 172 145" aria-hidden="true">
      <defs>
        <pattern id="weave" width="4" height="4" patternUnits="userSpaceOnUse">
          <path
            d="M0 3l2-2 2 2"
            stroke="#fff"
            strokeWidth=".6"
            fill="none"
            opacity=".38"
          />
        </pattern>
        <linearGradient id="strap" x2="0" y2="1">
          <stop stopColor="#ffedbe" />
          <stop offset="1" stopColor="#ffc976" />
        </linearGradient>
      </defs>
      <ellipse cx="87" cy="130" rx="66" ry="8" fill="#82422b" opacity=".1" />
      <g transform="rotate(-7 89 94)">
        {['#503c98', '#f5993c', '#eb502c'].map((c, i) => (
          <g
            key={c}
            transform={'translate(' + (19 + i * 2) + ' ' + (98 - i * 26) + ')'}
          >
            <path
              d="M15 0h94c15 0 19 7 19 16 0 7-5 14-15 14H16C-5 30-5 0 15 0"
              fill={c}
            />
            <path
              d="M15 0h94c15 0 19 7 19 16 0 7-5 14-15 14H16C-5 30-5 0 15 0"
              fill="url(#weave)"
            />
            <path
              d="M14 5h93c16 0 18 18 0 18H14Q-1 14 14 5Z"
              fill="#281540"
              opacity=".25"
            />
            <path
              d="M105 11H17q-9 0-6 6h97c6 0 7-6-3-6"
              fill={['#9686e4', '#ffd688', '#ff9371'][i]}
            />
            <path
              d="M18 1C9 7 8 20 19 29M25 1c-9 8-8 22 1 28M94 1q-6 13 2 28"
              stroke="#fff1bc"
              strokeWidth="3.5"
              opacity=".78"
              fill="none"
            />
            <path
              d="M0 18q0 12 18 12h95q14 0 15-15-7 10-21 10H19Q5 25 0 18"
              fill="#351230"
              opacity=".16"
            />
          </g>
        ))}
        <path
          d="M76 52H98Q94 66 99 78Q95 92 98 105L96 128H72Q69 115 73 103Q69 88 74 78Q70 65 76 52"
          fill="url(#strap)"
        />
        <path
          d="M25 58Q29 49 59 41Q68 39 126 44Q139 44 147 60L130 57H38Z"
          fill="#ff7956"
        />
        <path
          d="M44 48q25-15 85-4l-23 10-11 2H75l19-14-25-1z"
          fill="#ffad79"
          opacity=".92"
        />
        <path d="M75 56l21-14 19 1-19 14" fill="#ffedbe" />
        <g transform="rotate(13 85 89)">
          <rect
            x="65"
            y="70"
            width="40"
            height="37"
            rx="8"
            fill="#fffcf1"
            stroke="#edb86c"
            strokeWidth="2"
          />
          <path
            d="M85 100c-5-5-16-11-10-18 3-3 8-1 10 2 3-5 10-5 11 1 2 6-8 12-11 15"
            fill="#ff6036"
          />
        </g>
      </g>
      <g fill="#f9683e">
        <path d="M70 32C63 25 52 22 56 14q4-6 11 1c3-9 12-7 12 0 0 5-5 13-9 17" />
        <path
          transform="translate(102 0) rotate(22)"
          d="M6 24C-10 16-4 8 2 12l3 2q7-12 10-2t-9 12"
        />
      </g>
      <path
        d="M24 46l-7-4m18-4-4-9m98 4 5-8m1 18 9-4"
        stroke="#eda036"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  )
}
export function Avatar({ name }: { name: string }) {
  if (name !== 'Riya') return <span className="initial">{name.charAt(0)}</span>
  return (
    <svg aria-hidden="true" width="40" height="40" viewBox="0 0 40 40">
      <circle cx="20" cy="20" r="20" fill="#ffe1b9" />
      <path d="M6 32c2-7-1-25 13-26 11-3 14 12 15 22q1 8-14 8" fill="#382035" />
      <path d="M15 22h10v11H15" fill="#b25c32" />
      <path d="M9 37Q8 29 15 28q6 5 10 0 6 0 7 8-10 8-23 1" fill="#e95131" />
      <ellipse cx="20" cy="18.7" rx="9.2" ry="10.5" fill="#df8c56" />
      <path d="M10 17Q10 6 20 6q9 1 10 12-8-3-8-8-4 6-12 7" fill="#382035" />
      <circle cx="16.3" cy="19" r="1" />
      <circle cx="24" cy="19" r="1" />
      <path
        d="M17 23q3 3 6 0"
        stroke="#592638"
        strokeWidth="1.1"
        fill="#fff"
        strokeLinecap="round"
      />
      <g fill="#ffd678">
        <circle cx="10" cy="23" r="1.5" />
        <circle cx="30" cy="23" r="1.5" />
      </g>
    </svg>
  )
}
export function Building({ centre = false }: { centre?: boolean }) {
  return (
    <svg aria-hidden="true" className="building" viewBox="0 0 172 126">
      <ellipse cx="87" cy="110" rx="75" ry="9" fill="#28253b" opacity=".09" />
      <g fill="#95ba82">
        <ellipse cx="21" cy="85" rx="12" ry="22" />
        <ellipse cx="14" cy="91" rx="9" ry="15" />
        <ellipse cx="150" cy="79" rx="14" ry="29" />
      </g>
      <path
        d="M19 108V86m131 22V67m0 22 8-9"
        stroke="#568463"
        strokeWidth="3"
        fill="none"
      />
      <path d="M24 103q14-28 26-2m82 1q6-23 16-10t16 11" fill="#63986b" />
      {centre ? (
        <g>
          <path d="M30 106V47L81 24l58 24v58z" fill="#d4b6f8" />
          <path d="M106 47h33v59h-33" fill="#8b6bcb" />
          <path d="M34 48h74v57H34" fill="#b197e4" />
          <path d="M45 105V58h54v47" fill="#4e3e78" />
          <path d="M45 60h54v20H45" fill="#7560b5" />
          <path
            d="M47 66h50m-50 7h50m-50 7h50"
            fill="none"
            stroke="#ad99e8"
            strokeWidth="2"
          />
          <path d="M70 19h32l44 28h-34z" fill="#6145a5" />
          <path d="M25 49l45-30 46 30z" fill="#d3b6fd" />
          <path
            d="M24 49l46-30 46 30h29"
            stroke="#392960"
            strokeWidth="6"
            strokeLinejoin="round"
            fill="none"
          />
          <g fill="#ffe6a0">
            <path d="M115 61h7v13h-7zm11 0h7v13h-7z" />
            <circle cx="70" cy="37" r="7" />
          </g>
          {[
            [92, 91],
            [65, 91],
            [92, 73],
          ].map(([x, y]) => (
            <g key={x + y} transform={'translate(' + x + ' ' + y + ')'}>
              <rect
                rx="2"
                width="25"
                height="18"
                fill="#ea8d46"
                stroke="#9f4c34"
              />
              <path d="M17 0h8v18h-8" fill="#c1653d" />
              <path d="M6 0h5v7H6" fill="#ffda99" />
            </g>
          ))}
        </g>
      ) : (
        <g>
          <path d="M40 45h94v62H40" fill="#e88d5e" />
          <path d="M27 44h80v63H27" fill="#ffbe82" />
          <path d="M21 44h121l-12-19H33Z" fill="#ad4028" />
          <path d="M21 44h92l-8-19H33Z" fill="#f56733" />
          <path d="M54 106V42l28-24 28 24v64" fill="#ffe2aa" />
          <path
            d="M47 44L82 14l33 30"
            stroke="#bf4933"
            strokeWidth="7"
            strokeLinejoin="round"
            fill="none"
          />
          <path d="M68 106V80a14 14 0 1 1 28 0v26" fill="#573b65" />
          <path
            d="M82 58c-4-4-14-10-10-16q5-5 10 1 6-7 10-1c5 6-7 14-10 16"
            fill="#ee5534"
          />
          {[34, 115].map((x) => (
            <g key={x}>
              {[53, 78].map((y) => (
                <g key={y}>
                  <rect
                    x={x}
                    y={y}
                    width="13"
                    height="18"
                    rx="2"
                    fill="#604965"
                  />
                  <rect
                    x={x + 2}
                    y={y + 2}
                    width="9"
                    height="12"
                    fill="#ffde93"
                  />
                  <path
                    d={'M' + (x + 6.5) + ' ' + y + 'v16'}
                    stroke="#604965"
                  />
                </g>
              ))}
            </g>
          ))}
          <path d="M65 102h35v4H65m-5 0h45v4H60" fill="#906256" />
        </g>
      )}
      <path
        d="M20 109h137"
        stroke="#7b6657"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M12 49l-3-5m9-2v-6m118-21v-5m7 10 4-3"
        stroke="#e89439"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  )
}
