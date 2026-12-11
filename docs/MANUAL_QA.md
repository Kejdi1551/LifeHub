# LifeHub — Manual QA checklist

This checklist complements the automated CI workflow. It is intended for a real browser session on desktop and mobile-sized screens.

## Before testing

- [ ] Use a current Chromium, Firefox, or Safari browser.
- [ ] Open the app with `npm run dev` and confirm the dashboard loads.
- [ ] Open Planner, Finance, Shopping, Family, and Habits from the dashboard.
- [ ] Use test data only. Planner data is stored in this browser's local storage.

## Planner basics

- [ ] Create a task with a title, due date, priority, and category.
- [ ] Confirm the task appears in the list and the summary counts update.
- [ ] Edit the title, date, priority, and category; confirm the changes persist after refresh.
- [ ] Complete a task, reopen it, then delete it.
- [ ] Search by part of a title and by category.
- [ ] Combine status, category, search, and due-date filters; confirm they narrow the same list.
- [ ] Check Today, Next 7 days, and Overdue with dates on the boundary as well as outside it.
- [ ] Confirm completed overdue tasks are not counted in the Overdue filter.

## Persistence and backup

- [ ] Refresh the Planner and confirm tasks remain.
- [ ] Open the dashboard in another tab; add or edit a task in Planner and confirm the dashboard count/list updates.
- [ ] Open Planner in a second tab; change a task in the first tab and confirm the second tab updates.
- [ ] Export a backup and confirm a JSON file is downloaded.
- [ ] Import that backup and confirm the confirmation dialog explains that the current list will be replaced.
- [ ] Cancel an import and confirm the current list remains unchanged.
- [ ] Import a malformed JSON file and confirm an error is shown without replacing current tasks.
- [ ] Test an oversized file and confirm it is rejected.

## Keyboard and accessibility

- [ ] Navigate the Planner without a mouse.
- [ ] Open the task dialog; confirm focus moves into it.
- [ ] Use Tab and Shift+Tab; confirm focus stays inside the dialog.
- [ ] Press Escape; confirm the dialog closes and focus returns to the opener.
- [ ] Use screen-reader announcements when adding, completing, or removing tasks.
- [ ] At a mobile viewport, open the dashboard navigation, use Tab/Shift+Tab, and press Escape to close it.
- [ ] Confirm focus returns to the mobile menu button after closing the navigation.

## Responsive layout

- [ ] Check dashboard and Planner at approximately 390 px, 768 px, and 1440 px viewport widths.
- [ ] Confirm task titles, categories, filters, and utility buttons do not overlap or create horizontal page scrolling.
- [ ] Confirm the Planner modal fits within the viewport and remains usable with the on-screen keyboard on a phone.

## Shopping

- [ ] Create items with different quantities, categories, and notes.
- [ ] Mark an item purchased and mark it as needed again.
- [ ] Combine text search, category, and status filters.
- [ ] Export the list to CSV and verify special characters and commas.
- [ ] Clear purchased items after confirming the action.
- [ ] Refresh and confirm the list persists; open another tab and confirm Storage-event updates.
- [ ] Confirm the empty state and mobile layout.

## Habits

- [ ] Create a habit scheduled every day and another scheduled only on selected weekdays.
- [ ] Complete a check-in, undo it, then complete it again.
- [ ] Select a previous day in the week strip and update its check-in.
- [ ] Edit a habit name, schedule, and color; confirm its history is preserved.
- [ ] Delete a habit after confirming; verify it is removed from the list and statistics.
- [ ] Confirm current streak pauses for the current day until the day ends, skips unscheduled days, and resets after a missed scheduled day.
- [ ] Confirm best streak includes older history, not only the last year.
- [ ] Open Habits in another tab and verify check-ins synchronize.
- [ ] Test an empty state and a narrow mobile viewport.

## Unified Overview

- [ ] Record income and expenses in Finance; verify the Overview monthly spending card updates after switching back or refreshing.
- [ ] Set and change the monthly budget; verify the remaining budget and percentage update.
- [ ] Add/complete Planner tasks, add/purchase Shopping items, and check in Habits; verify the combined activity feed includes each module.
- [ ] Open Overview in a second tab and verify Finance and Habits changes update after a storage event.
- [ ] Complete a habit check-in and verify the Overview focus ring, weekly count, and activity feed update after returning to Overview.
- [ ] Verify empty states when all modules contain no records.
- [ ] Verify Polish currency formatting and narrow mobile layout.

## Family local preview

- [ ] Open Family in two browser tabs; add a chore in one tab and verify the other tab updates.
- [ ] Mark a shared shopping item as purchased and verify the other tab receives the update.
- [ ] Remove the Family preview storage key in one tab and verify the other tab returns to the preview defaults.
- [ ] Verify malformed, duplicate, unknown-member, and oversized local preview records are rejected, skipped, or capped.
- [ ] Confirm the page clearly labels all data as a local preview and does not imply real account invitations or cross-device sync.

## Localization and profile preferences

- [ ] In Settings, save each supported language: English, Polish, German, Spanish, French, and Italian.
- [ ] After saving, confirm the dashboard navigation, overview cards, and account Settings labels use the selected language.
- [ ] Open Planner and verify its filters, calendar modes, weekday names, dates, task form, priorities, and category labels use the selected language.
- [ ] Open Shopping and verify tabs, category labels, empty states, item form, confirmation dialogs, and CSV headings use the selected language.
- [ ] Open Habits and verify weekday labels, selected-day date formatting, summaries, streak labels, and habit form use the selected language.
- [ ] Open Family and verify chores, due-date labels, shopping list, household roles, and preview disclaimer use the selected language.
- [ ] Switch languages and confirm saved task categories, priorities, shopping categories, habit schedules, and Family preview values remain valid and unchanged.
- [ ] Refresh the app and sign in again; confirm the saved language and currency preferences are loaded from the profile.
- [ ] Change the default currency and confirm amount formatting changes without implying that existing numeric amounts have been converted at an exchange rate.
- [ ] Check the six locales at desktop and mobile widths for clipped labels, overflow, and broken layouts.

## Known prototype limitations

- Planner, Finance, Shopping, Habits, and Family preview data are local to one browser profile; they are not backed up to a server or synchronized across devices.
- Cross-tab updates rely on the browser Storage event and should be tested in the same browser profile.
- Overview Finance, Shopping, and Habits summaries read browser-local data. Finance records are manual entries only; there is no bank connection. Family remains a local preview.
- Automated CI currently runs unit tests, a production dependency audit, TypeScript validation, and a production build. It does not replace this manual browser/device checklist.


## Shared-event membership security (when backend is connected)

- [ ] Create an event with Account A and invite Accounts B and C.
- [ ] Confirm B and C cannot access the event before accepting.
- [ ] Accept as B; confirm B can access the event while C cannot.
- [ ] Remove B as organizer; confirm B loses access on the next authorized read.
- [ ] Have B leave an event; confirm B loses access while the event and expense history remain intact.
- [ ] Confirm an unrelated account cannot access the event by guessing its ID.
- [ ] Transfer organizer to an accepted participant; confirm the former organizer retains only participant access if still accepted.
- [ ] Repeat membership changes concurrently and confirm database transactions preserve one canonical membership state.
- [ ] Confirm database RLS/server authorization independently enforces every check; client-side helpers are not the security boundary.

## Calendar views

- [ ] Switch between List and Calendar without losing task data or filters.
- [ ] Month view renders a Monday-first six-week grid, including adjacent-month dates.
- [ ] Previous/next month navigation works across December/January and leap years.
- [ ] Week view starts on Monday and shows the selected date's week.
- [ ] Day view shows only the selected date.
- [ ] Selecting a date updates the selected-day panel and Add task uses that date.
- [ ] Selecting a calendar task opens its edit form.
- [ ] Status, category, and text filters apply consistently to calendar tasks.
- [ ] Calendar remains usable at narrow mobile widths and with long task titles.
