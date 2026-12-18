// Cut-paper mountain ridges for the bottom of a hero (theme.style "paper"). Three torn layers in the site palette.
export default function PaperRidges() {
  return (
    <svg className="paper-ridges" viewBox="0 0 1440 160" preserveAspectRatio="none" aria-hidden="true">
      <path fill="var(--c-copper)" d="M0 90 L70 70 L130 84 L210 52 L280 74 L360 40 L430 66 L520 46 L600 78 L690 56 L760 82 L850 50 L930 76 L1010 44 L1100 72 L1170 54 L1260 82 L1350 60 L1440 78 V160 H0Z" />
      <path fill="var(--c-accent)" d="M0 118 L90 96 L160 112 L250 86 L330 108 L410 82 L500 106 L590 90 L670 112 L770 88 L860 108 L950 84 L1040 106 L1130 92 L1220 112 L1310 94 L1440 108 V160 H0Z" />
      <path fill="var(--c-paper)" d="M0 140 L80 128 L170 138 L260 124 L350 136 L450 126 L540 138 L640 127 L730 137 L830 126 L920 138 L1010 127 L1110 137 L1200 125 L1290 136 L1380 127 L1440 134 V160 H0Z" />
    </svg>
  );
}
