import { useId } from 'react'

const palettes = [
  ['#d9eae6', '#fff8eb', '#476e68', '#c9dacd', '#9cbdb5'],
  ['#dae5f4', '#f9f2e9', '#515d78', '#ebc6aa', '#a2b7c8'],
  ['#f3dfdc', '#fff5ec', '#805b54', '#dfaa94', '#94b4b8'],
  ['#f3e8cb', '#fffbf0', '#416a58', '#bcd3bc', '#a9c5bb'],
  ['#dce6ef', '#fff7f0', '#465d71', '#b8d0da', '#92b3c6'],
  ['#f2e5da', '#fff5dd', '#926350', '#e4bd8a', '#95b5ac'],
]

type Painter = {
  dark: string
  stone: string
  pane: string
  glass: string
}

function Windows({
  x,
  y,
  cols,
  rows = 1,
  w,
  h,
  gap = 5,
  spacing = 6,
  paint,
  arch = false,
}: {
  x: number
  y: number
  cols: number
  rows?: number
  w: number
  h: number
  gap?: number
  spacing?: number
  paint: Painter
  arch?: boolean
}) {
  return (
    <g>
      {Array.from({ length: rows * cols }, (_, i) => {
        const px = x + (i % cols) * (w + gap)
        const py = y + Math.floor(i / cols) * (h + spacing)
        const r = arch ? w / 2 : 0
        const shape = arch ? `M0 ${h}V${r}a${r} ${r} 0 0 1 ${w} 0V${h}Z` : `M0 0h${w}v${h}H0Z`
        return (
          <g key={i} transform={`translate(${px} ${py})`}>
            <path
              d={shape}
              fill={(i + x + y) % 7 === 0 ? '#f4d69e' : paint.glass}
              stroke="#fffef8"
              strokeWidth={1.6}
            />
            <path d={shape} fill={paint.dark} opacity={i % 3 === 0 ? 0.14 : 0.04} />
            <path
              d={`M0 ${r + h * 0.19}H${w}M${w * 0.5} 0V${h}`}
              stroke="#f8fcf8"
              strokeOpacity=".76"
              strokeWidth=".85"
            />
            <path d={`M-1 ${h + 1.5}h${w + 2}`} stroke={paint.dark} strokeOpacity=".28" strokeWidth="1.3" />
          </g>
        )
      })}
    </g>
  )
}

function Entrance({
  x = 160,
  y = 145,
  w = 25,
  h = 23,
  paint,
}: {
  x?: number
  y?: number
  w?: number
  h?: number
  paint: Painter
}) {
  return (
    <g transform={`translate(${x - w / 2} ${y - h})`}>
      <rect width={w} height={h} fill={paint.dark} />
      <rect x="2" y="2" width={w - 4} height={h - 2} fill={paint.glass} opacity=".46" />
      <path d={`M${w / 2} 0v${h}M0 5h${w}`} stroke="#f7f1e7" />
      <rect x="-6" y="-2" width={w + 12} height="3.5" fill={paint.dark} />
      <rect x="-8" y={h} width={w + 16} height="2.5" fill="#b7bdb5" />
      <rect x="-11" y={h + 2.5} width={w + 22} height="2" fill="#d9d9cf" />
    </g>
  )
}

function Tree({ x, size, cool }: { x: number; size: number; cool?: boolean }) {
  const shadow = cool ? '#638c7c' : '#7f9e7a'
  const light = cool ? '#99bdae' : '#adc69a'
  return (
    <g transform={`translate(${x} 150) scale(${size})`}>
      <ellipse cx="2" cy="1" rx="15" ry="2" fill="#5e8163" opacity=".21" />
      <path fill={shadow} d="M-14-21C-15-28-9-43 0-43C8-43 15-30 14-21C14-8-14-7-14-21Z" />
      <path fill={light} d="M-14-22C-15-31-7-44 0-43C6-43 11-32 8-23C6-14-14-11-14-22Z" />
      <path
        d="M-10-26q.5-6 6-11"
        stroke="#fff"
        opacity=".38"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M0 0v-29M0-17l-6-6M0-22l5-6"
        stroke="#526759"
        strokeWidth="1.7"
        fill="none"
        strokeLinecap="round"
      />
    </g>
  )
}

function Facade({ variant, paint }: { variant: number; paint: Painter }) {
  const { dark, stone, pane, glass } = paint
  const paper = '#faf7ef'
  switch (variant) {
    case 0:
      return (
        <>
          <rect x="61" y="82" width="195" height="64" fill="#eee2ce" />
          <Windows x={68} y={90} w={12} h={12} rows={3} cols={2} paint={paint} />
          <Windows x={220} y={90} w={12} h={12} rows={3} cols={2} paint={paint} />
          <path d="M58 82h200" stroke={dark} strokeWidth="4" />
          <rect x="111" y="29" width="98" height="12" fill={stone} />
          <rect x="101" y="39" width="118" height="107" fill={paper} />
          <path d="M101 40h118v7H101zM101 122h118v24H101z" fill={stone} />
          <rect x="98" y="35" width="124" height="6" rx="1" fill={dark} />
          <Windows x={108} y={48} w={16} h={13} rows={4} cols={5} gap={6} paint={paint} />
          <Windows x={110} y={127} w={12} h={12} cols={2} paint={paint} />
          <Windows x={181} y={127} w={12} h={12} cols={2} paint={paint} />
          <Entrance paint={paint} />
        </>
      )
    case 1:
      return (
        <>
          <path d="M58 74l17-23h170l17 23Z" fill={dark} />
          <rect x="64" y="74" width="192" height="72" fill={stone} />
          <rect x="64" y="74" width="192" height="6" fill={dark} opacity=".16" />
          <Windows x={71} y={86} w={14} h={19} cols={2} rows={2} gap={8} spacing={11} paint={paint} arch />
          <Windows x={213} y={86} w={14} h={19} cols={2} rows={2} gap={8} spacing={11} paint={paint} arch />
          <path d="M110 146V71l50-39 50 39v75Z" fill={paper} />
          <path d="M101 74l59-46 59 46Z" fill={dark} />
          <path d="M114 69l46-35 46 35Z" fill="#fff" opacity=".14" />
          <circle cx="160" cy="55" r="10" fill={paper} />
          <path d="M160 48v7l4 3" fill="none" stroke={dark} strokeWidth="1.7" strokeLinecap="round" />
          <rect x="112" y="81" width="96" height="64" fill="#d8cbbd" />
          <rect x="106" y="75" width="108" height="7" fill={paper} />
          <Windows x={124} y={89} w={11} h={38} cols={1} paint={paint} />
          <Windows x={185} y={89} w={11} h={38} cols={1} paint={paint} />
          <Windows x={148} y={89} w={24} h={15} cols={1} paint={paint} />
          <Entrance h={33} w={24} paint={paint} />
          {[111, 137, 176, 202].map((x) => (
            <g key={x}>
              <rect x={x} y="81" width="7" height="64" fill={paper} />
              <rect x={x - 1.5} y="82" width="10" height="5" fill="#efe5d4" />
              <rect x={x - 2} y="139" width="11" height="6" fill={paper} />
            </g>
          ))}
        </>
      )
    case 2:
      return (
        <>
          <path d="M63 146V82h33V49h77v20h59v24h25v53Z" fill={paper} />
          <path d="M96 146V49h77v97Z" fill={stone} />
          <Windows x={105} y={57} w={15} h={15} cols={3} rows={4} gap={7} paint={paint} />
          <Windows x={71} y={89} w={16} h={12} cols={1} rows={3} paint={paint} />
          <Windows x={181} y={76} w={10} h={14} cols={3} rows={3} paint={paint} />
          <rect x="228" y="93" width="29" height="53" fill={glass} />
          <path d="M60 82h36m-4-33h85m-4 20h62m-7 24h33" stroke={dark} strokeWidth="4" />
          <path d="M243 95v50m-15-34h29m-29 17h29" stroke={paper} strokeWidth="2" />
          <rect x="141" y="107" width="60" height="39" fill={paper} />
          <Entrance x={171} w={36} h={29} paint={paint} />
        </>
      )
    case 3:
      return (
        <>
          <rect x="56" y="80" width="208" height="66" fill={paper} />
          {Array.from({ length: 7 }, (_, i) => (
            <g key={i} transform={`translate(${55 + i * 30} 0)`}>
              <path d="M0 80l29-27v27Z" fill={dark} />
              <path d="M6 79l20-18v18Z" fill={pane} />
              <path d="M28 54v26" stroke={dark} strokeWidth="2" />
            </g>
          ))}
          <rect x="56" y="82" width="208" height="8" fill={stone} />
          <Windows x={65} y={93} w={21} h={40} cols={7} gap={7} paint={paint} />
          <rect x="56" y="137" width="208" height="9" fill={stone} />
          <rect x="140" y="102" width="41" height="43" fill={paper} />
          <Entrance x={160.5} w={28} h={35} paint={paint} />
        </>
      )
    case 4:
      return (
        <>
          <rect x="78" y="88" width="168" height="57" fill={stone} />
          <rect x="84" y="97" width="152" height="48" fill={glass} />
          <path d="M78 93h168v9H78Z" fill={dark} opacity=".21" />
          <path
            d="M86 114h150m-140-16v48m17-48v48m17-48v48m59-48v48m17-48v48m17-48v48"
            stroke={paper}
            strokeWidth="3"
          />
          <rect x="110" y="42" width="137" height="50" fill={paper} />
          <rect x="116" y="51" width="115" height="36" fill={glass} />
          <path
            d="M128 50v38m17-38v38m17-38v38m17-38v38m17-38v38m17-38v38"
            stroke={paper}
            strokeWidth="2"
          />
          <path d="M105 44h150M54 91h214" stroke={dark} strokeWidth="6" />
          <rect x="55" y="94" width="13" height="52" fill={paper} />
          {[233, 239, 245, 251].map((x) => (
            <rect key={x} x={x} y="48" width="4" height="40" fill="#cfa883" />
          ))}
          <Entrance w={33} h={33} paint={paint} />
        </>
      )
    default:
      return (
        <>
          <rect x="59" y="79" width="202" height="67" fill="#faeed6" />
          <path d="M51 81l29-24h160l29 24Z" fill="#c58669" />
          <rect x="59" y="82" width="202" height="4" fill={dark} opacity=".25" />
          <Windows x={71} y={90} w={13} h={16} cols={3} paint={paint} gap={6} />
          <Windows x={198} y={90} w={13} h={16} cols={3} paint={paint} gap={6} />
          <Windows x={70} y={114} w={15} h={27} cols={3} gap={5} paint={paint} arch />
          <Windows x={195} y={114} w={15} h={27} cols={3} gap={5} paint={paint} arch />
          <rect x="129" y="54" width="62" height="92" fill={stone} />
          <path d="M121 57l39-29 39 29Z" fill={dark} />
          <path d="M127 60h66M127 96h66M129 142h62" fill="none" stroke={paper} strokeWidth="4" />
          <Windows x={138} y={68} w={11} h={19} cols={3} gap={5.5} paint={paint} arch />
          <path d="M142 145v-23a18 18 0 1 1 36 0v23Z" fill={dark} stroke={paper} strokeWidth="4" />
          <Entrance h={21} w={23} paint={paint} />
        </>
      )
  }
}

export default function CampusArt({ variant }: { variant: number }) {
  const id = useId().replace(/:/g, '')
  const index = Math.abs(Math.floor(variant)) % palettes.length
  const [sky, base, dark, stone, pane] = palettes[index]
  const paint = { dark, stone, pane, glass: `url(#${id}glass)` }
  const sun = index % 2 ? 68 : 253
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      width="100%"
      height="100%"
      viewBox="0 0 320 180"
      preserveAspectRatio="xMidYMid slice"
      style={{ display: 'block' }}
    >
      <defs>
        <linearGradient id={id + 'sky'} x2="0" y2="1">
          <stop stopColor={sky} />
          <stop offset="1" stopColor={base} />
        </linearGradient>
        <linearGradient id={id + 'glass'} x2=".8" y2="1">
          <stop stopColor={pane} />
          <stop offset=".52" stopColor="#dae7e5" />
          <stop offset=".53" stopColor="#edf4ee" />
          <stop offset="1" stopColor={pane} />
        </linearGradient>
      </defs>
      <rect width="320" height="180" fill={`url(#${id}sky)`} />
      <circle cx={sun} cy={55} r={20} fill="#fffbed" opacity=".72" />
      <g opacity=".55" fill="#fff">
        <path d="M12 66q3-8 13-7a13 13 0 0 1 24-2q14-1 17 9Z" />
        <path d="M224 46q6-8 14-6a13 13 0 0 1 23-1q12-2 16 7Z" />
      </g>
      <path
        d="M0 128q7-12 15-8 6-20 22-11 15-14 26 5 19-9 25 11h153q12-22 28-15 9-18 25-7 15-3 26 13v35H0Z"
        fill={pane}
        opacity=".28"
      />
      <path d="M0 143q148-9 320 0v37H0Z" fill="#dbe2cc" />
      <path d="M0 153h320v4H0zM134 180l16-33h20l16 33Z" fill="#eee9dd" />
      <ellipse cx="162" cy="146" rx="114" ry="4" fill={dark} opacity=".1" />
      <Facade variant={index} paint={paint} />
      <path d="M52 146h80m56 0h80" stroke={dark} strokeWidth="1.8" opacity=".42" />
      <Tree x={28} size={0.7} />
      <Tree x={49} size={index % 2 ? 1 : 1.24} cool />
      <Tree x={284} size={index % 2 ? 1.23 : 0.94} cool />
      <Tree x={266} size={0.54} />
    </svg>
  )
}
