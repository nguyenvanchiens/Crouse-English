/** The pages around the lessons, each as a learner who has a reason to be there: something on them, and all of it fits. */
export default async function pages({ page, as, screen, expect, words, misfits, facts }) {
  const LIST = [
    ["newcomer", "/bat-dau"], ["newcomer", "/luyen/on-tap"], ["newcomer", "/on-tap-tu-vung"], ["newcomer", "/kiem-tra-trinh-do"], ["a word of their own", "/on-tap-tu-vung"],
    ["words due", "/on-tap-tu-vung"], ["words due", "/tu-vung"], ["words due", "/tu-vung/tieng-anh-a1"], ["newcomer", "/tu-vung/tieng-anh-c1"], ["words due", "/tu-vung/tieng-anh-b1/dat-troi-song-bien"], ["newcomer", "/luyen/tu-moi"], ["words due", "/khoa-hoc"], ["newcomer", "/khoa-hoc/toeic"], ["words due", "/khoa-hoc/ielts"], ["newcomer", "/khoa-hoc/tre-em"], ["words due", "/khoa-hoc/tieng-anh-a1"], ["words due", "/hoc/tieng-anh-a1/gia-dinh-cua-toi"],
    ["test failed", "/khoa-hoc/tieng-anh-a1"], ["test failed", "/cua-toi"], ["full lessons only", "/cua-toi"], ["test passed", "/khoa-hoc"], ["test passed", "/cua-toi"],
    ["certificate, test passed", "/hoc/tieng-anh-a1/hoan-thanh"], ["an old heap", "/doi-qua"], ["test passed", "/thi-thu-a1"],
    ["newcomer", "/thi-thu-a2"], ["newcomer", "/thi-thu-b1"], ["newcomer", "/thi-thu-b2"], ["newcomer", "/thi-thu-c1"],
    ["newcomer", "/nghe"], ["test passed", "/nghe"], ["newcomer", "/truyen"], ["a story read", "/truyen"], ["newcomer", "/truyen/the-story-of-an-eyewitness"], ["measured twice", "/cua-toi"], ["newcomer", "/luyen-thi"], ["a set next", "/luyen-thi"], ["newcomer", "/luyen-thi/thi-c1-dung-sai-khong-co"], ["newcomer", "/thi"], ["test failed", "/thi"], ["test passed", "/thi"],
  ];
  for (const [name, path] of LIST) {
    await screen(360);
    await as(name, path);
    await page.waitForTimeout(500);
    const text = await words();
    expect(text.length > 80, `${path}: almost nothing on it: ${text}`);
    facts[`${path} · ${name}`] = text.slice(0, 160);
    for (const [w, h] of [[360, 740], [320, 640], [1280, 800]]) {
      await screen(w, h);
      await page.waitForTimeout(120);
      for (const m of await misfits()) expect(false, `${path} for ${name}, ${w}px: ${m}`);
    }
  }

  // the one line of a wide screen: the name, the menu and the buttons, none pressed together or on another, with many points as well
  await screen(1280, 800);
  for (const name of ["newcomer", "test passed"]) {
    await as(name, "/nghe");
    if (name !== "newcomer") {
      await page.evaluate(() => {
        const s = JSON.parse(localStorage.getItem("ce:progress:v1"));
        localStorage.setItem("ce:progress:v1", JSON.stringify({ ...s, points: { ...s.points, earned: 23450 }, streak: { ...s.streak, current: 128 } }));
      });
      await page.reload();
    }
    await page.waitForTimeout(600);
    const head = await page.evaluate(() => {
      const [logo, menu, buttons] = document.querySelector("header nav").children;
      const box = (el) => el.getBoundingClientRect();
      const badge = box(logo.firstElementChild);
      return { menu: [...menu.querySelectorAll("a")].length, badge: badge.width / badge.height, left: box(menu).left - box(logo.lastElementChild).right, right: box(buttons).left - box(menu).right, text: buttons.innerText };
    });
    facts[`the head at 1280 · ${name}`] = head;
    expect(head.menu > 5 && head.badge > 0.95 && head.left >= 16 && head.right >= 16, `the head at 1280px for ${name}: ${JSON.stringify(head)}`);
  }

  // the menu leads to the tests, whole above the bar at the bottom; a level's test is open to who has studied nothing
  await screen(320, 568);
  await as("newcomer", "/bang-ipa");
  await page.getByRole("button", { name: "Mở menu" }).click();
  const covered = await page.evaluate(async () => {
    const out = [];
    for (const a of document.querySelectorAll("#site-menu a")) {
      a.scrollIntoView({ block: "nearest", behavior: "instant" });
      await new Promise((r) => setTimeout(r, 60));
      const r = a.getBoundingClientRect();
      for (const y of [r.top + 4, r.bottom - 4]) if (!a.contains(document.elementFromPoint(r.left + 40, y))) out.push(a.textContent);
    }
    return { links: document.querySelectorAll("#site-menu a").length, out };
  });
  expect(covered.links > 10, `the menu has only ${covered.links} links`);
  expect(covered.out.length === 0, `under something else in the menu: ${covered.out.join(", ")}`);
  await page.locator("#site-menu").getByRole("link", { name: "Thi và kiểm tra" }).click();
  await page.waitForURL(/\/thi$/);
  await page.getByRole("link", { name: /^Kiểm tra cuối khóa A1/ }).click();
  await page.waitForURL(/kiem-tra-cuoi-khoa$/);
  await page.waitForTimeout(500);
  const test = await words();
  facts["a newcomer in the test of A1"] = test.slice(0, 200);
  expect(/20 câu, khoảng 25 phút/.test(test), `the test of A1 for a newcomer: ${test.slice(0, 200)}`);
}
