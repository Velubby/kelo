/**
 * Kelo the hermit crab, hand-drawn ink style.
 * Every accessory is a group toggled by the stage's data-state via CSS.
 */
export function keloSvg(): string {
  return `
  <svg class="kelo" viewBox="0 0 240 200" aria-hidden="true">
    <path class="ground" d="M28 180 Q120 188 212 179"
      fill="none" stroke="var(--ink)" stroke-width="2" stroke-linecap="round" opacity=".3"/>

    <g class="shell">
      <circle class="shell-fill" cx="154" cy="112" r="55"
        stroke="var(--ink)" stroke-width="2.5"/>
      <path class="shell-spiral"
        d="M178 134 C192 112 186 84 162 74 C136 64 112 80 107 102 C103 122 118 138 136 136 C150 134 158 122 154 110 C151 100 139 98 134 106"
        fill="none" stroke="var(--ink)" stroke-width="2.2" stroke-linecap="round"/>
      <path class="shell-stem"
        d="M154 57 q -3 -11 5 -15 M154 57 q 9 -7 15 -3 M154 57 q -10 -5 -14 2"
        fill="none" stroke="var(--ink)" stroke-width="2.4" stroke-linecap="round"/>
    </g>

    <g class="body">
      <path class="leg back" d="M86 156 q -14 8 -18 20"
        fill="none" stroke="var(--ink)" stroke-width="2.4" stroke-linecap="round"/>
      <path class="body-shape"
        d="M70 130 C56 140 56 160 72 169 C90 179 114 172 121 154 C126 141 119 129 106 125 Z"
        fill="var(--paper-raised)" stroke="var(--ink)" stroke-width="2.5" stroke-linejoin="round"/>
      <path class="legs" d="M100 166 q -9 9 -11 15 M118 163 q -6 9 -6 15"
        fill="none" stroke="var(--ink)" stroke-width="2.4" stroke-linecap="round"/>
      <path class="opening" d="M120 126 q 14 8 14 28"
        fill="none" stroke="var(--ink)" stroke-width="2" opacity=".25"/>
    </g>

    <g class="eyes-open">
      <path d="M84 128 q -12 -12 -17 -24" fill="none" stroke="var(--ink)" stroke-width="2.4" stroke-linecap="round"/>
      <circle cx="67" cy="104" r="6.5" fill="var(--paper-raised)" stroke="var(--ink)" stroke-width="2.2"/>
      <circle cx="65.5" cy="103.5" r="2.2" fill="var(--ink)"/>
      <path d="M99 124 q -3 -14 -10 -25" fill="none" stroke="var(--ink)" stroke-width="2.4" stroke-linecap="round"/>
      <circle cx="89" cy="99" r="6.5" fill="var(--paper-raised)" stroke="var(--ink)" stroke-width="2.2"/>
      <circle cx="87.5" cy="98.5" r="2.2" fill="var(--ink)"/>
    </g>

    <g class="eyes-closed">
      <path d="M84 128 q -12 -12 -17 -24" fill="none" stroke="var(--ink)" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M61 104 q 6 4 12 0" fill="none" stroke="var(--ink)" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M99 124 q -3 -14 -10 -25" fill="none" stroke="var(--ink)" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M83 99 q 6 4 12 0" fill="none" stroke="var(--ink)" stroke-width="2.2" stroke-linecap="round"/>
    </g>

    <g class="brows">
      <path d="M58 95 q 8 -3 14 1 M81 90 q 8 -2 13 2"
        fill="none" stroke="var(--ink)" stroke-width="2" stroke-linecap="round"/>
    </g>

    <g class="claws">
      <path class="claw-big"
        d="M64 142 C46 136 34 148 38 161 C41 172 56 176 65 166 C72 158 71 147 64 142 Z"
        fill="var(--paper-raised)" stroke="var(--ink)" stroke-width="2.5" stroke-linejoin="round"/>
      <path class="claw-seam" d="M47 154 q 9 -3 14 4"
        fill="none" stroke="var(--ink)" stroke-width="2" stroke-linecap="round"/>
      <path class="claw-small" d="M58 170 C48 166 40 172 44 180 C47 187 58 186 61 178"
        fill="var(--paper-raised)" stroke="var(--ink)" stroke-width="2.3" stroke-linecap="round"/>
    </g>

    <g class="pencil">
      <path d="M52 156 l -14 12" stroke="var(--ink)" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M38 168 l 2 -4 l 2 2 z" fill="var(--ink)"/>
    </g>

    <g class="sweat">
      <path d="M44 112 c -5 8 -5 12 0 15 c 5 -3 5 -7 0 -15 Z"
        fill="var(--paper)" stroke="var(--ink)" stroke-width="1.8" stroke-linejoin="round"/>
    </g>

    <g class="zzz">
      <path d="M198 62 h12 l-12 14 h12" fill="none" stroke="var(--ink)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M211 44 h10 l-10 12 h10" fill="none" stroke="var(--ink)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" opacity=".7"/>
      <path d="M221 28 h8 l-8 10 h8" fill="none" stroke="var(--ink)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" opacity=".45"/>
    </g>

    <g class="leaf">
      <path d="M154 45 q -20 -8 -30 4 q 18 8 30 -4 Z M154 45 q 20 -8 30 4 q -18 8 -30 -4 Z"
        fill="var(--sea-tint)" stroke="var(--ink)" stroke-width="2" stroke-linejoin="round"/>
    </g>

    <g class="sparkles">
      <path d="M58 68 l 2.5 6.5 6.5 2.5 -6.5 2.5 -2.5 6.5 -2.5 -6.5 -6.5 -2.5 6.5 -2.5 Z" fill="var(--ink)"/>
      <path d="M78 50 l 1.8 4.6 4.6 1.8 -4.6 1.8 -1.8 4.6 -1.8 -4.6 -4.6 -1.8 4.6 -1.8 Z" fill="var(--ink)" opacity=".7"/>
      <path d="M198 96 l 1.6 4.4 4.4 1.6 -4.4 1.6 -1.6 4.4 -1.6 -4.4 -4.4 -1.6 4.4 -1.6 Z" fill="var(--ink)" opacity=".55"/>
    </g>

    <!-- long break: sunbathing out of the shell -->
    <g class="pose-long">
      <circle cx="42" cy="46" r="13" fill="none" stroke="var(--ink)" stroke-width="2"/>
      <g class="sun-rays" stroke="var(--ink)" stroke-width="2" stroke-linecap="round">
        <path d="M42 21 v8 M42 63 v8 M17 46 h8 M59 46 h8 M24 28 l6 6 M54 58 l6 6 M60 28 l-6 6 M30 58 l-6 6" fill="none"/>
      </g>

      <circle class="shell-fill" cx="170" cy="130" r="46" stroke="var(--ink)" stroke-width="2.5"/>
      <path d="M190 148 C202 130 197 107 177 98 C155 90 135 103 131 122 C127 138 140 152 155 150 C167 148 173 138 170 128 C167 120 158 118 153 125"
        fill="none" stroke="var(--ink)" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M170 84 q -3 -10 4 -14 M170 84 q 8 -6 13 -3 M170 84 q -9 -4 -13 1"
        fill="none" stroke="var(--ink)" stroke-width="2.4" stroke-linecap="round"/>

      <path d="M170 68 q -20 -8 -30 4 q 18 8 30 -4 Z M170 68 q 20 -8 30 4 q -18 8 -30 -4 Z"
        fill="var(--sea-tint)" stroke="var(--ink)" stroke-width="2" stroke-linejoin="round"/>

      <path d="M128 146 C 104 138 78 144 70 158 C 63 170 74 180 92 178 C 112 176 126 166 126 154 Z"
        fill="var(--paper-raised)" stroke="var(--ink)" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M76 176 q -10 2 -14 6 M92 178 q -6 2 -8 5"
        fill="none" stroke="var(--ink)" stroke-width="2.2" stroke-linecap="round"/>

      <path d="M84 150 q -10 -10 -16 -18" fill="none" stroke="var(--ink)" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M62 132 q 6 4 12 0" fill="none" stroke="var(--ink)" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M98 146 q -4 -12 -10 -20" fill="none" stroke="var(--ink)" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M82 126 q 6 4 12 0" fill="none" stroke="var(--ink)" stroke-width="2.2" stroke-linecap="round"/>

      <path d="M64 152 C 48 148 36 158 40 169 C 43 177 55 178 63 169 C 69 161 69 155 64 152 Z"
        fill="var(--paper-raised)" stroke="var(--ink)" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M46 162 q 9 -3 14 4" fill="none" stroke="var(--ink)" stroke-width="2" stroke-linecap="round"/>
      <path d="M70 168 C 62 164 54 168 57 175 C 60 181 69 180 72 173"
        fill="var(--paper-raised)" stroke="var(--ink)" stroke-width="2.3" stroke-linecap="round"/>

      <path d="M86 164 q 5 3 10 1" fill="none" stroke="var(--ink)" stroke-width="2" stroke-linecap="round"/>
    </g>
  </svg>`;
}
