// After MZauron/playdate src/components/components.test.tsx @ eeb9dd8: components rendered to HTML, no browser needed.
import { renderToStaticMarkup as html } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

let pathname = "/today";
vi.mock("next/navigation", () => ({ usePathname: () => pathname }));

const { BottomBar, activeTab } = await import("./BottomBar");
const { Button, ButtonLink } = await import("./Button");
const { Card } = await import("./Card");
const { Chip } = await import("./Chip");
const { DarkScreen } = await import("./DarkScreen");
const { MacroBar } = await import("./MacroBar");
const { NumberedSection } = await import("./NumberedSection");
const { Ring } = await import("./Ring");
const { Row, tileColour } = await import("./Row");
const { Segmented } = await import("./Segmented");
const { Tile } = await import("./Tile");
const { Toast } = await import("./Toast");

/** The class list of the first element with this attribute (or the first element). */
const classes = (markup: string, attr?: string) => {
  const tag = attr ? markup.slice(markup.lastIndexOf("<", markup.indexOf(attr))) : markup;
  return /class="([^"]*)"/.exec(tag)?.[1]?.split(" ") ?? [];
};

describe("Card", () => {
  it("is a white surface with 20 px corners and no shadow; dark is night green", () => {
    const light = classes(html(<Card>Hi</Card>));
    expect(light).toEqual(expect.arrayContaining(["rounded-card", "bg-card"]));
    expect(light.some((c) => c.startsWith("shadow"))).toBe(false);
    expect(classes(html(<Card dark>Hi</Card>))).toEqual(expect.arrayContaining(["bg-night-card", "text-white"]));
  });
});

describe("Button", () => {
  it("is 52 px tall with 14 px corners in each variant, 44 px when compact", () => {
    for (const variant of ["main", "secondary", "dark"] as const) {
      expect(classes(html(<Button variant={variant}>Go</Button>))).toEqual(expect.arrayContaining(["h-button", "rounded-button"]));
    }
    expect(classes(html(<Button compact>Go</Button>))).toContain("h-touch");
  });
  it("is green for main, white with a hairline for secondary, night green for dark", () => {
    expect(classes(html(<Button variant="main">Go</Button>))).toContain("bg-primary");
    expect(classes(html(<Button variant="secondary">Go</Button>))).toEqual(expect.arrayContaining(["bg-card", "border-line"]));
    expect(classes(html(<Button variant="dark">Go</Button>))).toContain("bg-night");
  });
  it("does not submit a form unless told to, and can be disabled", () => {
    expect(html(<Button>Go</Button>)).toContain('type="button"');
    expect(html(<Button type="submit" disabled>Go</Button>)).toMatch(/type="submit"[^>]*disabled=""/);
  });
  it("ButtonLink is a link that looks the same", () => {
    const markup = html(<ButtonLink href="/scan" variant="main">Snap</ButtonLink>);
    expect(markup).toContain('href="/scan"');
    expect(classes(markup)).toEqual(expect.arrayContaining(["h-button", "bg-primary"]));
  });
});

describe("Chip", () => {
  it("is a 44 px pill that says what tapping does", () => {
    const add = html(<Chip variant="add" label="Chicken" />);
    expect(classes(add)).toEqual(expect.arrayContaining(["min-h-touch", "rounded-chip", "border-line"]));
    expect(add).toContain('aria-label="Add Chicken"');
    expect(add).toMatch(/aria-hidden="true">\+<\/span><span>Chicken<\/span>/);
  });
  it("selected is filled green with ×, and removes", () => {
    const selected = html(<Chip variant="selected" label="Chicken" />);
    expect(classes(selected)).toContain("bg-primary");
    expect(selected).toContain('aria-label="Remove Chicken"');
    expect(selected).toMatch(/<span>Chicken<\/span><span aria-hidden="true">×<\/span>/);
  });
  it("dashed is the estimate's extra", () => {
    expect(classes(html(<Chip variant="dashed" label="Cooking oil" />))).toContain("border-dashed");
  });
  it("a toggling chip (note chips) says whether it is on, and uses its label as its name", () => {
    const off = html(<Chip variant="add" label="Cooked in oil" pressed={false} />);
    const on = html(<Chip variant="add" label="Cooked in oil" pressed />);
    expect(off).toContain('aria-pressed="false"');
    expect(off).not.toContain("aria-label");
    expect(on).toContain('aria-pressed="true"');
    expect(classes(on)).toContain("bg-primary");
  });
});

describe("Segmented", () => {
  const options = [
    { value: "female", label: "Female" },
    { value: "male", label: "Male" },
  ] as const;
  it("is a group of real radio buttons with a legend, each at least 44 px", () => {
    const markup = html(<Segmented name="sex" legend="Sex" options={options} defaultValue="male" />);
    expect(markup).toContain("<fieldset");
    expect(markup).toContain("<legend");
    const radios = markup.match(/<input [^>]*>/g) ?? [];
    expect(radios).toHaveLength(2);
    expect(radios.every((r) => r.includes('type="radio"') && r.includes('name="sex"'))).toBe(true);
    expect(radios.filter((r) => r.includes('checked=""')).map((r) => /value="(\w+)"/.exec(r)?.[1])).toEqual(["male"]);
    expect(markup).toContain("min-h-touch");
  });
});

describe("NumberedSection", () => {
  it("is a section named by its title, with the number hidden from screen readers", () => {
    const markup = html(<NumberedSection number={1} title="About you" subtitle="Used to work out what your body burns" />);
    expect(markup).toContain('aria-labelledby="section-1"');
    expect(markup).toMatch(/<h2 id="section-1"[^>]*>About you<\/h2>/);
    expect(markup).toMatch(/aria-hidden="true"[^>]*>1<\/span>/);
  });
});

describe("Ring", () => {
  const offset = (markup: string) => Number(/data-testid="ring-progress"[^>]*stroke-dashoffset="([\d.]+)"/.exec(markup)?.[1]);
  it("fills green as calories are eaten, and is named for screen readers", () => {
    const empty = html(<Ring eaten={0} limit={2220} label="2220 kcal left" />);
    const half = html(<Ring eaten={1110} limit={2220} label="1110 kcal left" />);
    expect(empty).toContain('role="img"');
    expect(empty).toContain('aria-label="2220 kcal left"');
    expect(offset(half)).toBeCloseTo(offset(empty) / 2, 3);
    expect(half).toContain("stroke-primary");
  });
  it("over the limit it is full and amber, never red (CS-08, CS-20)", () => {
    const over = html(<Ring eaten={2400} limit={2220} label="180 kcal over" />);
    expect(offset(over)).toBe(0);
    expect(over).toContain("stroke-over");
    expect(over).not.toMatch(/red|danger/);
  });
});

describe("MacroBar", () => {
  it("is a progress bar in the macro's colour with its detail line", () => {
    const markup = html(<MacroBar macro="protein" name="Protein" eaten={71} target={135} detail="71 / 135 g · 64 g to go" />);
    expect(markup).toContain('role="progressbar"');
    expect(markup).toContain('aria-valuenow="71"');
    expect(markup).toContain('aria-valuetext="71 / 135 g · 64 g to go"');
    expect(markup).toContain("bg-protein");
    expect(markup).toContain("width:53%");
  });
  it("never runs past full", () => {
    expect(html(<MacroBar macro="fat" name="Fat" eaten={75} target={65} detail="10 g over" />)).toContain("width:100%");
  });
});

describe("Tile", () => {
  it("shows a label and a big number in its tone", () => {
    const markup = html(<Tile label="Now (est.)" value="81.8 kg" tone="protein" />);
    expect(markup).toContain("Now (est.)");
    expect(markup).toMatch(/text-protein[^>]*>81.8 kg</);
  });
});

describe("Row", () => {
  it("shows the initial in a tile whose colour comes from the name, two lines and a value", () => {
    const markup = html(<Row title="greek yogurt & berries" detail="Breakfast · 8:10 AM" value="280 kcal" />);
    expect(markup).toMatch(/aria-hidden="true"[^>]*>G<\/span>/);
    expect(markup).toContain(tileColour("Greek yogurt & berries").split(" ")[0]);
    expect(markup).toContain("Breakfast · 8:10 AM");
    expect(markup).toContain("280 kcal");
    expect(tileColour("Pizza")).toBe(tileColour(" pizza "));
  });
  it("× is a 44 px button named for what it removes, only when removing is possible", () => {
    expect(html(<Row title="Pizza" />)).not.toContain("<button");
    const markup = html(<Row title="Pizza" onRemove={() => {}} />);
    expect(markup).toContain('aria-label="Remove Pizza"');
    expect(markup).toContain("size-touch");
  });
});

describe("Toast", () => {
  it("is announced politely and can carry an action", () => {
    const markup = html(<Toast action={{ label: "Undo", onClick: () => {} }}>Meal removed</Toast>);
    expect(markup).toContain('role="status"');
    expect(markup).toMatch(/<button type="button"[^>]*>Undo<\/button>/);
    expect(html(<Toast>Saved</Toast>)).not.toContain("<button");
  });
});

describe("DarkScreen", () => {
  it("is the night-green page with light text", () => {
    expect(classes(html(<DarkScreen>x</DarkScreen>))).toEqual(expect.arrayContaining(["bg-night", "text-white", "min-h-dvh"]));
  });
});

describe("BottomBar", () => {
  it("has Today, Progress, the Scan button, Foods and Profile, in that order", () => {
    const markup = html(<BottomBar />);
    const order = [...markup.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
    expect(order).toEqual(["/today", "/progress", "/scan", "/foods", "/profile"]);
    expect(markup).toContain('<nav aria-label="Main"');
  });
  it("the Scan button is a link named \"Snap your food\", raised and round", () => {
    const markup = html(<BottomBar />);
    const scan = /<a [^>]*href="\/scan"[^>]*>/.exec(markup)?.[0] ?? "";
    expect(scan).toContain('aria-label="Snap your food"');
    expect(scan).toMatch(/rounded-full/);
    expect(scan).toMatch(/size-16/);
    expect(scan).not.toContain("tabindex");
  });
  it("marks the active tab green, including pages under it", () => {
    pathname = "/progress/day/2026-11-22";
    const markup = html(<BottomBar />);
    expect(markup).toMatch(/<a aria-current="page"[^>]*text-primary[^>]*href="\/progress"|<a [^>]*href="\/progress"[^>]*aria-current="page"[^>]*/);
    expect(markup.match(/aria-current="page"/g)).toHaveLength(1);
    expect(activeTab("/today")).toBe("today");
    expect(activeTab("/scan")).toBeNull();
    expect(activeTab("/todays")).toBeNull();
    pathname = "/today";
  });
  it("in /demo the tabs stay in the example, and the camera asks to sign in", () => {
    pathname = "/demo/progress";
    const markup = html(<BottomBar demo />);
    expect([...markup.matchAll(/href="([^"]+)"/g)].map((m) => m[1])).toEqual(["/demo", "/demo/progress", "/sign-in", "/demo/foods", "/demo/profile"]);
    expect(markup.match(/aria-current="page"/g)).toHaveLength(1);
    expect(activeTab("/demo")).toBe("today");
    pathname = "/today";
  });
  it("every tab is at least 44 px tall", () => {
    const markup = html(<BottomBar />);
    expect(markup.match(/min-h-14/g)).toHaveLength(4);
  });
});
