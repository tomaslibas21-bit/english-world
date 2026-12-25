no new light

# Puerto Colibrí lettering · signs-es

Base `b36f432e5`. I followed the hunt's branch and push rules over the older shared working notes. I take a quoted amount as the normal price before bargaining, discounts or a story twist. Where the speaker says “unos”, I use the posted amount that rounds to it. Paths below are relative to `src/game/real/` and situation IDs refer to `src/editions/es/content/situations/`.

## Repairs and evidence

- **Gasolinera El Faro.** Anyone asking Doña Chela in s71b (lines 485–492) hears about 24, 26 and 27 pesos per litre. The roadside mast said 23.90, 25.80 and 25.20. Even the order of premium and diesel was wrong. Both faces in `town/east.ts` and the board in `rooms/tienda.ts` now read the shop's 23.89, 25.99 and 26.79 from `town/plan.ts`, with the unit explicit. Checked the phone view from (109, 1.8, 1.6) and (100.8, 1.7, 1.1) and the desktop till view from (−0.8, 1.7, −2.1). All three read correctly, with the green and red of grade.webp. From farther west a canopy can block the mast. Type check clean.
- **Pump numbers.** The actual `town/east.ts` sign list contained six fractions (0.3999999999999986 through 6.299999999999997). The islands aren't evenly spaced. Now both sides show the island number, 1, 2, 3 at x = 106.2, 110, 116. Checked the rebuilt list against `theme.ts:141` (Chela at pump 2).
- **Renta de Autos Colibrí.** s71a rates start at $650 and the hours answer is 07:00–21:00 every day. Outside said $590 and 8–20. Inside a $120/day child seat was free. `town/east.ts` now agrees with the five rates in `rooms/rental.ts`. The till instead lists the free extra driver (s71a:842). Rebuilt both boards and checked 3 × $750 + $0 = $2,250 on register and reader. Used 24-hour times for afternoon returns and pickups.
- **Taxi stand.** A learner following the board would underpay for Centro ($90), Playa ($110) and Terminal ($80). Checked the rebuilt `town/east.ts` board against s66’s destination fares in centavos. Those are now $100, $120 and $100, Las Palmas still $120, and Hotel $120 in place of a made-up night surcharge. These are starting quotes, before any negotiation.
