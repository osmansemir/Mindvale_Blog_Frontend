import { expect, test } from "vitest";
import { familyOf, familyOfTag, familyTags } from "../src/lib/families";

test("puts each known tag in one family", () => {
  expect(familyOfTag("postgres").id).toBe("tech");
  expect(familyOfTag("Coffee").id).toBe("food");
  expect(familyOfTag("new zealand").id).toBe("places");
  expect(familyOfTag("travail").id).toBe("work");
  expect(familyOfTag("nodejs")).toBeNull();
});

test("gives an article the family most of its tags share", () => {
  expect(familyOf(["mobile", "performance", "ghana"]).id).toBe("tech");
});

test("breaks a tie with the earliest tag", () => {
  expect(familyOf(["coffee", "ethiopia", "culture"]).id).toBe("food");
  expect(familyOf(["ethiopia", "coffee"]).id).toBe("places");
});

test("leaves an article with no known tags plain", () => {
  expect(familyOf(["nodejs", "css"])).toBeNull();
  expect(familyOf()).toBeNull();
});

test("lists a family's tags that exist on the site, in the site's order", () => {
  const tech = familyOfTag("git");
  expect(familyTags(tech, ["coffee", "web", "git", "css"])).toEqual([
    "web",
    "git",
  ]);
});
