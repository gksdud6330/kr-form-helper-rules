# Contributing Rules

Thanks for helping improve KR Form Helper.

This rule set exists so contributors can submit site-specific rules without needing access to the private extension or server code.

## What belongs here

You can contribute rules for:
- country selects
- nationality selects
- citizenship selects
- residence selects

## What does NOT belong here

Do not submit:
- personal data
- user account info
- screenshots containing private information
- rules for unrelated form fields
- selectors that are overly broad and likely to affect unrelated forms

## Rule format

Each rule must be a separate JSON file in `source/`.

Example:

```json
{
  "id": "linkedin-country",
  "origin": "https://www.linkedin.com",
  "selector": "select[name='country'], select#country",
  "fieldType": "country",
  "valueOverride": "KR",
  "priority": 100,
  "disable": false,
  "notes": "LinkedIn profile/edit flows"
}
```

## Field guide

- `id`: unique rule id, lowercase kebab-case
- `origin`: exact site origin, must start with `https://`
- `selector`: CSS selector for the target `<select>`
- `fieldType`: one of `country`, `nationality`, `citizenship`, `residence`
- `valueOverride`: optional explicit option value such as `KR` or `KOR`
- `priority`: higher rules win when multiple rules match
- `disable`: if `true`, explicitly disables handling on that target
- `notes`: optional maintainer context

## Good contribution examples

- A selector that targets a specific country dropdown on a known hiring form
- A rule that fixes a site where South Korea uses `KOR` instead of `KR`
- A disable rule for a site where detection causes repeated false positives

## Bad contribution examples

- `select`
- `form select`
- selectors that target many unrelated dropdowns
- origins that include paths, query strings, or fragments
- rules based only on guesswork without reproduction details

## Before opening a PR

1. Validate the rule files
2. Make sure the `id` is unique
3. Make sure the selector is as narrow as possible
4. Include reproduction context in the PR description:
   - target site
   - target page
   - expected field type
   - expected South Korea option value if known
   - why this selector is correct

## Privacy

Please do not include:
- full URLs with personal identifiers
- emails
- names
- application content
- screenshots with sensitive data
