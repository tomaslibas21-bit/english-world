// WORLD_TEST_URL=http://127.0.0.1:8096 WORLD_STORAGE=puerto-colibri WORLD_PLAYWRIGHT_MODULE=playwright node tests/browser/photowalk.mjs
import assert from "node:assert/strict";
import { answer, approachAndTalk, checkGlossStack, checkHud, closeChat, openPhone, openQuestTown, questBrowser, questSizes, talkTo } from "./quests-harness.mjs";
import { shot } from "./screen-harness.mjs";
import { assertSavedSentence, cardsFor, checkManualSave, fixtureSentence } from "./fixtures/phrase-saves.mjs";

const sound = !!process.env.B22_OUT || process.env.WORLD_PHOTO_SOUND === "1";
const browser = await questBrowser({ sound });
try {
  for (const [width, height] of questSizes) {
    for (const speech of [false, true]) {
      const { context, page, press, languages } = await openQuestTown(browser, width, height, speech, { sound });
      const label = `photowalk-${width}x${height}-${speech ? "speech" : "choices"}`;
      try {
        const { npc, situation, things, words, accept, later, spokenName, name } = await page.evaluate(async () =>
          (await import("/tests/browser/fixtures/quest-content.mjs")).photoWalkContent());
        const chip = page.locator(".photo-chip");
        const album = page.locator(".photo-album");
        const book = page.locator(".photo-book");
        assert.equal(await chip.count(), 0);
        await talkTo(page, npc, situation);
        await answer(page, "help", later);
        await closeChat(page);
        assert.equal(await chip.count(), 0);
        await talkTo(page, npc, situation);
        await answer(page, "help", accept);
        await closeChat(page);
        await chip.waitFor();

        await press(album);
        const mailboxPage = book.locator('[data-thing="mailbox"]');
        await press(mailboxPage.getByRole("button", { name: words.where }));
        await mailboxPage.locator(".photo-clue-phrase").waitFor();
        await press(mailboxPage.locator(".photo-replay"));
        await shot(page, `${label}-mailbox-clue`);
        await page.waitForFunction(() => !window.__ew.game.quests.clue.speaking);
        await press(book.getByRole("button", { name: words.close, exact: true }));

        const { z, turn } = await page.evaluate(() => {
          const { game, store } = window.__ew;
          game.setObjective("s65a-passport");
          const { x, z } = game.town.photoSpots.find(({ id }) => id === "mailbox");
          const door = game.doors.find(({ loc }) => loc === "post-office");
          game.enterZone("town", { x, z: z - 5.9, rot: 0 }, true);
          store.getState().setHud({ zoneBanner: null, coach: { step: "walk", ok: false } });
          store.getState().setSettings({ textSize: 1.35 });
          game.setJoystick(0, 0.65);
          return { z, turn: Math.sign(x - door.x) || 1 };
        });
        try {
          await page.waitForFunction((z) => window.__ew.game.player.root.position.z >= z - 4.6, z);
        } finally { await page.evaluate(() => window.__ew.game.setJoystick(0, 0)); }
        await page.locator('.photo-finder[data-pinned="true"]').waitFor();
        const coach = page.locator(".coach");
        await coach.waitFor();
        if (await coach.locator(".coach-toggle[aria-expanded=false]").count())
          await press(coach.locator(".coach-toggle"));
        assert.equal(await album.textContent(), `0/${things.length}`);
        await checkHud(page, ".photo-chip");
        await checkHud(page, ".photo-album");
        await shot(page, `${label}-mailbox-front`);
        // Use the real drag handler to move the composition toward the striped awning.
        const box = await page.locator(".photo-finder").boundingBox();
        assert(Math.abs(box.width / box.height - 4 / 3) < 0.001);
        const firstX = await page.evaluate(() => {
          const { game } = window.__ew;
          const { x, y, z } = game.town.photoSpots.find(({ id }) => id === "mailbox");
          return game.player.root.position.clone().set(x, y, z).project(game.rig.cam).x;
        });
        const origin = { x: box.x + box.width / 2, y: box.y + box.height * 0.42 };
        const drag = { x: 64 * turn, y: -22 };
        if (width < 500 || height < 500) {
          const cdp = await context.newCDPSession(page);
          try {
            await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [origin] });
            for (let i = 1; i <= 8; i++) {
              const point = { x: origin.x + drag.x * i / 8, y: origin.y + drag.y * i / 8 };
              await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [point] });
            }
            await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
          } finally { await cdp.detach(); }
        } else {
          await page.mouse.move(origin.x, origin.y);
          await page.mouse.down();
          await page.mouse.move(origin.x + drag.x, origin.y + drag.y, { steps: 8 });
          await page.mouse.up();
        }
        await page.waitForFunction((before) => {
          const { game } = window.__ew;
          const { x, y, z } = game.town.photoSpots.find(({ id }) => id === "mailbox");
          return Math.abs(game.player.root.position.clone().set(x, y, z).project(game.rig.cam).x - before) > 0.025;
        }, firstX);
        await page.locator('.photo-finder[data-pinned="true"]').waitFor();
        await page.waitForFunction(() => {
          const { game } = window.__ew;
          const door = game.doors.find(({ loc }) => loc === "post-office");
          const finder = document.querySelector(".photo-finder").getBoundingClientRect();
          const nx = Math.sin(door.rot), nz = Math.cos(door.rot);
          const point = game.player.root.position.clone();
          return [-4, -2, 0, 2, 4].some((offset) => {
            point.set(door.x + nx * 0.9 + nz * offset, 3.15, door.z + nz * 0.9 - nx * offset).project(game.rig.cam);
            return Math.abs(point.x) < finder.width / innerWidth && Math.abs(point.y) < finder.height / innerHeight
              && Math.abs(point.z) < 1;
          });
        });
        await shot(page, `${label}-mailbox-and-awning`);
        if (width >= 901) await page.keyboard.press("c");
        else await press(chip);
        const quiz = page.locator('.photo-quiz[data-thing="mailbox"]');
        await quiz.waitFor();
        assert.deepEqual(await page.evaluate(() => window.__ew.store.getState().progress.photoWalk.found), ["mailbox"]);
        await shot(page, `${label}-filing`);
        await quiz.getByText(`1/${things.length}`, { exact: true }).waitFor();
        const filed = await quiz.locator(".photo-preview").getAttribute("src");
        await press(quiz.getByRole("button", { name: words.open }));
        await press(mailboxPage.getByRole("button", { name: words.sayOrPick }));
        assert.equal(await quiz.locator(".photo-preview").getAttribute("src"), filed);
        assert.equal(await quiz.locator(".mic").count(), Number(speech));
        assert.equal(await quiz.locator("[data-choice]").count(), 3);
        if (process.env.WORLD_SHOTS) {
          await page.locator(".photo-flash").evaluate((flash) => Promise.allSettled(flash.getAnimations().map((animation) => animation.finished)));
          await shot(page, `${label}-sheet`);
        }
        const wrong = quiz.locator('[data-choice]:not([data-choice="mailbox"])').first();
        await press(wrong);
        assert.equal(await wrong.isDisabled(), true);
        await quiz.getByText(words.wrong, { exact: true }).waitFor();
        if (speech) {
          await press(quiz.locator(".mic"));
          await page.waitForFunction(() => !!window.__questReader?.onresult);
          assert.equal(await page.evaluate((text) => window.__questSpeak(text), spokenName), true);
        } else await press(quiz.locator('[data-choice="mailbox"]'));
        await quiz.getByText(words.got, { exact: true }).waitFor();
        await shot(page, `${label}-got`);
        await press(quiz.getByRole("button", { name: words.open }));

        await book.waitFor();
        assert.deepEqual(await book.locator(".photo-page").evaluateAll((pages) => pages.map((p) => p.dataset.thing)), things);
        assert.equal(await book.locator("header p").textContent(), words.found);
        const foundPage = book.locator('.photo-page[data-thing="mailbox"][data-found="true"]');
        await checkGlossStack(foundPage, name, languages);
        const photoState = () => page.evaluate(async () => {
          const { useTownQuests } = await import("/src/game/photowalk/store.ts");
          const { screen, quiz, mic, directions, pinned } = useTownQuests.getState();
          const { photoWalk } = window.__ew.store.getState().progress;
          return { screen, quiz, mic, directions, pinned, photoWalk };
        });
        await foundPage.locator("[data-phrase-save]").scrollIntoViewIfNeeded();
        const keptName = await checkManualSave(page, foundPage.locator("[data-phrase-save]"), Math.min(width, height) === 390,
          name.en, situation, photoState);
        assertSavedSentence(keptName, name, situation);
        const picture = foundPage.locator("img");
        assert.equal(await picture.getAttribute("src"), filed, "the album preserves the chosen composition");
        const photo = await picture.evaluate(async (img) => {
          await img.decode();
          const probe = document.createElement("canvas");
          probe.width = img.naturalWidth;
          probe.height = img.naturalHeight;
          const ctx = probe.getContext("2d");
          ctx.drawImage(img, 0, 0);
          const pixels = ctx.getImageData(0, 0, probe.width, probe.height).data;
          return { width: probe.width, height: probe.height, nonBlack: pixels.some((value, i) => i % 4 !== 3 && value > 20) };
        });
        assert.deepEqual(photo, { width: 160, height: 120, nonBlack: true });
        const pages = book.locator(".photo-pages");
        const layout = await pages.evaluate((el) => {
          const box = el.closest(".photo-book").getBoundingClientRect();
          return { fits: box.top >= 0 && box.bottom <= innerHeight, width: box.width,
            columns: getComputedStyle(el).gridTemplateColumns.split(" ").length, scrolls: el.scrollHeight > el.clientHeight };
        });
        assert(layout.fits);
        if (width >= 901) {
          assert.equal(layout.columns, 4);
          assert(layout.width >= 740 && layout.width <= 760);
        } else assert(layout.scrolls);
        await shot(page, `${label}-book`);
        const clue = book.locator('[data-thing="lighthouse"]');
        await press(clue.getByRole("button", { name: words.where }));
        await clue.locator(".il").waitFor();
        const note = await fixtureSentence(page, situation, "pw_w_lighthouse");
        const save = clue.locator("[data-phrase-save]");
        const hit = await save.evaluate((button) => {
          const box = button.getBoundingClientRect();
          const row = button.closest(".photo-clue-phrase").getBoundingClientRect();
          const pages = button.closest(".photo-pages").getBoundingClientRect();
          const footer = button.closest(".photo-book").querySelector("footer").getBoundingClientRect();
          const x = box.left + box.width / 2, y = box.top + box.height / 2;
          const stack = document.elementsFromPoint(x, y);
          return { x, y, width: box.width, height: box.height, reaches: button.contains(stack[0]),
            visible: row.top >= pages.top && row.bottom <= Math.min(pages.bottom, footer.top),
            stack: stack.slice(0, 7).map((el) => el.tagName + "." + el.getAttribute("class")) };
        });
        assert(hit.width >= 43.99 && hit.height >= 43.99 && hit.reaches && hit.visible, JSON.stringify(hit));
        const keptNote = await checkManualSave(page, save, Math.min(width, height) === 390, note.en, situation, photoState, "Space");
        if (width >= 901) {
          const before = await photoState();
          await save.evaluate((button) => button.addEventListener("click", () => { button.dataset.testPointer = "hit"; }, { once: true }));
          await page.mouse.click(hit.x, hit.y);
          assert.equal(await save.getAttribute("data-test-pointer"), "hit");
          assert.deepEqual(await photoState(), before);
        }
        assertSavedSentence(keptNote, note, situation);
        assert.equal(await clue.getByRole("button", { name: words.where }).getAttribute("aria-expanded"), "true");
        await shot(page, `${label}-saved-photo-lines`);
        await press(book.getByRole("button", { name: words.close, exact: true }));
        await press(page.locator(".photo-finder-exit"));
        await chip.waitFor({ state: "detached" });
        await openPhone(page, press);
        const contact = page.locator(".photo-contact", { hasText: words.phone });
        assert.equal(await contact.locator(".txt span").textContent(), `1/${things.length}`);
        await press(contact);
        await press(book.getByRole("button", { name: words.resume }));
        await book.waitFor({ state: "detached" });
        await chip.waitFor();
        assert.deepEqual(await cardsFor(page, name.en), [keptName]);
        assert.deepEqual(await cardsFor(page, note.en), [keptNote]);
        await page.evaluate(() => {
          const { game } = window.__ew;
          game.enterZone("town", { x: 10, z: 80, rot: 0 }, true);
        });
        await page.locator(".photo-chip:not([data-near])").waitFor();
        await press(chip);
        assert.equal(await book.count(), 0);
        assert.equal(await page.locator(".photo-finder").count(), 1);
        await press(album);
        await press(book.getByRole("button", { name: words.quit, exact: true }));
        await book.getByText(words.quitAsk, { exact: true }).waitFor();
        await press(book.getByRole("button", { name: words.quitNo, exact: true }));
        await press(book.getByRole("button", { name: words.quit, exact: true }));
        await press(book.getByRole("button", { name: words.quit, exact: true }));
        await book.waitFor({ state: "detached" });
        assert.equal(await chip.count(), 0);
        assert.deepEqual(await page.evaluate(() => window.__ew.store.getState().progress.photoWalk), { status: "off", found: ["mailbox"] });
        await openPhone(page, press);
        assert.equal(await page.locator(".photo-contact").count(), 0);
        if (width >= 901) {
          // Seed the first eleven pages, then take the last photo and play the whole handoff.
          await page.evaluate((things) => {
            const { game, store } = window.__ew;
            store.getState().setHud({ panel: null });
            store.getState().updateProgress((p) => {
              p.photoWalk = { status: "on", found: things.filter((id) => id !== "mailbox") };
            });
            const { x, z } = game.town.photoSpots.find(({ id }) => id === "mailbox");
            game.enterZone("town", { x, z: z - 4, rot: 0 }, true);
          }, things);
          await page.locator('.photo-chip[data-near="mailbox"]').waitFor();
          await press(chip);
          await press(quiz.locator('[data-choice="mailbox"]'));
          await press(quiz.getByRole("button", { name: words.close, exact: true }));
          await approachAndTalk(page, npc, situation);
          const finale = page.locator(".photo-finale");
          for (const line of ["pw_a_here", "pw_a_welcome"]) await press(finale.locator(`button[data-line="${line}"]`));
          await book.getByRole("heading", { name: words.done, exact: true }).waitFor();
          assert.equal(await page.evaluate(() => window.__ew.store.getState().progress.photoWalk.status), "done");
        }
        console.log(`${label} passed`);
      } finally { await context.close(); }
    }
  }
} finally { await browser.close(); }
