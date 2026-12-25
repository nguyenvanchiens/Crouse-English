/** The pages around the lessons, each as a learner who has a reason to be there: something on them, and all of it fits. */
export default async function pages({ page, as, screen, expect, words, misfits, facts }) {
  const LIST = [
    ["newcomer", "/bat-dau"], ["newcomer", "/luyen/on-tap"], ["newcomer", "/on-tap-tu-vung"], ["newcomer", "/kiem-tra-trinh-do"], ["a word of their own", "/on-tap-tu-vung"],
    ["words due", "/on-tap-tu-vung"], ["words due", "/tu-vung"], ["words due", "/khoa-hoc"], ["words due", "/khoa-hoc/tieng-anh-a1"], ["words due", "/hoc/tieng-anh-a1/gia-dinh-cua-toi"],
    ["test failed", "/khoa-hoc/tieng-anh-a1"], ["test failed", "/cua-toi"], ["full lessons only", "/cua-toi"], ["test passed", "/khoa-hoc"], ["test passed", "/cua-toi"],
    ["certificate, test passed", "/hoc/tieng-anh-a1/hoan-thanh"], ["an old heap", "/doi-qua"], ["test passed", "/thi-thu-a1"],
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
}
