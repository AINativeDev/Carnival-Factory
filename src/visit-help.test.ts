// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import {
  BOOTH_REQUEST_URL,
  CHANGE_URL,
  CLAIM_URL,
  LEVEL_REQUEST_URL,
  reportBoothUrl,
} from './northpole/links';
import { fillVisitHelp } from './visit-help';
import { switchFlags } from './test-support/feature-flags';

/** A panel's help box, and the season link it holds once it's filled. */
function helpBox() {
  const box = document.createElement('div');
  const season = {
    get href() {
      return box.querySelector('.visit-season')?.getAttribute('href');
    },
  };
  return { box, season, element: box };
}

describe('fillVisitHelp', () => {
  it("offers a booth's owner a change, sharing it as theirs, and their season", () => {
    const { box, season, element } = helpBox();
    fillVisitHelp(element, 'booth', 'ana');
    expect(box.innerHTML).toContain(CHANGE_URL);
    expect(box.innerHTML).toContain('Share it as yours');
    expect(season.href).toBe('#/season/ana');
    const report = box.querySelector<HTMLAnchorElement>('.visit-report');
    expect([
      report?.textContent,
      report?.getAttribute('href'),
      report?.target,
      report?.rel,
    ]).toEqual(['Report this booth', reportBoothUrl('ana'), '_blank', 'noopener']);
  });

  it('offers a booth of your own beside an attraction, and from a level', () => {
    const attraction = helpBox();
    fillVisitHelp(attraction.element, 'attraction', 'big-top');
    expect(attraction.box.innerHTML).toContain('only its maintainers change them');
    expect(attraction.box.innerHTML).toContain(CLAIM_URL);
    const level = helpBox();
    fillVisitHelp(level.element, 'attraction', 'hut', 'bo');
    expect(level.box.innerHTML).toContain("participant's own level");
  });

  it("offers a level's owner a change, and says the North Pole's own levels are its maintainers'", () => {
    const mine = helpBox();
    fillVisitHelp(mine.element, 'level', 'bo');
    expect(mine.box.innerHTML).toContain(LEVEL_REQUEST_URL);
    expect(mine.box.innerHTML).toContain('Ask for a change');
    const northPole = helpBox();
    fillVisitHelp(northPole.element, 'level', 'the-factory');
    expect(northPole.box.innerHTML).toContain('only its maintainers change it');
    expect(northPole.box.innerHTML).toContain(CLAIM_URL);
  });

  it("offers no sleigh from a landmark's room while levels are off, as for any attraction", () => {
    const landmark = helpBox();
    fillVisitHelp(landmark.element, 'attraction', 'the-factory');
    expect(landmark.box.innerHTML).not.toContain('#/level/');
    expect(landmark.box.innerHTML).toContain('only its maintainers change them');
  });

  describe('with levels switched on', () => {
    switchFlags({ levels: true });
    it("takes the sleigh in from a landmark's room", () => {
      const landmark = helpBox();
      fillVisitHelp(landmark.element, 'attraction', 'the-factory');
      expect(landmark.box.innerHTML).toContain('href="#/level/the-factory"');
    });
  });

  it("tells a Factory stall's step of the tour, with its link", () => {
    const stall = helpBox();
    fillVisitHelp(stall.element, 'attraction', 'letter-box', 'the-factory');
    expect(stall.box.innerHTML).toContain('booth form');
    expect(stall.box.innerHTML).toContain(BOOTH_REQUEST_URL);
    expect(stall.box.innerHTML).toContain('#/factory');
    const workshop = helpBox();
    fillVisitHelp(workshop.element, 'attraction', 'workshop', 'the-factory');
    expect(workshop.box.innerHTML).toContain('carnival/booths/&lt;login&gt;/');
    const unknown = helpBox();
    fillVisitHelp(unknown.element, 'attraction', 'storeroom', 'the-factory');
    expect(unknown.box.innerHTML).toContain('North Pole’s own level');
  });
});
