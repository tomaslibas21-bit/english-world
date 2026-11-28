// WORLD_TEST_URL=http://127.0.0.1:8096 WORLD_STORAGE=puerto-colibri WORLD_PLAYWRIGHT_MODULE=playwright node tests/browser/photowalk.mjs
import assert from "node:assert/strict";
import { join } from "node:path";
import { answer, approachAndTalk, checkGlossStack, checkHud, closeChat, openPhone, openQuestTown, questBrowser, questSizes, talkTo } from "./quests-harness.mjs";
import { checkLandscapeFinder, checkStreetFiling, photoTakeTitle, shootAndStep, shootNextPhoto, startMailboxApproach, startPhotoTake, stopPhotoTake, walkToMailbox, watchPhotoStreet } from "./quests-harness.mjs";
import { shot } from "./screen-harness.mjs";
import { assertSavedSentence, cardsFor, checkManualSave, fixtureSentence } from "./fixtures/phrase-saves.mjs";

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
        assert.equal(await primary.textContent().then((text) => text.trim()), languages.HL === "lt" ? "Tęsti" : "Continue");
        const taking = !!takeDir && !speech && height !== 664 && await startPhotoTake(page);
        await press(primary);
        const corner = await startMailboxApproach(page);
        await chip.waitFor();
        await page.waitForFunction(() => window.__photoStreet.voices.some(({ voice }) => voice === "clue"));
        assert.deepEqual(await page.evaluate(() => window.__photoStreet.voices.map(({ voice, conversation, modal }) => ({ voice, conversation, modal }))),
          [{ voice: "clue", conversation: false, modal: false }]);
        const replay = page.locator(".hud .photo-replay");
        await replay.waitFor();
        if (speech) {
          await page.waitForFunction(() => !window.__ew.game.quests.clue.speaking);
          await press(replay);
          await page.waitForFunction(() => window.__photoStreet.voices.filter(({ voice }) => voice === "clue").length === 2);
        }
        await shot(page, `${label}-mailbox-clue`);
        if (width === 844) await press(page.locator('.coach-photo-dock .coach-toggle[aria-expanded="false"]'));
        if (width === 390) {
          const toggle = page.locator('.coach-photo-dock .coach-toggle[aria-expanded="false"]');
          const spacing = await toggle.evaluate((button) => {
            const map = document.querySelector(".minimap").getBoundingClientRect();
            return map.left - button.closest(".coach").getBoundingClientRect().right;
          });
          assert(spacing >= 7.99, `collapsed walking coach leaves ${spacing} px before the map at 135% text`);
          await press(toggle);
          await page.locator(".coach-photo-dock .coach-text").waitFor();
          await press(page.locator('.coach-photo-dock .coach-toggle[aria-expanded="true"]'));
          if (speech) {
            await page.keyboard.press("Shift");
            assert.equal(await page.evaluate(() => window.__ew.store.getState().hud.input), "keyboard");
            await page.locator(".hud .joy").waitFor();
          }
        }
        await walkToMailbox(page, corner);
        const mailboxPage = book.locator('[data-thing="mailbox"]');
        await page.locator('.photo-finder[data-pinned="true"]').waitFor();
        const coach = page.locator(".coach");
        await coach.waitFor();
        if (width === 844) {
          await page.locator(".coach-photo-dock .coach-text").waitFor();
          const toggle = page.locator('.photo-clue-toggle[aria-expanded="false"]');
          if (await toggle.count()) await press(toggle);
          await checkLandscapeFinder(page);
        }
        const task = page.locator(".objective-card.collapsed[data-photo-task] .objective-summary");
        assert.equal(await task.locator(".objective-title").count(), 0);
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
        const drag = { x: 64 * corner.turn, y: -22 };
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
        if (width === 844) await checkLandscapeFinder(page);
        const offset = await page.evaluate(() => {
          const { game } = window.__ew, { x, y, z } = game.town.photoSpots.find((spot) => spot.id === "mailbox");
          return game.player.root.position.clone().set(x, y, z).project(game.rig.cam).x;
        });
        assert(Math.abs(offset) > 0.05, "the shutter composition keeps the mailbox off center");
        await shot(page, `${label}-mailbox-and-awning`);
        const shutter = () => width >= 901 ? page.keyboard.press("c") : press(chip);
        await shootAndStep(page, shutter);
        const metrics = await checkStreetFiling(page);
        assert.equal(metrics.exposure.reduced, speech);
        assert.equal(await album.textContent(), `1/${things.length}`);
        const filed = await album.locator(".photo-album-print").getAttribute("src");
        assert(filed?.startsWith("data:image/jpeg;base64,"));
        assert.equal(await page.locator(".photo-backdrop").count(), 0);
        if (taking) await stopPhotoTake(page, join(takeDir, `${label}-street`), metrics);
        await shot(page, `${label}-filed-on-street`);
        const found = ["mailbox"];
        if (!speech) {
          found.push(await shootNextPhoto(page, press, shutter));
          assert.equal(await album.textContent(), `2/${things.length}`);
          await shot(page, `${label}-second-print`);
        }
        const quiz = page.locator('.photo-quiz[data-thing="mailbox"]');
        await press(album);
        await press(mailboxPage.getByRole("button", { name: words.sayOrPick }));
        assert.equal(await quiz.locator(".photo-preview").getAttribute("src"), filed);
        assert.equal(await quiz.locator(".mic").count(), Number(speech));
        assert.equal(await quiz.locator("[data-choice]").count(), 3);
        assert.equal(await page.locator(".photo-flash").count(), 0, "opening a print for practice never flashes");
        await shot(page, `${label}-sheet`);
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
        assert.match(await book.locator("header p").textContent(), new RegExp(`${found.length}.*${things.length}`));
        const foundPage = book.locator('.photo-page[data-thing="mailbox"][data-found="true"]');
        await checkGlossStack(foundPage, name, languages);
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
        assert.equal(await clue.getByRole("button", { name: words.where }).getAttribute("aria-expanded"), "true");
        await shot(page, `${label}-saved-photo-lines`);
        await press(book.getByRole("button", { name: words.close, exact: true }));
        await press(page.locator(".photo-finder-exit"));
        await chip.waitFor({ state: "detached" });
        await openPhone(page, press);
        const contact = page.locator(".photo-contact", { hasText: words.phone });
        assert.equal(await contact.locator(".txt span").textContent(), `${found.length}/${things.length}`);
        await press(contact);
        assert.equal(await book.locator('[data-thing="mailbox"] img').getAttribute("src"), filed);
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
        await page.waitForFunction(() => window.__photoStreet.empty === 1);
        assert.equal(await page.locator(".photo-quiz").count(), 0);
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
