import {
  blue,
  dot,
  green,
  hair,
  ink,
  line,
  mirror,
  paper,
  path,
  place,
  red,
  repeat,
  shade,
  skin,
  wash,
  yellow,
} from "./draw";

// Each number is a position in the wardrobe (../wardrobe.ts).

export function glasses() {
  const lens =
    path(
      "M149 127Q152 121 173 121C191 121 208 125 211 131C214 139 209 154 203 158Q192 165 166 161Q151 159 149 127Z",
      "#bca4fe",
      'stroke="#211f2b" stroke-width="5.6" fill-opacity=".21"',
    ) +
    wash(
      "M148 125Q157 119 177 120L166 125L154 131L152 140L146 133L137 133L137 125Z",
      "#211f2b",
    ) +
    line("M154 123q13-4 31 0M155 145q1 14 16 15", "#827d90", 1.45) +
    line("M158 135l7-7m-6 14 12-14", paper, 2.2) +
    line("M140 128l5 1", "#ccc3bd", 2);
  return (
    line("M210 133Q220 129 230 133", "#211f2b", 6) +
    line("M214 132q6-2 10 0", "#706976", 1.4) +
    mirror(lens)
  );
}
function fringe() {
  return (
    path(
      "M139 129L134 95C145 50 287 54 305 96L300 129L292 128L286 99Q283 104 284 109Q271 105 260 93L263 108Q248 101 238 92L242 105Q230 103 220 89Q218 104 214 110Q205 103 203 92Q193 105 179 110L184 99Q176 105 166 106L166 98Q151 111 149 129Z",
      hair,
    ) +
    line(
      "M202 81q-7 8-8 19M216 85q6 7 8 10M240 82q3 10 12 17M274 91q8 6 11 12",
      hair,
      2,
    ) +
    mirror(line("M139 104l3 15m2-17 1 10m3-15-1 9", "#655964", 1.35))
  );
}
function texturedHair() {
  return (
    fringe() +
    path(
      "M135 105Q127 85 138 69L128 75Q134 57 155 52L147 47Q158 43 171 45Q173 35 196 23L189 37Q211 23 231 27L221 34Q255 23 276 42L274 34Q295 42 300 67L306 60Q313 81 304 104L289 94Q269 96 259 87Q242 90 226 79Q200 95 183 90Q155 104 135 105Z",
      hair,
    ) +
    wash(
      "M140 95Q176 63 206 70Q253 54 299 91L286 96L254 87L235 92L210 84L188 94L163 91L143 111Z",
      hair,
    ) +
    wash(
      "M142 75Q165 43 199 49L179 59L198 57Q180 63 156 85L160 72ZM218 46Q265 24 288 65Q264 49 252 51L267 63Q240 48 218 46",
      "#494450",
    ) +
    line(
      "M145 76Q152 61 174 54M156 82Q167 65 193 57M184 77Q193 65 204 60M207 52Q217 37 237 35M223 56Q249 52 274 76M244 43Q267 41 280 56M285 64Q292 71 294 83",
      "#71656a",
      1.65,
    ) +
    line(
      "M168 50q-10-10-25-10M173 54q1-16 13-27M193 41q9-17 26-23M210 82q3 10 1 19M227 78q10 9 11 18M267 82q11 6 13 15",
      ink,
      2.1,
    )
  );
}
export function headwear(i: number) {
  if (i === 0) return texturedHair();
  if (i === 1)
    return (
      fringe() +
      path(
        "M130 108C118 31 204 17 251 33Q309 43 309 110L285 104Q191 89 130 108Z",
        red,
      ) +
      path("M207 31q2-12 18-8 7 1 5 8Z", red) +
      wash("M129 103Q127 56 185 40Q152 62 153 101Z", "url(#tiny-hatch)") +
      line("M215 31Q157 43 154 101M222 31Q278 38 281 90") +
      dot(150, 72, 3) +
      dot(288, 70, 3) +
      line("M205 78l13-27 12 27m-20-9h16", paper, 5) +
      path(
        "M131 108Q141 98 175 90C255 71 327 94 336 110Q340 119 311 116L271 109Q185 95 131 108Z",
        red,
      ) +
      line("M176 95Q263 77 326 108", "#ffb080", 1.8)
    );
  if (i === 2)
    return (
      fringe() +
      path("M134 98Q123 29 211 26Q302 22 306 88L302 102Z", green) +
      line(
        "M155 85Q151 43 196 29M184 92Q176 48 206 28M215 90Q210 43 216 27M247 90Q250 47 225 28M279 89Q280 46 237 28",
        ink,
        2,
      ) +
      path(
        "M125 97Q126 84 135 83Q220 66 302 81Q310 82 311 93L311 108Q311 114 299 111Q216 96 132 115Q122 113 125 97Z",
        "#6ea589",
      ) +
      repeat(22, (i) =>
        line(
          `M${132 + i * 8} ${80 + Math.pow(i - 11, 2) * 0.072}l-1 22`,
          "#365954",
          1.35,
        ),
      ) +
      path("M245 78l32 2-1 26-32-3Z", paper, 'stroke-width="1.8"') +
      line("m251 96 7-10 5 7 4-4 4 8", green, 2.4)
    );
  return (
    fringe() +
    path("M137 91L151 47C159 25 275 21 284 48L299 90Z", yellow) +
    line("M155 46Q217 59 282 46M149 63l-5 25M287 64l6 22", "#b48130", 2) +
    dot(172, 67, 3) +
    dot(185, 66, 3) +
    path(
      "M135 82Q214 72 299 81L330 120Q317 124 297 117Q230 94 146 117Q128 122 109 118Z",
      yellow,
    ) +
    line("M122 111Q217 80 316 112M129 100Q217 78 310 102", "#b47a2c") +
    wash("M112 117L136 83L166 80L143 115Z", "url(#tiny-hatch)")
  );
}
export function headphones() {
  return (
    path("M117 153C96 -17 334 -22 323 151L313 151C317 -6 109 6 127 153Z", ink) +
    line("M120 111C140 -6 302 4 318 108", "#837989", 2.4) +
    mirror(
      path("M114 137q-12 2-10 21t15 19l11-2-2-39Z", blue) +
        path("M117 132q2-7 12-6 7 0 7 7l4 40q0 8-8 9t-11-6Z", "#403d51") +
        line("M122 134l3 28", "#837989", 2.5) +
        line("M110 145l1 14", paper, 2),
    )
  );
}
/** The cloth of each top, for the sleeves. */
export const tops = ["url(#tiny-cotton)", paper, "#2e4a46", blue, green];
function neck(top: number) {
  const edge = [
    "V207L222 234L200 207",
    "V210Q220 232 200 210",
    "V209Q220 231 200 209",
    "V210L220 226L200 210",
    "V210Q221 230 200 210",
  ][top];
  return (
    path("M200 182H240" + edge + "Z", skin) +
    wash("M202 184H238V201Q219 208 202 200Z", shade)
  );
}
export function shirt(top: number) {
  let details = "";
  if (top === 0)
    details =
      path(
        "M201 206l21 29-19-7-17 7 6-24ZM240 207l-18 28 17-8 15 6-7-22Z",
        "#4a4956",
      ) +
      line("M222 235l-2 62M234 245l23-1-2 17-9 4-11-3Z", "#24232f", 2) +
      repeat(4, (i) => dot(224 - i * 0.5, 243 + 15 * i, 2, "#aaa5a1")) +
      line("M175 239l-1 15m8 31q14 6 27 3M248 277l12-10", "#6e6a76", 1.4);
  if (top === 1)
    details =
      repeat(5, (i) =>
        line(`M${174 - i} ${237 + i * 13}q42 5 ${92 + i * 2} -1`, blue, 6),
      ) +
      path("M189 212Q220 254 249 211Z", blue) +
      line("M199 218q18 17 38 0", paper, 3) +
      path("M238 242l20-1-1 17-10 3-9-5Z", red, 'stroke-width="1.7"');
  if (top === 2)
    details =
      path("M198 212Q221 242 242 211Z", "#1b322e") +
      line(
        "M189 246l-12 10 12 10m53-20 13 10-13 10m-18-27-12 35",
        "#bbf5bd",
        5,
      ) +
      line("M180 291q34 4 81 0", "#628575", 2);
  if (top === 3)
    details =
      path(
        "M178 235Q146 203 184 197L255 197Q291 204 262 235Q237 232 220 239Q197 229 178 235Z",
        "#6988d7",
      ) +
      line("M185 218l34 19 36-18M175 289q47 7 90 0") +
      line("M205 234l-2 22m30-21 1 14", paper, 2.6) +
      dot(203, 257, 2, paper) +
      dot(234, 250, 2, paper) +
      path(
        "M198 264l43-1q6 12 14 14l-2 9-67 1-1-9q10-2 13-14Z",
        "#5a7bce",
        'stroke-width="1.8"',
      );
  if (top === 4)
    details =
      wash("M178 229L261 229L266 288H174Z", "url(#tiny-stitches)") +
      line("M192 216q27 28 56-1M171 287q45 8 98-1", ink, 2.3) +
      line("M180 248l12-8 14 10 15-10 14 10 14-10 12 7", paper, 4.2);
  return (
    path(
      "M172 237L166 283Q161 297 172 298Q219 305 269 297Q280 296 273 278L267 238Q269 218 242 212L200 210Q177 213 172 237Z",
      tops[top],
    ) +
    wash(
      "M173 243L182 247L180 278L199 299L171 296L167 289Z",
      "url(#tiny-hatch)",
    ) +
    line("M172 262l6 6M269 276l-7 5") +
    details +
    neck(top)
  );
}
export function extras(i: number) {
  if (i === 2)
    return (
      path("M180 217L244 278L255 267L193 210Z", "#b98155") +
      line("M187 219l61 54", "#f4bd86", 2) +
      place(
        path("M213 262l12-2 5-7h17l4 7 15 1 1 35h-55Z", ink) +
          path("M211 263h55v11h-55Z", "#e7e1cf", 'stroke-width="2"') +
          dot(219, 268, 2.5, red) +
          dot(240, 279, 15, ink) +
          dot(240, 279, 11, "#aba8ac") +
          dot(240, 279, 8, "#3e425d") +
          dot(243, 276, 3, paper),
        "rotate(9 240 279)",
      )
    );
  if (i === 3)
    return (
      path("M195 222l24 8-15 58-28-9Z", red) +
      line("M181 266l25 9M184 257l25 8", paper, 4) +
      repeat(6, (i) => line(`M${177 + i * 5} ${280 + i * 1.6}l-3 6`, ink, 2)) +
      path(
        "M174 208Q218 220 263 205Q279 210 268 230Q240 247 174 233Q164 226 174 208Z",
        red,
      ) +
      line("M171 221q26 12 65 7M252 218l-19 5", "#9a3931", 2) +
      line("M189 215l-2 18m10-15-2 15M254 214l3 18", paper, 4.5)
    );
  return "";
}
export const fabrics = ["url(#tiny-jeans)", "#d7aa77", "#849471", "#575a71"];
function shoe(i: number) {
  return (
    path(
      "M172 342L205 345Q212 351 211 366Q181 373 149 366Q146 351 172 342Z",
      i === 1 ? "#8c5440" : i === 2 ? paper : red,
    ) +
    path(
      "M149 360Q157 355 171 356Q164 349 157 350Q150 352 149 360Z",
      paper,
      'stroke-width="1.7"',
    ) +
    path(
      "M148 359Q181 364 212 359L212 368Q177 372 149 367Z",
      paper,
      'stroke-width="2.2"',
    ) +
    line("M167 347l9 6m-2-9 10 8", paper, 2.7) +
    line("M157 364l24 2m25-3-7 1", "#746969", 1.25) +
    dot(199, 352, 3, i === 2 ? blue : paper)
  );
}
export function bottom(i: number, sitting: boolean) {
  const fabric = fabrics[i];
  if (sitting) {
    const leg = i === 2 ? skin : fabric;
    const sole =
      path(
        "M235 351L241 328Q248 316 262 315C283 312 296 339 275 352Q254 362 235 351Z",
        i === 1 ? "#8c5440" : red,
      ) +
      path(
        "M256 348C256 333 268 317 280 323C291 329 287 348 275 354Q256 362 256 348Z",
        paper,
      ) +
      line("M270 328l10 5m-15 2 12 6m-15 1 11 6", "#9a8d7e", 1.8);
    // The far ankle tucks behind the near shin.
    return (
      path(
        "M132 311C130 288 148 274 169 278C188 281 196 294 220 294C244 294 252 281 271 278C300 273 317 301 300 325Q284 348 219 347Q149 349 132 311Z",
        fabric,
      ) +
      wash("M160 300Q219 327 284 300L272 332H165Z", "url(#tiny-hatch)") +
      path(
        "M187 322Q221 318 263 302C290 290 310 309 291 327Q274 342 197 351Z",
        leg,
      ) +
      line("M271 307q12-4 17 6M256 331q16-2 23-8") +
      place(sole, "translate(440 0) scale(-1 1)") +
      path(
        "M250 323C213 317 196 308 175 302C145 292 129 315 151 331Q171 346 241 353Z",
        leg,
      ) +
      line("M149 315q4-10 17-8M163 329q10 6 29 8") +
      (i === 3
        ? line(
            "M148 318q12 18 82 25M152 314q12 16 79 24M240 317l36-14",
            paper,
            2.4,
          )
        : "") +
      (i === 1
        ? path("M172 304l32 11-7 19-30-10Z", fabric, 'stroke-width="2"') +
          line("M171 310l30 11") +
          dot(184, 319, 2)
        : "") +
      path(
        "M235 318L249 321L241 354L227 352Z",
        i === 2 ? paper : i === 0 ? "#abbed4" : fabric,
        'stroke-width="2.2"',
      ) +
      sole
    );
  }
  return (
    mirror(shoe(i)) +
    (i === 2
      ? mirror(
          path("M176 306l-4 36q11 6 29 3l5-44Z", skin) +
            path("M171 336l34 2-2 10-32-3Z", paper) +
            line("M175 340l26 2", red, 2),
        )
      : "") +
    path(
      i === 2
        ? "M173 281L158 320L206 326L220 307L230 326L280 319L268 281Z"
        : "M171 277L162 321L165 327L160 342Q177 349 207 348L219 308L231 347Q250 349 280 342L276 329L279 322L269 282Z",
      fabric,
    ) +
    mirror(
      wash(
        i === 2
          ? "M176 289L170 319L161 316Z"
          : "M178 289L171 323L182 345L161 341L166 325L163 320L170 289Z",
        "url(#tiny-hatch)",
      ) +
        line("M188 298q-6 10-17 11M204 316l7 3") +
        (i === 2
          ? ""
          : path(
              "M160 334L209 339L206 350Q179 350 159 343Z",
              i === 0 ? "#abbed4" : fabric,
              'stroke-width="2.2"',
            )) +
        (i === 1
          ? path("M163 308l26 4-4 19-25-3Z", fabric, 'stroke-width="2"') +
            line("M163 315l24 4") +
            dot(175, 321, 1.8)
          : "") +
        (i === 3 ? line("M176 300l-6 32M182 300l-6 32", paper, 2) : ""),
    ) +
    line("M215 302l-1 6 5 1M166 326l9 3")
  );
}
