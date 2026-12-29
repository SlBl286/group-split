# Premium Fintech UI Redesign -- Expense Splitting Web App

## 1. Objective

Redesign the existing expense-splitting web application with a premium,
modern visual language inspired by Apple's design philosophy and
polished fintech/lifestyle products.

The product should feel elegant, approachable, calm, and
trustworthy---not like a generic enterprise admin dashboard.

**Non-negotiable constraints** - Preserve all existing business logic,
expense calculations, balance calculations, settlement logic, API
contracts, data models, and functionality. - Do not rebuild the
application from scratch. - Do not change database schemas unless
explicitly required and approved. - Improve visual hierarchy, layout,
spacing, typography, surfaces, navigation, and interactions---not just
colors and border radius. - Financial clarity and correctness are more
important than decoration.

## 2. Design Direction

**Premium Fintech -- iOS-inspired Minimalism**

Core principles: - Premium Minimalism - iOS-inspired UI - Financial
Clarity - Soft Layered Surfaces - Refined Typography - Spacious Layout -
Elegant Data Visualization - Friendly Lifestyle Experience

Avoid: - Generic admin dashboard templates. - Heavy default Material
Design appearance. - Excessive borders, dividers, shadows, or
gradients. - Too many small cards. - Dense tables where a clear list
would work better. - Decorative colors without meaning. - Tiny or
low-contrast financial text. - Animations that slow down common tasks.

## 3. Visual Design System

### Colors

Create a cohesive palette with neutral foundations and meaningful
semantic colors.

Prioritize: - Neutral, sophisticated page backgrounds. - Subtly
differentiated surfaces. - High-contrast primary text. - Muted secondary
text. - One consistent brand accent. - Green for money receivable or
positive balances. - Red/orange for money payable or negative
balances. - Muted gray for settled or neutral states. - Category colors
only when they improve chart comprehension.

Do not rely on color alone to communicate financial state. Include
labels, icons, and clear wording. Support light and dark themes if the
existing architecture allows it.

### Typography

-   Clear page titles and section headings.
-   Highly legible body text.
-   Subtle secondary labels.
-   Prominent financial totals.
-   Tabular numerals for monetary values and aligned financial columns.
-   Consistent currency formatting and decimal precision.
-   Avoid overly decorative fonts.

Use an appropriate available system font or existing project font. Do
not depend on proprietary fonts that are not bundled with the project.

### Spacing

Use a consistent spacing scale: - 4px: Micro - 8px: Compact - 12px:
Small - 16px: Standard - 20px: Comfortable - 24px: Section - 32px: Large

Use whitespace to establish hierarchy. Do not put every piece of
information inside a separate card.

### Shapes and Surfaces

Suggested radius system: - Small controls: 10--12px - Inputs: 12--14px -
Standard cards: 18--20px - Large containers: 24--28px - Dialogs and
sheets: 24--28px

Use subtle tonal surface differences, minimal separators, soft shadows
only when needed, and clear hover/focus/pressed/selected/disabled
states. Avoid excessive glassmorphism or blur that reduces readability.

## 4. Navigation and Application Shell

### Desktop

-   Use a minimal, refined sidebar or navigation layout suited to the
    existing information architecture.
-   Keep labels clear and icons consistent.
-   Make the active section easy to identify without a heavy colored
    block.
-   Keep profile, settings, and notifications accessible but visually
    secondary.
-   Use a clean page header with a clear title and contextual actions.

### Mobile

-   Use compact mobile navigation, such as bottom navigation, if
    appropriate for existing routes.
-   Keep important actions reachable and controls touch-friendly.
-   Convert multi-column layouts into readable vertical layouts.
-   Do not simply shrink the desktop interface.

## 5. Screen-specific Requirements

### Dashboard / Overview

Answer these questions immediately: - What is my overall balance? - How
much do I owe? - How much do others owe me? - Which groups need
attention? - What happened recently?

Prioritize overall balance, amount owed by the current user, amount owed
to the current user, recent/favorite groups, recent transactions, and
pending settlements. Use a clear hierarchy instead of displaying every
metric in identical cards.

### Groups

Show relevant information: - Group name and avatar/image, if
supported. - Members. - Group spending summary. - Current user's balance
in the group. - Recent activity. - Pending settlement indicators.

Make creating, joining, opening, and managing a group straightforward.

### Group Details

Prioritize group identity and members, total expenses, individual
balances, recent expense activity, settlement status, and quick actions
to add an expense or settle up. Keep the relationship between members,
expenses, and balances understandable.

### Balances and Settlements

**This is a critical screen and should receive special design
attention.**

Make it immediately clear: - Who owes money. - Who should receive
money. - How much should be transferred. - Which balances are settled. -
Which settlements are pending or need confirmation.

Requirements: - Distinguish payable and receivable amounts clearly. -
Show payer/recipient names and avatars where available. - Use
unambiguous settlement action labels. - Make pending, completed, and
cancelled states visually distinct. - Ask for confirmation before
consequential settlement actions. - Provide clear success and failure
feedback.

If the application has debt simplification or optimized settlement
logic, preserve its exact behavior. Do not invent or alter calculation
rules as part of a visual redesign.

### Transactions and Expense Details

Use elegant, readable transaction lists rather than oversized cards for
every expense.

Each transaction should clearly communicate: - Expense title or
description. - Total amount. - Who paid. - Participants. - Current
user's share, where applicable. - Category, if supported. - Date and
time. - Settlement/payment state, where relevant.

Group transactions by date when useful.

Expense details should explain the original amount, payer, participants,
split method, per-person shares, and notes or receipt attachment if
supported.

### Add / Edit Expense

Make expense entry fast and clear: - Prominent amount input. - Clear
currency display. - Easy payer selection. - Easy participant
selection. - Clear split method selection. - Visible per-person
amounts. - Clear validation and error messages. - Support equal,
percentage, share-based, or custom split methods only if they already
exist.

When the split changes, show resulting amounts clearly before saving. Do
not change rounding, precision, or allocation rules.

### Statistics and Reports

Create refined, readable visualizations for supported data, such as
spending by category, spending over time, spending by group, and
individual spending comparisons.

Keep charts simple and legible. Label axes and values clearly. Provide
useful empty states. Do not fabricate statistics or imply unsupported
insights.

### Profile and Settings

Use a calm, organized layout for profile, currency and locale
preferences, notification settings, group preferences, account settings,
and theme preferences if supported. Keep destructive actions distinct
and require appropriate confirmation.

## 6. Financial Data Clarity

Financial values are the primary information in this product.

-   Use tabular numerals for monetary values.
-   Align comparable values consistently.
-   Keep currency symbols and units unambiguous.
-   Use consistent decimal and thousand-separator formatting.
-   Make negative and positive values easy to distinguish.
-   Never rely on color alone to explain a balance.
-   Preserve existing currency conversion and rounding behavior.
-   Do not introduce misleading chart scales or decorative data.

## 7. Interaction Design

Use subtle, purposeful interactions: - Smooth but restrained page
transitions. - Clear button press feedback. - Refined dropdown and
popover interactions. - Responsive modal and sheet presentation. -
Subtle list hover states on desktop. - Clear loading, success, error,
and empty states. - Immediate visual feedback after adding an expense or
recording a settlement.

Avoid animations that delay frequent actions. Ensure keyboard
navigation, visible focus states, accessible contrast, and appropriate
touch targets.

## 8. Reusable Component Architecture

Build or refine a consistent component system. Potential reusable
components: - Application sidebar/navigation. - Page header and section
header. - Balance summary. - Payable/receivable indicator. - Group list
item. - Member avatar group. - Transaction list item. - Expense detail
summary. - Split breakdown. - Settlement item. - Status label. - Amount
display. - Form fields and selectors. - Dialogs and confirmation
modals. - Toasts and notifications. - Empty states and loading
skeletons. - Chart containers.

Centralize color tokens, typography, spacing, border radii, shadows,
semantic status colors, and animation durations.

Reuse existing components and dependencies where practical. Avoid
unnecessary dependencies and duplicated styling.

## 9. Responsive Design

Support desktop, laptop, tablet, and mobile browsers.

**Desktop** - Comfortable content width. - Clear sidebar and page
hierarchy. - Multi-column dashboard where useful. - Efficient
transaction and group navigation. - Enough whitespace without wasting
screen space.

**Tablet** - Adapt navigation and column count. - Preserve readable
financial summaries. - Keep important actions accessible.

**Mobile** - Single-column layouts where appropriate. - Touch-friendly
controls. - Readable transaction lists. - Compact group summaries. -
Usable expense entry and settlement flows. - Avoid horizontal scrolling
unless essential.

Verify multiple viewport sizes instead of relying on one desktop
screenshot.

## 10. Technical Constraints

Before implementation: 1. Inspect the existing repository and project
structure. 2. Identify the framework, styling system, routing, and
component architecture. 3. Identify all existing screens and user flows.
4. Identify API integrations and data models. 5. Understand expense
splitting, balance, rounding, and settlement logic. 6. Identify reusable
components and current design inconsistencies. 7. Produce a concise
implementation plan before broad changes.

During implementation: - Preserve existing routes and navigation
behavior. - Preserve API contracts and backend integrations. - Preserve
expense calculations and settlement behavior exactly. - Do not change
database schemas without explicit necessity and approval. - Do not
remove existing features. - Do not introduce unnecessary dependencies. -
Follow the current project architecture. - Keep responsive behavior and
accessibility in scope.

## 11. Implementation Workflow

### Phase 1: Audit

Inspect the codebase, existing screens, component system, and
business-critical flows. Report the current architecture and proposed
changes.

### Phase 2: Design System

Define color, typography, spacing, radius, surface, shadow, and semantic
status tokens. Build or refine reusable primitives.

### Phase 3: Application Shell

Redesign navigation, page headers, content containers, and responsive
structure.

### Phase 4: Core Financial Experience

Redesign Dashboard, Groups, and especially Balances & Settlements.

### Phase 5: Transactions

Redesign transaction lists, expense details, and add/edit expense flows.

### Phase 6: Supporting Screens

Redesign statistics, profile, settings, dialogs, notifications, and
empty/loading/error states.

### Phase 7: Responsive Polish

Verify desktop, tablet, and mobile layouts. Refine interactions,
keyboard behavior, and touch targets.

### Phase 8: Regression Testing

Verify existing user flows and compare financial calculations before and
after the redesign. Confirm that only intended presentation and
interaction details have changed.

## 12. Visual Verification and Acceptance Criteria

Do not consider a screen complete based only on source code changes. Run
the application and inspect actual rendered screenshots.

The redesign is successful when: - The product no longer looks like a
generic admin template. - It has a coherent premium fintech visual
identity. - Financial information is immediately understandable. -
Payable, receivable, and settled states are unambiguous. - Expense
splitting details are easy to verify. - Common actions remain fast and
intuitive. - Typography, spacing, surfaces, and components are
consistent. - Desktop and mobile layouts both feel intentionally
designed. - Existing routes, API integrations, calculations, and
features continue to work.

## 13. Final Guidance for the Coding Agent

Do not redesign every screen in one pass without visual verification.

Recommended approach: 1. Audit the existing codebase. 2. Present
proposed design tokens and component architecture. 3. Implement the
application shell and design system. 4. Fully redesign Dashboard and
Balances & Settlements first. 5. Run the application and inspect real
screenshots at desktop and mobile sizes. 6. Refine the visual language
based on rendered results. 7. Apply the approved system to the remaining
screens. 8. Run regression tests on expense creation, split
calculations, balances, and settlement flows.

The goal is a premium, iOS-inspired fintech/lifestyle experience:
beautiful and approachable, but above all accurate, transparent, and
effortless to use.
