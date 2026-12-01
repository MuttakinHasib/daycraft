# The accent is a deep coral that keeps white text at 4.5:1

The accent becomes `#c94a48`, a coral close to the reference, in both themes. White text on it reads 4.61:1, so the rule that `on-accent` on `accent` is at least 4.5:1 stays as it was.

## Context

The primary button, the `+` and the selected date take the accent. The product's direction was a coral rather than the blue of ADR-0008, and a competitor uses a similar coral. A bright coral (`#ec6b6a`) gives white only 3.0:1, which fails the 4.5:1 text rule the build enforces.

## Considered options

- **A.** Keep the bright coral and lower the text rule to 3:1 for on-accent. Rejected: the button label is body-size text, and the rule exists for it.
- **B (chosen).** Deepen the coral until white reaches 4.5:1. The result stays a coral, and the rule stays unchanged.
- **C.** Keep the bright coral and make the label dark. Rejected: it changes the button's identity and breaks the white-on-accent token.

## Decision

B. The accent is `#c94a48` and its hover `#b13f3e` in both themes. The dark-theme accent is the same value.

## Consequences

- Every accent-based surface passes 4.5:1 with white text, and the build keeps checking it.
- The primary button's tint on iOS 26 renders lighter than the token, so its margin over 4.5:1 is what keeps the label readable there.
- Differentiation from look-alike coral comes from the glass body and the coral glow on primary buttons, not from the hue (see the design system's Liquid Glass controls section).
