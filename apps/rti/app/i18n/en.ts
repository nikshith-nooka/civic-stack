// Every user-facing string of the app, in English; hi.ts and te.ts have the
// same keys. Template wording of the draft itself lives in lib/templates.ts
// and stays in English (it goes to the officer). The "lib.*" keys repeat, word
// for word, the warnings and status texts that lib/ returns, so they can be
// shown translated (lang.ts libText; lang.test.ts checks they match).
export const en = {
  "site.name": "RTI Saathi",
  "site.description":
    "Write a Right to Information application, make the PDF on your phone and keep track of every deadline.",
  "nav.label": "Main",
  "nav.write": "Write",
  "nav.cases": "My applications",
  "nav.act": "The Act",
  "nav.about": "About",
  skip: "Skip to content",
  "footer.disclaimer": "Not an official government site. Not legal advice.",
  "footer.about": "About RTI Saathi",
  "lang.label": "Language",
  "lang.reviewNote":
    "This translation was drafted with AI and is still being checked by a native speaker. If something reads wrong, switch to English.",
  "lang.englishDraft":
    "The application is written in English, because it goes to the officer. What you type stays exactly as you typed it.",
  "lang.englishAppeal":
    "The appeal is written in English, because it goes to the officer. What you type stays exactly as you typed it.",

  "voice.speak": "Speak",
  "voice.stop": "Stop",
  "voice.listening": "Listening… {time} of 1:00",
  "voice.working": "Writing down what you said…",
  "voice.done":
    "Added what you said. Check it and change anything that is wrong.",
  "voice.nothing": "Nothing was heard. Try again, closer to the phone.",
  "voice.denied":
    "The microphone is blocked for this site. Allow it in the browser settings, or type instead.",
  "voice.failed": "Could not write that down. Try again, or type instead.",
  "voice.busy": "Too many tries for now. Wait a while, or type instead.",
  "voice.resting": "Voice is resting for today. Please type instead.",
  "voice.privacy":
    "Your recording is sent once to be written down, and is not stored.",
  "noscript.device":
    "This page keeps your applications on this device, which needs JavaScript. Turn it on to continue; nothing you type is sent to our server.",

  "home.title": "RTI Saathi: ask the government for information",
  "home.heading": "What do you need from the government?",
  "home.lede":
    "Describe the problem. We suggest the office to write to and help you write an application under the Right to Information Act.",
  "home.problem": "Describe the problem in your own words",
  "home.problemHint":
    "For example: my EPF withdrawal has been pending since March.",
  "home.find": "Find the office",
  "home.finding": "Finding the office…",
  "home.privacy":
    "What you type here is used once to suggest an office and is not stored.",
  "home.fileWith": "Write to",
  "home.others": "It could also be",
  "home.write": "Write my application",
  "home.writeTo": "Write to {name}",
  "home.writeState": "Write my application to the State PIO",
  "home.noMatch":
    "We could not match an office to that. You can still write the application and type the office yourself.",
  "home.writeAnyway": "Write my application",
  "home.empty": "Describe the problem first.",
  "home.ministry": "Under {ministry}",
  "home.factsHeading": "The right to information, in four lines",
  "home.fact.right":
    "Every citizen can ask a public authority for the records, files, letters and orders it holds.",
  "home.fact.fee":
    "The fee for a Central Government office is 10 rupees. If you are below the poverty line, there is no fee.",
  "home.fact.feeRule": "RTI Rules, 2012, rule 3",
  "home.fact.time":
    "The office must reply within 30 days, or within 48 hours if the information concerns someone's life or liberty.",
  "home.fact.appeal":
    "No reply, or a refusal you think is wrong: file a first appeal within 30 days.",
  "home.startBlank": "Already know the office?",
  "home.startBlankLink": "Start a blank application",

  "cite.section": "section {n}",
  "cite.read": "Read {n} of the Act",

  "draft.title": "Write your RTI application",
  "draft.description":
    "Answer a few questions; the application builds itself as you go and stays on this device.",
  "draft.heading": "Your application",
  "draft.lede":
    "Saved on this device as you type. Nothing you write is sent to our server.",
  "draft.formLabel": "Questions that build the application",
  "draft.part.applicant": "Your details",
  "draft.part.authority": "The office",
  "draft.part.request": "What you want to know",
  "draft.part.fee": "The fee",
  "draft.name": "Full name",
  "draft.address": "Postal address",
  "draft.phone": "Phone (optional)",
  "draft.email": "Email (optional)",
  "draft.bpl": "I am below the poverty line",
  "draft.bplRef": "Certificate reference",
  "draft.state": "It is a State Government office",
  "draft.office": "Office",
  "draft.officeHint":
    "As named on rtionline.gov.in, for example Employees Provident Fund Organisation.",
  "draft.ministry": "Ministry or department",
  "draft.subject": "Subject",
  "draft.subjectHint":
    "One line, for example: status of my EPF withdrawal claim.",
  "draft.question": "Question {n}",
  "draft.removeQuestion": "Remove question {n}",
  "draft.addQuestion": "Add a question",
  "draft.periodFrom": "Period from (optional)",
  "draft.periodTo": "Period to (optional)",
  "draft.periodFromHint": "For example, 1 April 2025",
  "draft.periodToHint": "For example, 31 March 2026",
  "draft.format": "How you want the information",
  "draft.format.copy": "Copies",
  "draft.format.inspection": "Inspection",
  "draft.format.electronic": "Electronic form",
  "draft.feeMode": "How you pay the fee",
  "draft.fee.ipo": "Indian Postal Order",
  "draft.fee.dd": "Demand draft",
  "draft.fee.online": "Paid online",
  "draft.feeNone": "No fee: you are below the poverty line.",
  "draft.feeState": "The State's own rules set the fee and how to pay it.",
  "draft.date": "Date on the application",
  "draft.sheetLabel": "The application",
  "draft.showSheet": "Show the application",
  "draft.hideSheet": "Hide the application",
  "draft.pdf": "Download PDF",
  "draft.pdfMaking": "Making the PDF…",
  "draft.pdfDone": "PDF downloaded.",
  "draft.pdfFailed":
    "Could not make the PDF. Check your connection and try again.",
  "draft.cannotSave": "This browser cannot save drafts.",
  "draft.saveFailed": "Could not save.",
  "draft.stamp": "Ready to file",
  "draft.stampNote": "Complete. Check it once more, then download the PDF.",
  "draft.toFinish": "To finish: {list}.",
  "draft.need.name": "your name",
  "draft.need.address": "your address",
  "draft.need.office": "the office",
  "draft.need.subject": "a subject",
  "draft.need.question": "a question",
  "draft.need.warnings": "the notes next to the questions",
  "draft.saved": "Saved on this device",
  "draft.next": "When you have sent it, mark it as filed in",
  "draft.nextLink": "My applications",
  "draft.notFound":
    "That application is not on this device. A new one was started.",

  "cases.title": "My applications",
  "cases.description":
    "Drafts and filed RTI applications saved on this device.",
  "cases.heading": "My applications",
  "cases.lede":
    "Kept on this device only. Save a backup file to move them to another phone.",
  "cases.empty": "No applications on this device yet.",
  "cases.start": "Write an application",
  "cases.untitled": "Untitled application",
  "cases.draft": "Draft",
  "cases.filedOn": "Filed on {date}",
  "cases.replyDue": "Reply due {date}",
  "cases.open": "Open {subject}",
  "cases.edit": "Edit the draft",
  "cases.markFiled": "Mark as filed",
  "cases.filedDate": "Date you sent it",
  "cases.filedVia": "How you filed it",
  "cases.via.pio": "Posted or handed to the PIO",
  "cases.via.apio": "Through an Assistant PIO (5 more days)",
  "cases.via.online": "On rtionline.gov.in",
  "cases.saveFiled": "Save as filed",
  "cases.cancel": "Cancel",
  "cases.delete": "Delete",
  "cases.deleteTitle": "Delete this application?",
  "cases.deleteBody":
    "“{subject}” is kept only on this device. Once deleted it cannot be brought back, unless you have a backup file.",
  "cases.deleteConfirm": "Delete it",
  "cases.deleted": "Deleted.",
  "cases.backupHeading": "Move to another phone",
  "cases.backupLede":
    "Save a backup file of all your applications, then open it on the other phone.",
  "cases.export": "Save backup file",
  "cases.exported": "Backup file downloaded.",
  "cases.import": "Restore from a backup file",
  "cases.restored": "Restored {n} saved applications.",
  "cases.restoredOne": "Restored 1 saved application.",
  "cases.badFile": "Could not read that file.",
  "cases.loading": "Opening your applications…",

  "case.title": "Application deadlines",
  "case.description": "When the reply is due and when you can appeal.",
  "case.missing":
    "This application is not on this device. It may have been deleted, or saved on another phone.",
  "case.back": "All applications",
  "case.to": "To {office}",
  "case.filed": "Filed on {date}, {via}.",
  "case.filedVia.pio": "by post or by hand to the PIO",
  "case.filedVia.apio": "through an Assistant PIO",
  "case.filedVia.online": "on rtionline.gov.in",
  "case.calendarLabel": "Reply due date",
  "case.daysLeft": "{n} days left",
  "case.dayLeft": "1 day left",
  "case.dueToday": "Due today",
  "case.overdue": "{n} days overdue",
  "case.overdueOne": "1 day overdue",
  "case.replyBy": "Reply due by",
  "case.appealBy": "First appeal by {date}",
  "case.reasons": "Why these dates",
  "case.remind": "Remind me",
  "case.reminding": "Setting the reminder…",
  "case.reminded": "We will send a reminder on the morning of {date}.",
  "case.remindNote":
    "Only a push address and the date leave this phone; the reminder's words are chosen on the phone.",
  "case.push.unsupported":
    "This browser cannot show reminders. Add the date to your calendar instead.",
  "case.push.denied":
    "Notifications are turned off for this site. Turn them on in your browser settings to get a reminder.",
  "case.push.unset":
    "Reminders are not switched on for this site yet. Add the date to your calendar instead.",
  "case.push.failed": "The reminder was not set. Try again later.",
  "case.reply": "Got a reply",
  "case.replyDate": "Date of the reply",
  "case.saveReply": "Save reply date",
  "case.replied": "Reply received on {date}.",
  "case.appeal": "Write first appeal",
  "case.appealLede":
    "If there was no reply in time, or the reply refused or left out what you asked for.",
  "case.viewDraft": "See the application",

  "appeal.title": "Write a first appeal",
  "appeal.description":
    "A first appeal under section 19(1), built from your application.",
  "appeal.heading": "First appeal",
  "appeal.lede":
    "Built from your saved application. It goes to the First Appellate Authority of the same office.",
  "appeal.part.appellant": "Your details",
  "appeal.part.authority": "The office",
  "appeal.part.application": "Your application and the reply",
  "appeal.part.grounds": "Why you are appealing",
  "appeal.authority": "Public authority",
  "appeal.appRef": "Application reference (optional)",
  "appeal.replyRef": "Reply reference (optional)",
  "appeal.grounds": "Grounds",
  "appeal.ground.no-reply": "No reply within the time",
  "appeal.ground.incomplete": "The reply left out what I asked for",
  "appeal.ground.refused": "The information was refused",
  "appeal.ground.fee": "I was asked for a wrong fee",
  "appeal.refusedUnder": "Section the reply cited",
  "appeal.refusedUnderHint": "As written in the reply, for example 8(1)(j).",
  "appeal.chooseSection": "Choose the section",
  "appeal.needSection": "Choose the section the reply cited.",
  "appeal.need.grounds": "a ground",
  "appeal.need.office": "the office",
  "appeal.need.late": "why it is late",
  "appeal.details": "In your own words (optional)",
  "appeal.late": "Why the appeal is late",
  "appeal.lateHint":
    "The thirty days ended on {date}. The officer can still admit it for sufficient cause.",
  "appeal.date": "Date on the appeal",
  "appeal.pdfName": "rti-first-appeal.pdf",

  "act.title": "The Right to Information Act, 2005",
  "act.description":
    "Read the RTI Act section by section, with the official citation for each part.",
  "act.heading": "The Right to Information Act, 2005",
  "act.lede":
    "The text as on 18 November 2025, from the Department of Personnel and Training's official PDF.",
  "act.source": "Official text (PDF, DoPT)",
  "act.section": "Section {n}",
  "act.back": "All sections",
  "act.prev": "Previous: {id}",
  "act.next": "Next: {id}",
  "act.notes": "Notes in the official text",
  "act.cite": "Cite as",
  "act.sourceLabel": "Source:",
  "act.asOn": "as on 18 November 2025.",
  "act.search": "Search the Act",
  "act.searchHint": "In your own words, for example “time limit to reply”.",
  "act.searchButton": "Search",
  "act.results": "Parts of the Act that may answer “{q}”",
  "act.noResults":
    "Nothing in the Act matched those words. Try other words, or read the sections below.",
  "search.keywordOnly": "Matched by words only ({reason}).",

  "about.title": "About RTI Saathi",
  "about.description":
    "What RTI Saathi is, where its data comes from and what stays on your device.",
  "about.heading": "About RTI Saathi",
  "about.what":
    "RTI Saathi helps you write an application under the Right to Information Act, 2005, make it into a PDF on your phone, and keep track of when the reply and the first appeal are due.",
  "about.notOfficialHeading": "Not official, not legal advice",
  "about.notOfficial":
    "This is not a Government of India site and is not connected with any government office. The application uses fixed wording and the section numbers of the Act. It is not legal advice: read it before you send it, and ask a lawyer or an RTI volunteer if your case is complicated.",
  "about.dataHeading": "Where the data comes from",
  "about.dataAct":
    "The text of the Act: the Department of Personnel and Training's PDF of the Right to Information Act, 2005 (amended), as on 18 November 2025.",
  "about.dataAuthorities":
    "The list of public authorities: rtionline.gov.in. Source: RTI Online, Department of Personnel and Training, Government of India.",
  "about.dataFonts":
    "Fonts: Noto Sans, Noto Sans Devanagari, Noto Sans Telugu, Noto Serif and Bricolage Grotesque, under the SIL Open Font License.",
  "about.privacyHeading": "Your privacy",
  "about.privacyDevice":
    "Your applications stay on this device. They are saved in the browser and the PDF is made on the phone; none of it is sent to our server.",
  "about.privacyProblem":
    "When you describe a problem on the first page, the text is sent once to suggest an office, and is not stored.",
  "about.privacyPush":
    "If you ask for a reminder, the server keeps only a push address for this browser and the time to send it. It never sees your name or what you asked.",
  "about.privacyVoice":
    "If you use Speak, the recording is sent once to Cloudflare Workers AI to be written down. Neither the recording nor the words are stored.",
  "about.contactHeading": "Contact",
  "about.contact": "Report a problem or suggest a change on",
  "about.repo": "the project's GitHub page",

  "notFound.title": "Page not found",
  "notFound.heading": "This page is not in the file",
  "notFound.body": "The address may be mistyped, or the page has moved.",
  "notFound.home": "Go to the first page",
  "error.title": "Something went wrong",
  "error.body": "The page could not be shown. Try again in a moment.",

  "lib.question": "Question {n} {text}",
  "lib.why":
    'asks "why". The Act gives access to records, not explanations. Ask for the file notings, letters or orders that record the decision.',
  "lib.whenWill":
    'asks "when will". Ask for the current status and the file notings on it.',
  "lib.actionAgainst":
    "asks for action against someone. Ask for copies of any action taken report or order instead.",
  "lib.words":
    "The application has more than 500 words. Rule 3 says it should ordinarily not contain more than five hundred words; shorten the questions.",
  "lib.noQuestions": "Add at least one question.",
  "lib.bplNoRef":
    "Add the reference of your below poverty line certificate and attach a copy, or the fee will be charged.",
  "lib.bplMismatch":
    "Fee mode is below poverty line, but the applicant is not marked as below poverty line.",
  "lib.state":
    "This goes to the State Public Information Officer. The central RTI Rules, 2012 do not apply; the State's own rules set the fee and how to pay it.",
  "lib.noGrounds": "Pick at least one ground for the appeal.",
  "lib.noReplyWithReply":
    "You entered a reply date and also chose “no reply within the time”. Check which is right.",
  "lib.stateMatter":
    "This is usually a State Government matter; file with the State's PIO, not on rtionline.",
  "lib.counting":
    "Counted from the day after filing, in calendar days, India time.",
  "lib.status.waiting": "Waiting for a reply",
  "lib.status.overdue":
    "Reply overdue. No decision in time is a refusal (section 7(2)); you can file a first appeal",
  "lib.status.open": "You can file a first appeal",
  "lib.status.closed":
    "Appeal window closed (late appeal possible with sufficient cause — s19(1) proviso)",
} as const;

export type Key = keyof typeof en;
