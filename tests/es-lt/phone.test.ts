import { checkPhoneBooth } from "../phone-booth-checks";
import { expect, it } from "vitest";
import { PHONE_CALLS, FLOOD_INCOMING_INTRO, MEETING_DONE, OFFICE_TASK, concertInvitation, invitationTitle } from "@/content/phoneCalls";
import { loadSituation } from "@/content/situations/catalog";
import { L } from "@/ui/i18n";

it("uses the Lithuanian learner's phone copy", () => {
  expect(PHONE_CALLS["s80-support-call"]).toMatchObject({ name: "NetWave", reason: "Neveikia internetas. Modemo lemputė mirksi raudonai. Paskambinkite tiekėjui." });
  expect(PHONE_CALLS["p26-complaint"]).toMatchObject({ name: "Hogar Puerto", reason: "Naują sofą atvežė pavėluotai. Ji sulūžusi. Paskambinkite į parduotuvę. Kalbėkite mandagiai, bet tvirtai." });
  expect(FLOOD_INCOMING_INTRO).toBe("Šeštadienis, 8:30. Naktį viršuje trūko vamzdis. Jūsų virtuvėje pilna vandens. Skambina Andrea. Su ja 9:00 turėjote susitikti pusryčių. Papasakokite jai, kas nutiko (tú). Tada paskambinkite namo administratoriui Don Gilbertui (usted).");
  expect(MEETING_DONE).toBe("Susitikote su Andrea. Gero koncerto!");
  expect(OFFICE_TASK).toBe("Skubėkite į biurą – susirinkimas jau prasidėjo");
  expect(invitationTitle(concertInvitation({ place: "kiosco", day: "friday", meetTime: { h: 8, m: 0 } })!))
    .toBe("Susitikite su Andrea prie pavėsinės aikštėje · penktadienį 20:00");
  expect(L("Perskambinti")).toBe("Perskambinti");
});

it("loads all four Lithuanian glosses through the s83 catalog", async () => {
  const sit = await loadSituation("s83-invite-call");
  expect(sit?.lines.phone_meet_hello[0]).toMatchObject({ lt: "Labas! | Atėjai | pačiu | laiku!", nat: "Labas! Atėjai pačiu laiku!" });
  expect(sit?.lines.phone_meet_ready[0]).toMatchObject({ lt: "Labas, | Andrea! | Pasiruošusi | — | — | koncertui?", nat: "Labas, Andrea! Pasiruošusi koncertui?" });
  expect(sit?.lines.phone_meet_tickets[0]).toMatchObject({ lt: "Labas! | Čia | atsinešiau | — | bilietus.", nat: "Labas! Bilietai pas mane." });
  expect(sit?.lines.phone_meet_go[0]).toMatchObject({ lt: "Jau | noriu, | kad | prasidėtų! | Einam.", nat: "Nekantrauju sulaukti koncerto pradžios! Einam." });
});

checkPhoneBooth("lt");
