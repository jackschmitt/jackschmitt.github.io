#!/bin/bash
# Saves the past year of GitHub contributions to assets/data/contributions.json.
# Needs the gh command. Stops without touching the file if GitHub sends back less than a year.
set -euo pipefail
cd "$(dirname "$0")/.."
out=assets/data/contributions.json
new=$(gh api graphql -f query='{ user(login: "jackschmitt") { contributionsCollection { contributionCalendar {
  totalContributions weeks { contributionDays { date contributionCount contributionLevel } } } } } }' --jq '
  .data.user.contributionsCollection.contributionCalendar
  | [.weeks[].contributionDays[]] as $d
  | if ($d | length) < 360 then error("less than a year of data") else . end
  | { total: .totalContributions, start: $d[0].date, end: $d[-1].date,
      counts: [$d[].contributionCount],
      levels: ([$d[].contributionLevel | {NONE: "0", FIRST_QUARTILE: "1", SECOND_QUARTILE: "2", THIRD_QUARTILE: "3", FOURTH_QUARTILE: "4"}[.]] | add) }')
printf '%s\n' "$new" > "$out"
