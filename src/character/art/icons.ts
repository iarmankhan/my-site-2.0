import type { WardrobeButton } from "../wardrobe";
import {
  blue,
  dot,
  hair,
  line,
  paper,
  path,
  place,
  red,
  wash,
  yellow,
} from "./draw";

/** The buttons under him. */
export const icons: Record<WardrobeButton, string> = {
  head: place(
    path("M7 39Q6 13 27 12Q46 10 48 36Q29 36 7 39Z", red) +
      path("M23 12q2-6 7 0Z", red) +
      line("M26 13Q14 17 15 35M27 13q10 3 12 20") +
      wash("M8 36Q9 21 19 17L15 34Z", "url(#tiny-hatch)") +
      path("M7 38Q30 26 51 35Q64 41 54 43Q29 39 15 44Q6 43 7 38Z", red) +
      line("M24 28l4-9 4 9m-6-3h4", paper, 2.4),
    "rotate(-12 32 32)",
  ),
  top: place(
    path(
      "M23 10Q32 17 41 10L50 14L60 27L50 36L45 31L46 51Q32 54 16 51L18 31L12 36L3 28L14 14Z",
      paper,
    ) +
      line(
        "M6 24l9 8M11 18l9 7M46 24l7-7m-5 14 9-8M19 24q14 2 25 0M19 32q14 2 25 0M18 40q14 2 26 0M18 47q14 2 26 0",
        blue,
        3.8,
      ) +
      line("M22 11q9 15 20 0M18 31l1-6m26 6-1-6") +
      path("M35 26h8v8l-4 2-4-2Z", red, 'stroke-width="1.25"'),
    "rotate(8 32 32)",
  ),
  bottom: place(
    path("M16 9Q33 12 48 9L55 52L36 54L31 29L27 54L8 51Z", "#83a9d2") +
      line("M16 15q12 4 32 0m-24 2q-3 7-9 8m25-8q2 6 8 7M34 16l-1 9-2 2") +
      path("M9 45l19 3-1 7-20-3ZM35 48l19-3 2 7-20 3Z", "#bdd4e5") +
      wash("M16 18L11 44L17 45L21 23Z", "url(#tiny-hatch)") +
      dot(32, 13.3, 1.3),
    "rotate(-7 32 32)",
  ),
  extra: place(
    path("M8 40C1 0 64-5 56 41L51 39C57 4 7 5 13 40Z", "#807989") +
      path(
        "M16 31C-1 30 3 53 16 50L23 47L20 30ZM45 31Q59 28 59 42Q58 54 42 50Z",
        blue,
      ) +
      path(
        "M12 30q3-5 9-3l6 23q-4 5-10 3ZM44 28q4-3 9 2l-5 23q-4 2-10-2Z",
        hair,
      ) +
      line("M16 32l3 13m26-7-2 10", "#bab2b0", 1.8),
    "rotate(11 32 32)",
  ),
  shuffle: place(
    path(
      "M12 16Q12 11 19 11L46 10Q53 10 53 19L52 46Q51 53 44 53H18Q11 53 11 45Z",
      yellow,
    ) +
      wash(
        "M12 42Q19 50 51 45Q51 54 40 52L17 52Q11 51 12 42Z",
        "url(#tiny-hatch)",
      ) +
      dot(21, 21, 3.6) +
      dot(42, 21, 3.6) +
      dot(21, 42, 3.6) +
      dot(42, 42, 3.6) +
      dot(32, 32, 3.6),
    "rotate(-15 32 32)",
  ),
};
