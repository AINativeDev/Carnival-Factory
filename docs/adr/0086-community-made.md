# 0086. The map says booths are community-made, and not endorsed by the organisers

- Status: Accepted
- Date: 2026-12-04
- Spec: [visit-panel-and-history.md](../specs/visit-panel-and-history.md)

## Context

Booths are described by participants and built by the factory with automatic
checks. Most go on the map with nobody looking at them first. Nothing on the
map said so, so a booth could be taken for something the carnival's
organisers made or stand behind.

## Decision

Three places say it, one for each reader:

- **The visitor**, in a square's panel under how it was built: a
  participant's square reads "Community-made and built by the factory. Not
  reviewed by hand, and not endorsed by the organisers." The North Pole's own
  read "Made for the North Pole by its maintainers."
- **Anyone who wonders**, in **About the booths** in the README and in "How
  your request is built": booths are community-made and built automatically,
  nobody reviews each one by hand, a booth can change or be removed, it
  speaks for its maker, and how to report one.
- **The participant**, as one required box on the booth and level forms: "This
  is my own idea, it's friendly for everyone, and I'm fine with it being
  public and changed or removed."

The words say "the organisers", not a company's name, and nothing links to a
code of conduct yet.

## Consequences

- A request's text now ends with the ticked box, which the assessors read as
  part of the request, as data like the rest.
- The map itself, its hover tags and a booth's link preview say nothing new:
  a visitor learns it once inside a booth.
- A code of conduct, if one is adopted, gets its link beside the box.
