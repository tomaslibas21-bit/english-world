// WORLD_TEST_URL=http://127.0.0.1:8096 WORLD_STORAGE=puerto-colibri WORLD_PLAYWRIGHT_MODULE=playwright node tests/browser/photowalk.mjs
import assert from "node:assert/strict";
import { join } from "node:path";
import { answer, approachAndTalk, checkHud, closeChat, openPhone, openQuestTown, questBrowser, questSizes, talkTo } from "./quests-harness.mjs";
import { photoTakeTitle, startMailboxApproach, startPhotoTake, stopPhotoTake, walkToMailbox, watchPhotoStreet } from "./quests-harness.mjs";
import { shot } from "./screen-harness.mjs";
import { assertSavedSentence, cardsFor, checkManualSave } from "./fixtures/phrase-saves.mjs";

const takeDir = process.env.WORLD_PHOTO_TAKE_DIR || process.env.B22_OUT;
const sound = !!takeDir || process.env.WORLD_PHOTO_SOUND === "1";
const browser = await questBrowser({ sound, tabTitle: takeDir && photoTakeTitle });
try {
  for (const [width, height] of questSizes) {
    for (const speech of [false, true]) {
      const { context, page, press, languages } = await openQuestTown(browser, width, height, speech, {
        sound, reducedMotion: speech ? "reduce" : "no-preference",
      });
      const label = `photowalk-${width}x${height}-${speech ? "speech" : "choices"}`;
      try {
        const { npc, situation, things, words, accept, later, spokenName, name } = await page.evaluate(async () =>
          (await import("/tests/browser/fixtures/quest-content.mjs")).photoWalkContent());
        const first = languages.TL === "es" ? things[0] : "mailbox";
        const chip = page.locator(".photo-chip");
        const album = page.locator(".photo-album");
        const book = page.locator(".photo-book");
        assert.equal(await chip.count(), 0);
        await talkTo(page, npc, situation);
        await answer(page, "help", later);
        await closeChat(page);
        assert.equal(await chip.count(), 0);
        await talkTo(page, npc, situation);
        await watchPhotoStreet(page, sound);
        await answer(page, "help", accept);
        await page.waitForFunction(() => window.__ew.store.getState().conv.phase === "ended");
        assert.equal(await page.evaluate(() => window.__photoStreet.voices.length), 0);
        const result = page.locator(".ended-box");
        assert.equal(await result.locator(".ended-destination").count(), 0);
        const primary = result.locator(".ended-main > .btn:not(.soft):not(.ghost)");
        assert.equal(await primary.textContent().then((text) => text.trim()), "Tęsti");
        const taking = !!takeDir && !speech && height !== 664 && await startPhotoTake(page);
        await press(primary);
        await chip.waitFor();
        await page.waitForFunction(() => window.__photoStreet.voices.some(({ voice }) => voice === "clue"));
        assert.deepEqual(await page.evaluate(() => window.__photoStreet.voices.map(({ voice, conversation, modal }) => ({ voice, conversation, modal }))),
          [{ voice: "clue", conversation: false, modal: false }]);
        const replay = page.locator(".hud .photo-replay");
        const firstHint = page.locator(".photo-intro > button");
        if (await firstHint.isVisible()) await press(firstHint);
        await replay.waitFor();
        if (speech) {
          await page.waitForFunction(() => !window.__ew.game.quests.clue.speaking);
          await press(replay);
          await page.waitForFunction(() => window.__photoStreet.voices.filter(({ voice }) => voice === "clue").length === 2);
        }
        const target = page.locator(`.objective-card.photo-target-card[data-thing="${first}"]`);
        await target.locator(".dist .arrow").waitFor();
        assert.equal(await page.locator(".objective-card").count(), 1);
        assert.equal(await target.locator(".photo-progress").textContent(), "0 / 12");
        await shot(page, `${label}-${first}-clue`);
        const dismiss = target.locator(".photo-intro > button");
        await target.locator('button[title="G"]').waitFor();
        await target.locator(".photo-help").waitFor();
        await press(target.locator(".photo-help"));
        await press(dismiss);
        if (first !== "mailbox") {
          await press(album);
          await press(book.locator('[data-thing="mailbox"]').locator(".photo-page-actions button[aria-expanded]"));
          await press(book.locator("header .game-exit"));
        }
        const corner = await startMailboxApproach(page);
        await Promise.all([
          walkToMailbox(page, corner),
          page.waitForFunction(() => {
            const clue = document.querySelector('[data-photo-clue="mailbox"]');
            if (!window.__ew.store.getState().hud.walking || !clue?.querySelector(".npc-caption-unit .lt")) return false;
            const bounds = clue.getBoundingClientRect();
            const holder = clue.closest(".photo-target-card").getBoundingClientRect();
            return bounds.top >= holder.top && bounds.bottom <= holder.bottom && bounds.bottom < innerHeight;
          }),
        ]);
        await page.locator('.photo-chip[data-near="mailbox"]').waitFor();
        await checkHud(page, ".photo-chip");
        await checkHud(page, ".photo-album");
        await shot(page, `${label}-chip`);
        // Stay in the same finder and choose a composition with the mailbox off center.
        const finder = page.locator(".photo-finder");
        const box = await finder.boundingBox();
        assert(Math.abs(box.width / box.height - 4 / 3) < 0.001);
        const firstX = await page.evaluate(() => {
          const { game } = window.__ew;
          const { x, y, z } = game.town.photoSpots.find(({ id }) => id === "mailbox");
          return game.player.root.position.clone().set(x, y, z).project(game.rig.cam).x;
        });
        const origin = { x: box.x + box.width / 2, y: box.y + box.height * 0.40 };
        const drag = languages.TL === "es" ? { x: 64 * corner.turn, y: -22 } : { x: 48, y: 0 };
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
        const offset = await page.evaluate(() => {
          const { game } = window.__ew, { x, y, z } = game.town.photoSpots.find((spot) => spot.id === "mailbox");
          return game.player.root.position.clone().set(x, y, z).project(game.rig.cam).x;
        });
        assert(Math.abs(offset) > 0.05, "the shutter composition keeps the mailbox off center");
        await shot(page, `${label}-composition`);
        const shutter = () => width >= 901 ? page.keyboard.press("c") : press(chip);
        await shutter();
        const quiz = page.locator('.photo-quiz[data-thing="mailbox"]');
        await quiz.waitFor();
        assert.deepEqual(await page.evaluate(() => window.__ew.store.getState().progress.photoWalk.found), []);
        assert.equal(await quiz.locator(".mic").count(), Number(speech));
        assert.equal(await quiz.locator("[data-choice]").count(), 3);
        const preview = await quiz.locator(".photo-quiz-preview").evaluate(async (img) => {
          await img.decode();
          const sheet = img.closest(".photo-quiz");
          const sheetBounds = sheet.getBoundingClientRect();
          const controls = [img, ...sheet.querySelectorAll("[data-choice]")];
          const fits = controls.every((el) => {
            const { left, top, right, bottom, width, height } = el.getBoundingClientRect();
            return width > 0 && height > 0
              && left >= Math.max(0, sheetBounds.left) && top >= Math.max(0, sheetBounds.top)
              && right <= Math.min(innerWidth, sheetBounds.right) && bottom <= Math.min(innerHeight, sheetBounds.bottom);
          });
          return { src: img.src, fits };
        });
        assert(preview.fits, "the photo and all three answers are visible together");
        await shot(page, `${label}-sheet`);
        const wrong = quiz.locator('[data-choice]:not([data-choice="mailbox"])').first();
        await press(wrong);
        assert.equal(await wrong.isDisabled(), true);
        await quiz.locator('p[role="status"]').waitFor();
        if (speech) {
          await press(quiz.locator(".mic"));
          await page.waitForFunction(() => !!window.__questReader?.onresult);
          assert.equal(await page.evaluate((text) => window.__questSpeak(text), spokenName), true);
        } else await press(quiz.locator('[data-choice="mailbox"]'));
        await quiz.locator(".photo-result h2").waitFor();
        await shot(page, `${label}-got`);
        await press(quiz.locator("footer [data-pad-default]"));
        await album.waitFor();
        const found = ["mailbox"];
        const filed = await album.locator(".photo-album-print").getAttribute("src");
        assert.equal(filed, preview.src);
        assert(filed?.startsWith("data:image/jpeg;base64,"));
        assert.equal(await album.textContent(), "1/12");
        assert.equal(await page.locator(".photo-backdrop").count(), 0);
        if (taking) {
          const metrics = await page.evaluate(() => {
            const { voices, flashes, filings } = window.__photoStreet;
            return { voices, flashes, filings };
          });
          await stopPhotoTake(page, join(takeDir, `${label}-street`), metrics);
        }
        await shot(page, `${label}-filed-on-street`);
        await press(album);
        await press(book.locator('[data-thing="mailbox"] .photo-practice'));
        await quiz.waitFor();
        assert.equal(await quiz.locator(".photo-quiz-preview").getAttribute("src"), filed);
        assert.equal(await page.locator(".photo-flash").count(), 0, "opening a print for practice never flashes");
        await press(quiz.locator(".game-exit"));

        await book.waitFor();
        assert.equal(await book.locator(".photo-page").count(), 12);
        assert.match(await book.locator("header p").textContent(), new RegExp(`${found.length}.*12`));
        const foundPage = book.locator('.photo-page[data-thing="mailbox"][data-found="true"]');
        assert.deepEqual(await foundPage.locator(".npc-caption-unit > span:first-child").evaluateAll((units) =>
          units.map((unit) => unit.firstChild.textContent)), name.units.map(({ en }) => en));
        assert.deepEqual(await foundPage.locator(".npc-caption-unit .lt").allTextContents(), name.units.map(({ lt }) => lt));
        const photoState = () => page.evaluate(() => {
          const { screen, quiz, mic, directions, pinned } = window.__ew.townQuests.getState();
          const { photoWalk } = window.__ew.store.getState().progress;
          return { screen, quiz, mic, directions, pinned, photoWalk };
        });
        await foundPage.locator("[data-phrase-save]").scrollIntoViewIfNeeded();
        const keptName = await checkManualSave(page, foundPage.locator("[data-phrase-save]"), Math.min(width, height) === 390,
          name.en, situation, photoState);
        assertSavedSentence(keptName, name, situation);
        const picture = foundPage.locator("img");
        assert.equal(await picture.getAttribute("src"), preview.src, "the book saves the photo shown in the quiz");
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
        await press(clue.locator(".photo-page-actions button[aria-expanded]"));
        await book.locator(".photo-clue-phrase .npc-caption-unit .lt").first().waitFor();
        const note = await page.evaluate(async () => (await import("/src/content/photo-reading.ts")).PHOTO_CLUES.lighthouse);
        const save = book.locator(".photo-clue-phrase [data-phrase-save]");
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
        let keptNote;
        if (width >= 901 && !speech) {
          const before = await photoState();
          assert.deepEqual(await cardsFor(page, note.en), []);
          await page.mouse.click(hit.x, hit.y);
          assert.equal(await save.getAttribute("aria-pressed"), "true");
          const saved = await cardsFor(page, note.en);
          assert.equal(saved.length, 1);
          [keptNote] = saved;
          assert.deepEqual(await photoState(), before);
          await save.press("Space");
          assert.deepEqual(await cardsFor(page, note.en), saved);
          assert.deepEqual(await photoState(), before);
        } else {
          keptNote = await checkManualSave(page, save, Math.min(width, height) === 390, note.en, situation, photoState, "Space");
        }
        assertSavedSentence(keptNote, note, situation);
        assert.equal(await clue.locator(".photo-page-actions button[aria-expanded]").getAttribute("aria-expanded"), "true");
        await shot(page, `${label}-saved-photo-lines`);
        await press(book.locator("header .game-exit"));
        await press(page.locator(".photo-finder-exit"));
        await chip.waitFor({ state: "detached" });
        await openPhone(page, press);
        const contact = page.locator(".photo-contact", { hasText: words.phone });
        assert.match(await contact.textContent(), new RegExp(`${found.length}/12`));
        await press(contact);
        assert.equal(await book.locator('[data-thing="mailbox"] img').getAttribute("src"), filed);
        await press(book.locator("footer .btn:not(.ghost)"));
        await book.waitFor({ state: "detached" });
        await chip.waitFor();
        if (width >= 901) {
          const language = page.locator(".photo-reading-tools select");
          await language.selectOption("target");
          await language.focus();
          await language.press("Escape");
          await page.locator(".photo-target-card").waitFor({ state: "detached" });
          assert.equal(await page.evaluate(() => window.__ew.store.getState().progress.photoWalk.status), "paused");
          await page.evaluate(() => window.__ew.game.modeStart("photowalk", "book"));
          await press(book.locator("footer .btn:not(.ghost)"));
          await chip.waitFor();
        }
        await page.evaluate(() => {
          const { game } = window.__ew;
          game.enterZone("town", { x: 10, z: 80, rot: 0 }, true);
        });
        await page.locator(".photo-chip:not([data-near])").waitFor();
        await press(chip);
        await page.waitForFunction(() => window.__photoStreet.empty === 1);
        assert.equal(await page.locator(".photo-quiz").count(), 0);
        assert.equal(await book.count(), 0);
        assert.equal(await page.locator(".photo-finder").count(), 1);
        await press(album);
        await press(book.locator("footer .btn.ghost, footer .photo-confirm + .btn"));
        await book.locator(".photo-confirm").waitFor();
        await press(book.locator("footer .btn.soft"));
        await press(book.locator("footer .btn.ghost, footer .photo-confirm + .btn"));
        await press(book.locator(".photo-confirm + button"));
        await book.waitFor({ state: "detached" });
        assert.equal(await chip.count(), 0);
        assert.deepEqual(await page.evaluate(() => window.__ew.store.getState().progress.photoWalk), { status: "off", found });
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
          await press(quiz.locator("header .game-exit"));
          await approachAndTalk(page, npc, situation);
          const finale = page.locator(".photo-finale");
          for (const line of ["pw_a_here", "pw_a_welcome"]) await press(finale.locator(`button[data-line="${line}"]`));
          await book.locator("h2").waitFor();
          assert.equal(await page.evaluate(() => window.__ew.store.getState().progress.photoWalk.status), "done");
        }
        console.log(`${label} passed`);
      } finally { await context.close(); }
    }
  }
} finally { await browser.close(); }
