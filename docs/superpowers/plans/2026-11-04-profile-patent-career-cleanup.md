# Profile Patent and Career Cleanup Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Remove the selected internship and PCT-only entries, and simplify patent counts to total/domestic/overseas applications.

**Architecture:** Keep Japanese domestic patent records as the base applications and non-PCT patent-family entries as overseas applications. Derive total applications from domestic + overseas and render the same counts consistently on the homepage and patent summary.

**Tech Stack:** Node.js static-site generator, HTML/CSS/JavaScript, node:test

**Spec:** User-approved changes in the current conversation.

## Global Constraints
- Remove the Selected Internships section from the career page.
- Remove PCT application entries from displayed patent-family data.
- Patent applications = domestic applications + overseas applications.
- Preserve actual foreign national-phase applications and registrations.

## Review Focus
- Homepage patent count must equal 12.
- Patent summary must show total 12, domestic 9, overseas 3, registered 6, adopted 1.
- No PCT labels/numbers should remain in generated pages.
- Chinese application/registration entries must remain.
- Career page must not contain the internship section.

### Task 1: Update patent data and derived statistics
- [ ] Remove PCT-only family entries.
- [ ] Derive domestic, overseas, and total application counts.
- [ ] Update patent summary rendering and homepage counter.
- [ ] Update tests.

### Task 2: Remove selected internship
- [ ] Remove the internship block from the shared body shell.
- [ ] Add/update regression coverage.

### Task 3: Verify generated site
- [ ] Run the full test suite.
- [ ] Search generated output for PCT and internship remnants.
- [ ] Package the updated site.
