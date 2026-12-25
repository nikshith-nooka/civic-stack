# Translations to review (RTI Saathi)

**AI-drafted translation — needs review by a native speaker before release.**
The Hindi and Telugu strings below were drafted by AI and have not yet been
checked by a native speaker. Until they are, `apps/rti/app/i18n/hi.ts` and
`te.ts` keep the same note at the top.

How to review: read each row, and fix the string in `hi.ts` or `te.ts`
(same key). Keep `{slots}` such as `{n}` or `{date}` exactly as they are;
`npm test -w @civic/rti` fails if a key or a slot is missing, and if this
file no longer matches the dictionaries. When a language has been reviewed,
remove the AI-drafted note from its file and say so here.

Choices made in the draft, to confirm or change:

- **Kept in English, in brackets, where that is how people know them:** RTI,
  PIO / State PIO / APIO, First Appellate Authority, BPL, IPO, DoPT, EPF.
  Section and rule numbers stay as digits (`धारा 7(2)`, `సెక్షన్ 19(1)`).
- **Not translated on purpose:** the application and the appeal themselves,
  their PDFs and file names (they go to the officer, in English), the text of
  the Act, office names from rtionline.gov.in, and what the person types.
- Dates use each language's month names (`24 दिसंबर 2026`, `24 డిసెంబర్ 2026`)
  with Western digits.
- `lib.*` rows are warnings and status texts that the code produces in
  English; they are shown translated next to the questions and on the case page.

269 strings.

| Key | English | Hindi (हिन्दी) | Telugu (తెలుగు) |
|---|---|---|---|
| `site.name` | RTI Saathi | RTI साथी | RTI సాథీ |
| `site.description` | Write a Right to Information application, make the PDF on your phone and keep track of every deadline. | सूचना का अधिकार (RTI) आवेदन लिखिए, अपने फ़ोन पर उसका PDF बनाइए और हर समय-सीमा पर नज़र रखिए। | సమాచార హక్కు (RTI) దరఖాస్తు రాయండి, మీ ఫోన్‌లోనే దాని PDF తయారు చేయండి, ప్రతి గడువునూ గమనిస్తూ ఉండండి. |
| `nav.label` | Main | मुख्य | ప్రధాన |
| `nav.write` | Write | लिखें | రాయండి |
| `nav.cases` | My applications | मेरे आवेदन | నా దరఖాస్తులు |
| `nav.act` | The Act | अधिनियम | చట్టం |
| `nav.about` | About | परिचय | గురించి |
| `skip` | Skip to content | मुख्य सामग्री पर जाएँ | ప్రధాన విషయానికి వెళ్ళండి |
| `footer.disclaimer` | Not an official government site. Not legal advice. | यह सरकारी साइट नहीं है। यह कानूनी सलाह नहीं है। | ఇది ప్రభుత్వ అధికారిక సైట్ కాదు. ఇది న్యాయ సలహా కాదు. |
| `footer.about` | About RTI Saathi | RTI साथी के बारे में | RTI సాథీ గురించి |
| `lang.label` | Language | भाषा | భాష |
| `lang.reviewNote` | This translation was drafted with AI and is still being checked by a native speaker. If something reads wrong, switch to English. | यह अनुवाद AI की मदद से तैयार किया गया है और अभी एक मूल भाषी इसकी जाँच कर रहे हैं। अगर कुछ ठीक न लगे, तो English चुनें। | ఈ అనువాదం AI సహాయంతో తయారు చేయబడింది, ఇంకా మాతృభాష మాట్లాడే వారు దీన్ని సరిచూస్తున్నారు. ఏదైనా సరిగ్గా లేదనిపిస్తే, English ఎంచుకోండి. |
| `lang.englishDraft` | The application is written in English, because it goes to the officer. What you type stays exactly as you typed it. | आवेदन अंग्रेज़ी में लिखा जाता है, क्योंकि यह अधिकारी के पास जाता है। आप जो लिखते हैं, वह ठीक वैसा ही रहता है जैसा आपने लिखा। | దరఖాస్తు ఇంగ్లీషులో రాయబడుతుంది, ఎందుకంటే అది అధికారికి వెళ్తుంది. మీరు టైప్ చేసింది మీరు రాసినట్లే ఉంటుంది. |
| `lang.englishAppeal` | The appeal is written in English, because it goes to the officer. What you type stays exactly as you typed it. | अपील अंग्रेज़ी में लिखी जाती है, क्योंकि यह अधिकारी के पास जाती है। आप जो लिखते हैं, वह ठीक वैसा ही रहता है जैसा आपने लिखा। | అప్పీల్ ఇంగ్లీషులో రాయబడుతుంది, ఎందుకంటే అది అధికారికి వెళ్తుంది. మీరు టైప్ చేసింది మీరు రాసినట్లే ఉంటుంది. |
| `voice.speak` | Speak | बोलें | మాట్లాడండి |
| `voice.stop` | Stop | रोकें | ఆపండి |
| `voice.listening` | Listening… {time} of 1:00 | सुन रहे हैं… 1:00 में से {time} | వింటున్నాం… 1:00 లో {time} |
| `voice.working` | Writing down what you said… | आपकी बात लिखी जा रही है… | మీరు చెప్పింది రాస్తున్నాం… |
| `voice.done` | Added what you said. Check it and change anything that is wrong. | आपकी बात जोड़ दी गई। इसे जाँचें और जो गलत हो उसे बदलें। | మీరు చెప్పింది చేర్చాం. ఒకసారి చూసి, తప్పుగా ఉన్నది మార్చండి. |
| `voice.nothing` | Nothing was heard. Try again, closer to the phone. | कुछ सुनाई नहीं दिया। फ़ोन के पास आकर फिर से बोलें। | ఏమీ వినిపించలేదు. ఫోన్‌కు దగ్గరగా మళ్ళీ ప్రయత్నించండి. |
| `voice.denied` | The microphone is blocked for this site. Allow it in the browser settings, or type instead. | इस साइट के लिए माइक्रोफ़ोन बंद है। ब्राउज़र की सेटिंग में इसे चालू करें, या लिखकर भरें। | ఈ సైట్‌కు మైక్రోఫోన్ ఆపివేయబడింది. బ్రౌజర్ సెట్టింగ్స్‌లో అనుమతించండి, లేదా టైప్ చేయండి. |
| `voice.failed` | Could not write that down. Try again, or type instead. | इसे लिखा नहीं जा सका। फिर से कोशिश करें, या लिखकर भरें। | దాన్ని రాయలేకపోయాం. మళ్ళీ ప్రయత్నించండి, లేదా టైప్ చేయండి. |
| `voice.busy` | Too many tries for now. Wait a while, or type instead. | अभी बहुत बार कोशिश हो चुकी है। थोड़ी देर रुकें, या लिखकर भरें। | ఇప్పటికే చాలా సార్లు ప్రయత్నించారు. కాసేపు ఆగండి, లేదా టైప్ చేయండి. |
| `voice.resting` | Voice is resting for today. Please type instead. | आज के लिए आवाज़ की सुविधा आराम कर रही है। कृपया लिखकर भरें। | ఈ రోజుకు వాయిస్ సౌకర్యం విశ్రాంతి తీసుకుంటోంది. దయచేసి టైప్ చేయండి. |
| `voice.privacy` | Your recording is sent once to be written down, and is not stored. | आपकी रिकॉर्डिंग एक बार लिखने के लिए भेजी जाती है, और रखी नहीं जाती। | మీ రికార్డింగ్ ఒక్కసారి రాయడానికి మాత్రమే పంపబడుతుంది, దాచబడదు. |
| `noscript.device` | This page keeps your applications on this device, which needs JavaScript. Turn it on to continue; nothing you type is sent to our server. | यह पेज आपके आवेदन इसी डिवाइस पर रखता है, जिसके लिए JavaScript चाहिए। आगे बढ़ने के लिए इसे चालू करें; आप जो लिखते हैं वह हमारे सर्वर पर नहीं भेजा जाता। | ఈ పేజీ మీ దరఖాస్తులను ఈ పరికరంలోనే ఉంచుతుంది, దానికి JavaScript అవసరం. కొనసాగడానికి దాన్ని ఆన్ చేయండి; మీరు టైప్ చేసేది మా సర్వర్‌కు పంపబడదు. |
| `home.title` | RTI Saathi: ask the government for information | RTI साथी: सरकार से जानकारी माँगें | RTI సాథీ: ప్రభుత్వాన్ని సమాచారం అడగండి |
| `home.heading` | What do you need from the government? | आपको सरकार से क्या चाहिए? | మీకు ప్రభుత్వం నుండి ఏమి కావాలి? |
| `home.lede` | Describe the problem. We suggest the office to write to and help you write an application under the Right to Information Act. | अपनी समस्या बताइए। हम बताएँगे कि किस दफ़्तर को लिखना है, और सूचना का अधिकार अधिनियम के तहत आवेदन लिखने में मदद करेंगे। | సమస్యను చెప్పండి. ఏ కార్యాలయానికి రాయాలో సూచిస్తాం, సమాచార హక్కు చట్టం కింద దరఖాస్తు రాయడానికి సహాయం చేస్తాం. |
| `home.problem` | Describe the problem in your own words | समस्या अपने शब्दों में लिखें | సమస్యను మీ మాటల్లో చెప్పండి |
| `home.problemHint` | For example: my EPF withdrawal has been pending since March. | जैसे: मेरा EPF निकासी का दावा मार्च से रुका हुआ है। | ఉదాహరణకు: నా EPF ఉపసంహరణ మార్చి నుండి పెండింగ్‌లో ఉంది. |
| `home.find` | Find the office | दफ़्तर खोजें | కార్యాలయాన్ని కనుగొనండి |
| `home.finding` | Finding the office… | दफ़्तर खोजा जा रहा है… | కార్యాలయాన్ని వెతుకుతున్నాం… |
| `home.privacy` | What you type here is used once to suggest an office and is not stored. | आप यहाँ जो लिखते हैं, वह एक बार दफ़्तर सुझाने के लिए इस्तेमाल होता है और रखा नहीं जाता। | మీరు ఇక్కడ టైప్ చేసింది కార్యాలయాన్ని సూచించడానికి ఒక్కసారి మాత్రమే వాడబడుతుంది, దాచబడదు. |
| `home.fileWith` | Write to | इन्हें लिखें | వీరికి రాయండి |
| `home.others` | It could also be | यह भी हो सकता है | ఇది కూడా కావచ్చు |
| `home.write` | Write my application | मेरा आवेदन लिखें | నా దరఖాస్తు రాయండి |
| `home.writeTo` | Write to {name} | {name} को लिखें | {name} కు రాయండి |
| `home.writeState` | Write my application to the State PIO | राज्य के लोक सूचना अधिकारी (State PIO) को आवेदन लिखें | రాష్ట్ర పౌర సమాచార అధికారికి (State PIO) నా దరఖాస్తు రాయండి |
| `home.noMatch` | We could not match an office to that. You can still write the application and type the office yourself. | इसके लिए कोई दफ़्तर नहीं मिला। आप फिर भी आवेदन लिख सकते हैं और दफ़्तर का नाम खुद भर सकते हैं। | దీనికి సరిపోయే కార్యాలయం దొరకలేదు. అయినా మీరు దరఖాస్తు రాసి, కార్యాలయం పేరు మీరే టైప్ చేయవచ్చు. |
| `home.writeAnyway` | Write my application | मेरा आवेदन लिखें | నా దరఖాస్తు రాయండి |
| `home.empty` | Describe the problem first. | पहले समस्या बताइए। | ముందుగా సమస్యను చెప్పండి. |
| `home.ministry` | Under {ministry} | {ministry} के अधीन | {ministry} కింద |
| `home.factsHeading` | The right to information, in four lines | सूचना का अधिकार, चार पंक्तियों में | సమాచార హక్కు, నాలుగు వాక్యాల్లో |
| `home.fact.right` | Every citizen can ask a public authority for the records, files, letters and orders it holds. | हर नागरिक किसी भी लोक प्राधिकरण से उसके पास रखे रिकॉर्ड, फ़ाइलें, पत्र और आदेश माँग सकता है। | ప్రతి పౌరుడూ ఏ ప్రభుత్వ సంస్థనైనా దాని వద్ద ఉన్న రికార్డులు, ఫైళ్ళు, లేఖలు, ఉత్తర్వులు అడగవచ్చు. |
| `home.fact.fee` | The fee for a Central Government office is 10 rupees. If you are below the poverty line, there is no fee. | केंद्र सरकार के दफ़्तर के लिए शुल्क 10 रुपये है। अगर आप गरीबी रेखा से नीचे (BPL) हैं, तो कोई शुल्क नहीं। | కేంద్ర ప్రభుత్వ కార్యాలయానికి రుసుము 10 రూపాయలు. మీరు దారిద్ర్య రేఖకు దిగువన (BPL) ఉంటే, రుసుము లేదు. |
| `home.fact.feeRule` | RTI Rules, 2012, rule 3 | RTI नियम, 2012, नियम 3 | RTI నియమాలు, 2012, నియమం 3 |
| `home.fact.time` | The office must reply within 30 days, or within 48 hours if the information concerns someone's life or liberty. | दफ़्तर को 30 दिन में जवाब देना होता है, या 48 घंटे में अगर जानकारी किसी के जीवन या स्वतंत्रता से जुड़ी हो। | కార్యాలయం 30 రోజుల్లో జవాబు ఇవ్వాలి, సమాచారం ఎవరి ప్రాణానికి లేదా స్వేచ్ఛకు సంబంధించినదైతే 48 గంటల్లో. |
| `home.fact.appeal` | No reply, or a refusal you think is wrong: file a first appeal within 30 days. | जवाब न मिले, या इनकार आपको गलत लगे: 30 दिन के अंदर प्रथम अपील करें। | జవాబు రాకపోతే, లేదా తిరస్కరణ తప్పని మీకు అనిపిస్తే: 30 రోజుల్లో మొదటి అప్పీల్ వేయండి. |
| `home.startBlank` | Already know the office? | दफ़्तर पहले से पता है? | కార్యాలయం ముందే తెలుసా? |
| `home.startBlankLink` | Start a blank application | खाली आवेदन शुरू करें | ఖాళీ దరఖాస్తు మొదలుపెట్టండి |
| `cite.section` | section {n} | धारा {n} | సెక్షన్ {n} |
| `cite.read` | Read {n} of the Act | अधिनियम की {n} पढ़ें | చట్టంలోని {n} చదవండి |
| `draft.title` | Write your RTI application | अपना RTI आवेदन लिखें | మీ RTI దరఖాస్తు రాయండి |
| `draft.description` | Answer a few questions; the application builds itself as you go and stays on this device. | कुछ सवालों के जवाब दें; आवेदन साथ-साथ बनता जाता है और इसी डिवाइस पर रहता है। | కొన్ని ప్రశ్నలకు జవాబు ఇవ్వండి; దరఖాస్తు దానంతట అదే తయారవుతుంది, ఈ పరికరంలోనే ఉంటుంది. |
| `draft.heading` | Your application | आपका आवेदन | మీ దరఖాస్తు |
| `draft.lede` | Saved on this device as you type. Nothing you write is sent to our server. | लिखते-लिखते इसी डिवाइस पर सहेजा जाता है। आप जो लिखते हैं, वह हमारे सर्वर पर नहीं भेजा जाता। | మీరు టైప్ చేస్తుండగానే ఈ పరికరంలో సేవ్ అవుతుంది. మీరు రాసేది మా సర్వర్‌కు పంపబడదు. |
| `draft.formLabel` | Questions that build the application | आवेदन बनाने वाले सवाल | దరఖాస్తును తయారుచేసే ప్రశ్నలు |
| `draft.part.applicant` | Your details | आपकी जानकारी | మీ వివరాలు |
| `draft.part.authority` | The office | दफ़्तर | కార్యాలయం |
| `draft.part.request` | What you want to know | आप क्या जानना चाहते हैं | మీరు ఏమి తెలుసుకోవాలనుకుంటున్నారు |
| `draft.part.fee` | The fee | शुल्क | రుసుము |
| `draft.name` | Full name | पूरा नाम | పూర్తి పేరు |
| `draft.address` | Postal address | डाक पता | పోస్టల్ చిరునామా |
| `draft.phone` | Phone (optional) | फ़ोन (वैकल्पिक) | ఫోన్ (ఐచ్ఛికం) |
| `draft.email` | Email (optional) | ईमेल (वैकल्पिक) | ఈమెయిల్ (ఐచ్ఛికం) |
| `draft.bpl` | I am below the poverty line | मैं गरीबी रेखा से नीचे (BPL) हूँ | నేను దారిద్ర్య రేఖకు దిగువన (BPL) ఉన్నాను |
| `draft.bplRef` | Certificate reference | प्रमाण-पत्र का संदर्भ | ధృవపత్రం రిఫరెన్స్ |
| `draft.state` | It is a State Government office | यह राज्य सरकार का दफ़्तर है | ఇది రాష్ట్ర ప్రభుత్వ కార్యాలయం |
| `draft.office` | Office | दफ़्तर | కార్యాలయం |
| `draft.officeHint` | As named on rtionline.gov.in, for example Employees Provident Fund Organisation. | जैसा rtionline.gov.in पर लिखा है, जैसे Employees Provident Fund Organisation। | rtionline.gov.in లో ఉన్నట్లే, ఉదాహరణకు Employees Provident Fund Organisation. |
| `draft.ministry` | Ministry or department | मंत्रालय या विभाग | మంత్రిత్వ శాఖ లేదా విభాగం |
| `draft.subject` | Subject | विषय | విషయం |
| `draft.subjectHint` | One line, for example: status of my EPF withdrawal claim. | एक पंक्ति, जैसे: मेरे EPF निकासी दावे की स्थिति। | ఒక వాక్యం, ఉదాహరణకు: నా EPF ఉపసంహరణ క్లెయిమ్ స్థితి. |
| `draft.question` | Question {n} | सवाल {n} | ప్రశ్న {n} |
| `draft.removeQuestion` | Remove question {n} | सवाल {n} हटाएँ | ప్రశ్న {n} తీసివేయండి |
| `draft.addQuestion` | Add a question | सवाल जोड़ें | ప్రశ్న చేర్చండి |
| `draft.periodFrom` | Period from (optional) | अवधि, कब से (वैकल्पिक) | కాలం, ఎప్పటి నుండి (ఐచ్ఛికం) |
| `draft.periodTo` | Period to (optional) | अवधि, कब तक (वैकल्पिक) | కాలం, ఎప్పటి వరకు (ఐచ్ఛికం) |
| `draft.periodFromHint` | For example, 1 April 2025 | जैसे, 1 April 2025 | ఉదాహరణకు, 1 April 2025 |
| `draft.periodToHint` | For example, 31 March 2026 | जैसे, 31 March 2026 | ఉదాహరణకు, 31 March 2026 |
| `draft.format` | How you want the information | जानकारी किस रूप में चाहिए | సమాచారం ఏ రూపంలో కావాలి |
| `draft.format.copy` | Copies | प्रतियाँ | ప్రతులు |
| `draft.format.inspection` | Inspection | निरीक्षण | పరిశీలన |
| `draft.format.electronic` | Electronic form | इलेक्ट्रॉनिक रूप में | ఎలక్ట్రానిక్ రూపంలో |
| `draft.feeMode` | How you pay the fee | शुल्क कैसे देंगे | రుసుము ఎలా చెల్లిస్తారు |
| `draft.fee.ipo` | Indian Postal Order | भारतीय पोस्टल ऑर्डर (IPO) | ఇండియన్ పోస్టల్ ఆర్డర్ (IPO) |
| `draft.fee.dd` | Demand draft | डिमांड ड्राफ़्ट | డిమాండ్ డ్రాఫ్ట్ |
| `draft.fee.online` | Paid online | ऑनलाइन भुगतान किया | ఆన్‌లైన్‌లో చెల్లించారు |
| `draft.feeNone` | No fee: you are below the poverty line. | कोई शुल्क नहीं: आप गरीबी रेखा से नीचे हैं। | రుసుము లేదు: మీరు దారిద్ర్య రేఖకు దిగువన ఉన్నారు. |
| `draft.feeState` | The State's own rules set the fee and how to pay it. | शुल्क और उसे देने का तरीका राज्य के अपने नियम तय करते हैं। | రుసుము, దాన్ని చెల్లించే విధానం రాష్ట్ర సొంత నియమాలు నిర్ణయిస్తాయి. |
| `draft.date` | Date on the application | आवेदन पर तारीख | దరఖాస్తుపై తేదీ |
| `draft.sheetLabel` | The application | आवेदन | దరఖాస్తు |
| `draft.showSheet` | Show the application | आवेदन दिखाएँ | దరఖాస్తు చూపించు |
| `draft.hideSheet` | Hide the application | आवेदन छिपाएँ | దరఖాస్తు దాచు |
| `draft.pdf` | Download PDF | PDF डाउनलोड करें | PDF డౌన్‌లోడ్ చేయండి |
| `draft.pdfMaking` | Making the PDF… | PDF बन रहा है… | PDF తయారవుతోంది… |
| `draft.pdfDone` | PDF downloaded. | PDF डाउनलोड हो गया। | PDF డౌన్‌లోడ్ అయింది. |
| `draft.pdfFailed` | Could not make the PDF. Check your connection and try again. | PDF नहीं बन सका। अपना कनेक्शन जाँचें और फिर से कोशिश करें। | PDF తయారు చేయలేకపోయాం. మీ కనెక్షన్ చూసి మళ్ళీ ప్రయత్నించండి. |
| `draft.cannotSave` | This browser cannot save drafts. | यह ब्राउज़र ड्राफ़्ट सहेज नहीं सकता। | ఈ బ్రౌజర్ డ్రాఫ్ట్‌లను సేవ్ చేయలేదు. |
| `draft.saveFailed` | Could not save. | सहेजा नहीं जा सका। | సేవ్ చేయలేకపోయాం. |
| `draft.stamp` | Ready to file | भेजने के लिए तैयार | పంపడానికి సిద్ధం |
| `draft.stampNote` | Complete. Check it once more, then download the PDF. | पूरा है। एक बार और जाँचें, फिर PDF डाउनलोड करें। | పూర్తయింది. ఒకసారి మళ్ళీ చూసి, తర్వాత PDF డౌన్‌లోడ్ చేయండి. |
| `draft.toFinish` | To finish: {list}. | पूरा करने के लिए: {list}। | పూర్తి చేయడానికి: {list}. |
| `draft.need.name` | your name | आपका नाम | మీ పేరు |
| `draft.need.address` | your address | आपका पता | మీ చిరునామా |
| `draft.need.office` | the office | दफ़्तर | కార్యాలయం |
| `draft.need.subject` | a subject | विषय | ఒక విషయం |
| `draft.need.question` | a question | एक सवाल | ఒక ప్రశ్న |
| `draft.need.warnings` | the notes next to the questions | सवालों के पास लिखी टिप्पणियाँ | ప్రశ్నల పక్కన ఉన్న సూచనలు |
| `draft.saved` | Saved on this device | इस डिवाइस पर सहेजा गया | ఈ పరికరంలో సేవ్ అయింది |
| `draft.next` | When you have sent it, mark it as filed in | भेजने के बाद इसे भेजा हुआ चिह्नित करें: | పంపిన తర్వాత, దాన్ని పంపినట్లు ఇక్కడ గుర్తించండి: |
| `draft.nextLink` | My applications | मेरे आवेदन | నా దరఖాస్తులు |
| `draft.notFound` | That application is not on this device. A new one was started. | वह आवेदन इस डिवाइस पर नहीं है। एक नया आवेदन शुरू किया गया। | ఆ దరఖాస్తు ఈ పరికరంలో లేదు. కొత్తది మొదలుపెట్టాం. |
| `cases.title` | My applications | मेरे आवेदन | నా దరఖాస్తులు |
| `cases.description` | Drafts and filed RTI applications saved on this device. | इस डिवाइस पर सहेजे गए ड्राफ़्ट और भेजे गए RTI आवेदन। | ఈ పరికరంలో సేవ్ అయిన డ్రాఫ్ట్‌లు, పంపిన RTI దరఖాస్తులు. |
| `cases.heading` | My applications | मेरे आवेदन | నా దరఖాస్తులు |
| `cases.lede` | Kept on this device only. Save a backup file to move them to another phone. | सिर्फ़ इसी डिवाइस पर रखे जाते हैं। दूसरे फ़ोन पर ले जाने के लिए बैकअप फ़ाइल सहेजें। | ఈ పరికరంలో మాత్రమే ఉంటాయి. వేరే ఫోన్‌కు మార్చడానికి బ్యాకప్ ఫైల్ సేవ్ చేయండి. |
| `cases.empty` | No applications on this device yet. | इस डिवाइस पर अभी कोई आवेदन नहीं है। | ఈ పరికరంలో ఇంకా దరఖాస్తులు లేవు. |
| `cases.start` | Write an application | आवेदन लिखें | దరఖాస్తు రాయండి |
| `cases.untitled` | Untitled application | बिना शीर्षक का आवेदन | పేరులేని దరఖాస్తు |
| `cases.draft` | Draft | ड्राफ़्ट | డ్రాఫ్ట్ |
| `cases.filedOn` | Filed on {date} | {date} को भेजा गया | {date} న పంపారు |
| `cases.replyDue` | Reply due {date} | जवाब की अंतिम तारीख {date} | జవాబు గడువు {date} |
| `cases.open` | Open {subject} | {subject} खोलें | {subject} తెరవండి |
| `cases.edit` | Edit the draft | ड्राफ़्ट बदलें | డ్రాఫ్ట్ మార్చండి |
| `cases.markFiled` | Mark as filed | भेजा हुआ चिह्नित करें | పంపినట్లు గుర్తించండి |
| `cases.filedDate` | Date you sent it | भेजने की तारीख | మీరు పంపిన తేదీ |
| `cases.filedVia` | How you filed it | आपने कैसे भेजा | మీరు ఎలా పంపారు |
| `cases.via.pio` | Posted or handed to the PIO | डाक से या हाथ से लोक सूचना अधिकारी (PIO) को | పోస్ట్ ద్వారా లేదా నేరుగా పౌర సమాచార అధికారికి (PIO) |
| `cases.via.apio` | Through an Assistant PIO (5 more days) | सहायक लोक सूचना अधिकारी (APIO) के ज़रिए (5 दिन और) | సహాయ పౌర సమాచార అధికారి (APIO) ద్వారా (ఇంకా 5 రోజులు) |
| `cases.via.online` | On rtionline.gov.in | rtionline.gov.in पर | rtionline.gov.in లో |
| `cases.saveFiled` | Save as filed | भेजा हुआ सहेजें | పంపినట్లు సేవ్ చేయండి |
| `cases.cancel` | Cancel | रद्द करें | రద్దు చేయండి |
| `cases.delete` | Delete | मिटाएँ | తొలగించండి |
| `cases.deleteTitle` | Delete this application? | यह आवेदन मिटाएँ? | ఈ దరఖాస్తును తొలగించాలా? |
| `cases.deleteBody` | “{subject}” is kept only on this device. Once deleted it cannot be brought back, unless you have a backup file. | “{subject}” सिर्फ़ इसी डिवाइस पर रखा है। मिटाने के बाद यह वापस नहीं आ सकता, जब तक आपके पास बैकअप फ़ाइल न हो। | “{subject}” ఈ పరికరంలో మాత్రమే ఉంది. తొలగించిన తర్వాత, మీ వద్ద బ్యాకప్ ఫైల్ లేకపోతే, తిరిగి తీసుకురాలేరు. |
| `cases.deleteConfirm` | Delete it | मिटा दें | తొలగించండి |
| `cases.deleted` | Deleted. | मिटा दिया गया। | తొలగించాం. |
| `cases.backupHeading` | Move to another phone | दूसरे फ़ोन पर ले जाएँ | వేరే ఫోన్‌కు మార్చండి |
| `cases.backupLede` | Save a backup file of all your applications, then open it on the other phone. | अपने सभी आवेदनों की बैकअप फ़ाइल सहेजें, फिर उसे दूसरे फ़ोन पर खोलें। | మీ అన్ని దరఖాస్తుల బ్యాకప్ ఫైల్ సేవ్ చేసి, దాన్ని వేరే ఫోన్‌లో తెరవండి. |
| `cases.export` | Save backup file | बैकअप फ़ाइल सहेजें | బ్యాకప్ ఫైల్ సేవ్ చేయండి |
| `cases.exported` | Backup file downloaded. | बैकअप फ़ाइल डाउनलोड हो गई। | బ్యాకప్ ఫైల్ డౌన్‌లోడ్ అయింది. |
| `cases.import` | Restore from a backup file | बैकअप फ़ाइल से वापस लाएँ | బ్యాకప్ ఫైల్ నుండి తిరిగి తీసుకురండి |
| `cases.restored` | Restored {n} saved applications. | {n} सहेजे गए आवेदन वापस लाए गए। | సేవ్ చేసిన {n} దరఖాస్తులు తిరిగి వచ్చాయి. |
| `cases.restoredOne` | Restored 1 saved application. | 1 सहेजा गया आवेदन वापस लाया गया। | సేవ్ చేసిన 1 దరఖాస్తు తిరిగి వచ్చింది. |
| `cases.badFile` | Could not read that file. | वह फ़ाइल पढ़ी नहीं जा सकी। | ఆ ఫైల్‌ను చదవలేకపోయాం. |
| `cases.loading` | Opening your applications… | आपके आवेदन खुल रहे हैं… | మీ దరఖాస్తులు తెరుస్తున్నాం… |
| `case.title` | Application deadlines | आवेदन की समय-सीमाएँ | దరఖాస్తు గడువులు |
| `case.description` | When the reply is due and when you can appeal. | जवाब कब तक आना है और आप कब अपील कर सकते हैं। | జవాబు ఎప్పటిలోగా రావాలి, మీరు ఎప్పుడు అప్పీల్ చేయవచ్చు. |
| `case.missing` | This application is not on this device. It may have been deleted, or saved on another phone. | यह आवेदन इस डिवाइस पर नहीं है। हो सकता है यह मिटा दिया गया हो, या किसी दूसरे फ़ोन पर सहेजा गया हो। | ఈ దరఖాస్తు ఈ పరికరంలో లేదు. అది తొలగించబడి ఉండవచ్చు, లేదా వేరే ఫోన్‌లో సేవ్ అయి ఉండవచ్చు. |
| `case.back` | All applications | सभी आवेदन | అన్ని దరఖాస్తులు |
| `case.to` | To {office} | {office} को | {office} కు |
| `case.filed` | Filed on {date}, {via}. | {date} को भेजा गया, {via}। | {date} న పంపారు, {via}. |
| `case.filedVia.pio` | by post or by hand to the PIO | डाक से या हाथ से लोक सूचना अधिकारी (PIO) को | పోస్ట్ ద్వారా లేదా నేరుగా పౌర సమాచార అధికారికి (PIO) |
| `case.filedVia.apio` | through an Assistant PIO | सहायक लोक सूचना अधिकारी (APIO) के ज़रिए | సహాయ పౌర సమాచార అధికారి (APIO) ద్వారా |
| `case.filedVia.online` | on rtionline.gov.in | rtionline.gov.in पर | rtionline.gov.in లో |
| `case.calendarLabel` | Reply due date | जवाब की अंतिम तारीख | జవాబు గడువు తేదీ |
| `case.daysLeft` | {n} days left | {n} दिन बाकी | ఇంకా {n} రోజులు |
| `case.dayLeft` | 1 day left | 1 दिन बाकी | ఇంకా 1 రోజు |
| `case.dueToday` | Due today | आज अंतिम दिन | ఈ రోజే గడువు |
| `case.overdue` | {n} days overdue | {n} दिन देर | గడువు దాటి {n} రోజులు |
| `case.overdueOne` | 1 day overdue | 1 दिन देर | గడువు దాటి 1 రోజు |
| `case.replyBy` | Reply due by | जवाब की अंतिम तारीख | జవాబు గడువు |
| `case.appealBy` | First appeal by {date} | प्रथम अपील {date} तक | మొదటి అప్పీల్ {date} లోగా |
| `case.reasons` | Why these dates | ये तारीखें क्यों | ఈ తేదీలు ఎందుకు |
| `case.remind` | Remind me | मुझे याद दिलाएँ | నాకు గుర్తు చేయండి |
| `case.reminding` | Setting the reminder… | रिमाइंडर लगाया जा रहा है… | రిమైండర్ పెడుతున్నాం… |
| `case.reminded` | We will send a reminder on the morning of {date}. | हम {date} की सुबह रिमाइंडर भेजेंगे। | {date} ఉదయం మీకు రిమైండర్ పంపుతాం. |
| `case.remindNote` | Only a push address and the date leave this phone; the reminder's words are chosen on the phone. | इस फ़ोन से सिर्फ़ एक पुश पता और तारीख बाहर जाती है; रिमाइंडर के शब्द फ़ोन पर ही चुने जाते हैं। | ఈ ఫోన్ నుండి ఒక పుష్ చిరునామా, తేదీ మాత్రమే బయటకు వెళ్తాయి; రిమైండర్ మాటలు ఫోన్‌లోనే ఎంచుకోబడతాయి. |
| `case.push.unsupported` | This browser cannot show reminders. Add the date to your calendar instead. | यह ब्राउज़र रिमाइंडर नहीं दिखा सकता। इसके बजाय तारीख अपने कैलेंडर में जोड़ें। | ఈ బ్రౌజర్ రిమైండర్లు చూపించలేదు. బదులుగా తేదీని మీ క్యాలెండర్‌లో చేర్చండి. |
| `case.push.denied` | Notifications are turned off for this site. Turn them on in your browser settings to get a reminder. | इस साइट के लिए सूचनाएँ बंद हैं। रिमाइंडर पाने के लिए ब्राउज़र की सेटिंग में इन्हें चालू करें। | ఈ సైట్‌కు నోటిఫికేషన్లు ఆపివేయబడ్డాయి. రిమైండర్ కావాలంటే బ్రౌజర్ సెట్టింగ్స్‌లో వాటిని ఆన్ చేయండి. |
| `case.push.unset` | Reminders are not switched on for this site yet. Add the date to your calendar instead. | इस साइट पर रिमाइंडर अभी चालू नहीं हैं। इसके बजाय तारीख अपने कैलेंडर में जोड़ें। | ఈ సైట్‌లో రిమైండర్లు ఇంకా ఆన్ కాలేదు. బదులుగా తేదీని మీ క్యాలెండర్‌లో చేర్చండి. |
| `case.push.failed` | The reminder was not set. Try again later. | रिमाइंडर नहीं लगा। बाद में फिर से कोशिश करें। | రిమైండర్ పెట్టలేకపోయాం. తర్వాత మళ్ళీ ప్రయత్నించండి. |
| `case.reply` | Got a reply | जवाब मिल गया | జవాబు వచ్చింది |
| `case.replyDate` | Date of the reply | जवाब की तारीख | జవాబు తేదీ |
| `case.saveReply` | Save reply date | जवाब की तारीख सहेजें | జవాబు తేదీ సేవ్ చేయండి |
| `case.replied` | Reply received on {date}. | {date} को जवाब मिला। | {date} న జవాబు వచ్చింది. |
| `case.appeal` | Write first appeal | प्रथम अपील लिखें | మొదటి అప్పీల్ రాయండి |
| `case.appealLede` | If there was no reply in time, or the reply refused or left out what you asked for. | अगर समय पर जवाब नहीं आया, या जवाब में इनकार किया गया या आपकी माँगी बात छोड़ दी गई। | సమయానికి జవాబు రాకపోతే, లేదా జవాబులో తిరస్కరించినా, మీరు అడిగింది వదిలేసినా. |
| `case.viewDraft` | See the application | आवेदन देखें | దరఖాస్తు చూడండి |
| `appeal.title` | Write a first appeal | प्रथम अपील लिखें | మొదటి అప్పీల్ రాయండి |
| `appeal.description` | A first appeal under section 19(1), built from your application. | धारा 19(1) के तहत प्रथम अपील, आपके आवेदन से बनी। | సెక్షన్ 19(1) కింద మొదటి అప్పీల్, మీ దరఖాస్తు నుండి తయారైనది. |
| `appeal.heading` | First appeal | प्रथम अपील | మొదటి అప్పీల్ |
| `appeal.lede` | Built from your saved application. It goes to the First Appellate Authority of the same office. | आपके सहेजे गए आवेदन से बनी। यह उसी दफ़्तर के प्रथम अपीलीय प्राधिकारी (First Appellate Authority) को जाती है। | మీరు సేవ్ చేసిన దరఖాస్తు నుండి తయారైంది. ఇది అదే కార్యాలయంలోని మొదటి అప్పీలేట్ అధికారికి (First Appellate Authority) వెళ్తుంది. |
| `appeal.part.appellant` | Your details | आपकी जानकारी | మీ వివరాలు |
| `appeal.part.authority` | The office | दफ़्तर | కార్యాలయం |
| `appeal.part.application` | Your application and the reply | आपका आवेदन और जवाब | మీ దరఖాస్తు, వచ్చిన జవాబు |
| `appeal.part.grounds` | Why you are appealing | आप अपील क्यों कर रहे हैं | మీరు ఎందుకు అప్పీల్ చేస్తున్నారు |
| `appeal.authority` | Public authority | लोक प्राधिकरण | ప్రభుత్వ సంస్థ |
| `appeal.appRef` | Application reference (optional) | आवेदन का संदर्भ (वैकल्पिक) | దరఖాస్తు రిఫరెన్స్ (ఐచ్ఛికం) |
| `appeal.replyRef` | Reply reference (optional) | जवाब का संदर्भ (वैकल्पिक) | జవాబు రిఫరెన్స్ (ఐచ్ఛికం) |
| `appeal.grounds` | Grounds | आधार | కారణాలు |
| `appeal.ground.no-reply` | No reply within the time | समय पर कोई जवाब नहीं | గడువులోగా జవాబు రాలేదు |
| `appeal.ground.incomplete` | The reply left out what I asked for | जवाब में मेरी माँगी बात छोड़ दी गई | నేను అడిగింది జవాబులో వదిలేశారు |
| `appeal.ground.refused` | The information was refused | जानकारी देने से इनकार किया गया | సమాచారం ఇవ్వడానికి నిరాకరించారు |
| `appeal.ground.fee` | I was asked for a wrong fee | मुझसे गलत शुल्क माँगा गया | నన్ను తప్పు రుసుము అడిగారు |
| `appeal.refusedUnder` | Section the reply cited | जवाब में बताई गई धारा | జవాబులో పేర్కొన్న సెక్షన్ |
| `appeal.refusedUnderHint` | As written in the reply, for example 8(1)(j). | जैसा जवाब में लिखा है, जैसे 8(1)(j)। | జవాబులో రాసినట్లే, ఉదాహరణకు 8(1)(j). |
| `appeal.chooseSection` | Choose the section | धारा चुनें | సెక్షన్ ఎంచుకోండి |
| `appeal.needSection` | Choose the section the reply cited. | जवाब में बताई गई धारा चुनें। | జవాబులో పేర్కొన్న సెక్షన్ ఎంచుకోండి. |
| `appeal.need.grounds` | a ground | एक आधार | ఒక కారణం |
| `appeal.need.office` | the office | दफ़्तर | కార్యాలయం |
| `appeal.need.late` | why it is late | देर क्यों हुई | ఆలస్యానికి కారణం |
| `appeal.details` | In your own words (optional) | अपने शब्दों में (वैकल्पिक) | మీ మాటల్లో (ఐచ్ఛికం) |
| `appeal.late` | Why the appeal is late | अपील में देर क्यों हुई | అప్పీల్ ఎందుకు ఆలస్యమైంది |
| `appeal.lateHint` | The thirty days ended on {date}. The officer can still admit it for sufficient cause. | तीस दिन {date} को पूरे हो गए। पर्याप्त कारण होने पर अधिकारी इसे फिर भी स्वीकार कर सकते हैं। | ముప్పై రోజులు {date} న ముగిశాయి. తగిన కారణం ఉంటే అధికారి అయినా దాన్ని స్వీకరించవచ్చు. |
| `appeal.date` | Date on the appeal | अपील पर तारीख | అప్పీల్‌పై తేదీ |
| `appeal.pdfName` | rti-first-appeal.pdf | rti-first-appeal.pdf | rti-first-appeal.pdf |
| `act.title` | The Right to Information Act, 2005 | सूचना का अधिकार अधिनियम, 2005 | సమాచార హక్కు చట్టం, 2005 |
| `act.description` | Read the RTI Act section by section, with the official citation for each part. | RTI अधिनियम धारा-दर-धारा पढ़ें, हर हिस्से के आधिकारिक हवाले के साथ। अधिनियम का पाठ अंग्रेज़ी में है। | RTI చట్టాన్ని సెక్షన్ వారీగా, ప్రతి భాగానికి అధికారిక ఉల్లేఖనతో చదవండి. చట్టం పాఠం ఇంగ్లీషులో ఉంది. |
| `act.heading` | The Right to Information Act, 2005 | सूचना का अधिकार अधिनियम, 2005 | సమాచార హక్కు చట్టం, 2005 |
| `act.lede` | The text as on 18 November 2025, from the Department of Personnel and Training's official PDF. | 18 नवंबर 2025 तक का पाठ, कार्मिक और प्रशिक्षण विभाग (DoPT) के आधिकारिक PDF से। पाठ अंग्रेज़ी में है। | 18 నవంబర్ 2025 నాటి పాఠం, సిబ్బంది మరియు శిక్షణ విభాగం (DoPT) అధికారిక PDF నుండి. పాఠం ఇంగ్లీషులో ఉంది. |
| `act.source` | Official text (PDF, DoPT) | आधिकारिक पाठ (PDF, DoPT) | అధికారిక పాఠం (PDF, DoPT) |
| `act.section` | Section {n} | धारा {n} | సెక్షన్ {n} |
| `act.back` | All sections | सभी धाराएँ | అన్ని సెక్షన్లు |
| `act.prev` | Previous: {id} | पिछली: {id} | మునుపటిది: {id} |
| `act.next` | Next: {id} | अगली: {id} | తర్వాతది: {id} |
| `act.notes` | Notes in the official text | आधिकारिक पाठ में टिप्पणियाँ | అధికారిక పాఠంలోని గమనికలు |
| `act.cite` | Cite as | हवाला | ఉల్లేఖన |
| `act.sourceLabel` | Source: | स्रोत: | మూలం: |
| `act.asOn` | as on 18 November 2025. | 18 नवंबर 2025 तक। | 18 నవంబర్ 2025 నాటికి. |
| `act.search` | Search the Act | अधिनियम में खोजें | చట్టంలో వెతకండి |
| `act.searchHint` | In your own words, for example “time limit to reply”. | अपने शब्दों में, जैसे “जवाब देने की समय सीमा”। | మీ మాటల్లో, ఉదాహరణకు “జవాబు ఇవ్వడానికి గడువు”. |
| `act.searchButton` | Search | खोजें | వెతకండి |
| `act.results` | Parts of the Act that may answer “{q}” | अधिनियम के वे हिस्से जो “{q}” का जवाब दे सकते हैं | “{q}” కు జవాబు కావచ్చు అనిపించే చట్టంలోని భాగాలు |
| `act.noResults` | Nothing in the Act matched those words. Try other words, or read the sections below. | इन शब्दों से अधिनियम में कुछ नहीं मिला। दूसरे शब्द आज़माएँ, या नीचे धाराएँ पढ़ें। | ఈ పదాలతో చట్టంలో ఏదీ దొరకలేదు. వేరే పదాలు ప్రయత్నించండి, లేదా కింది సెక్షన్లు చదవండి. |
| `search.keywordOnly` | Matched by words only ({reason}). | केवल शब्दों से मिलान ({reason})। | పదాల ద్వారా మాత్రమే సరిపోల్చబడింది ({reason}). |
| `about.title` | About RTI Saathi | RTI साथी के बारे में | RTI సాథీ గురించి |
| `about.description` | What RTI Saathi is, where its data comes from and what stays on your device. | RTI साथी क्या है, इसका डेटा कहाँ से आता है और क्या आपके डिवाइस पर रहता है। | RTI సాథీ అంటే ఏమిటి, దాని సమాచారం ఎక్కడి నుండి వస్తుంది, మీ పరికరంలో ఏమి ఉంటుంది. |
| `about.heading` | About RTI Saathi | RTI साथी के बारे में | RTI సాథీ గురించి |
| `about.what` | RTI Saathi helps you write an application under the Right to Information Act, 2005, make it into a PDF on your phone, and keep track of when the reply and the first appeal are due. | RTI साथी सूचना का अधिकार अधिनियम, 2005 के तहत आवेदन लिखने, अपने फ़ोन पर उसका PDF बनाने, और जवाब व प्रथम अपील की तारीखों पर नज़र रखने में आपकी मदद करता है। | సమాచార హక్కు చట్టం, 2005 కింద దరఖాస్తు రాయడానికి, మీ ఫోన్‌లోనే దాని PDF తయారు చేయడానికి, జవాబు, మొదటి అప్పీల్ గడువులను గమనించడానికి RTI సాథీ సహాయం చేస్తుంది. |
| `about.notOfficialHeading` | Not official, not legal advice | सरकारी नहीं, कानूनी सलाह नहीं | అధికారికం కాదు, న్యాయ సలహా కాదు |
| `about.notOfficial` | This is not a Government of India site and is not connected with any government office. The application uses fixed wording and the section numbers of the Act. It is not legal advice: read it before you send it, and ask a lawyer or an RTI volunteer if your case is complicated. | यह भारत सरकार की साइट नहीं है और किसी सरकारी दफ़्तर से जुड़ी नहीं है। आवेदन में तय शब्द और अधिनियम की धारा संख्याएँ इस्तेमाल होती हैं। यह कानूनी सलाह नहीं है: भेजने से पहले इसे पढ़ें, और मामला उलझा हो तो किसी वकील या RTI कार्यकर्ता से पूछें। | ఇది భారత ప్రభుత్వ సైట్ కాదు, ఏ ప్రభుత్వ కార్యాలయంతోనూ సంబంధం లేదు. దరఖాస్తులో స్థిరమైన పదాలు, చట్టంలోని సెక్షన్ సంఖ్యలు వాడతాం. ఇది న్యాయ సలహా కాదు: పంపే ముందు చదవండి, మీ విషయం క్లిష్టంగా ఉంటే న్యాయవాదిని లేదా RTI కార్యకర్తను అడగండి. |
| `about.dataHeading` | Where the data comes from | डेटा कहाँ से आता है | సమాచారం ఎక్కడి నుండి వస్తుంది |
| `about.dataAct` | The text of the Act: the Department of Personnel and Training's PDF of the Right to Information Act, 2005 (amended), as on 18 November 2025. | अधिनियम का पाठ: कार्मिक और प्रशिक्षण विभाग का सूचना का अधिकार अधिनियम, 2005 (संशोधित) का PDF, 18 नवंबर 2025 तक। | చట్టం పాఠం: సిబ్బంది మరియు శిక్షణ విభాగం ప్రచురించిన సమాచార హక్కు చట్టం, 2005 (సవరించినది) PDF, 18 నవంబర్ 2025 నాటిది. |
| `about.dataAuthorities` | The list of public authorities: rtionline.gov.in. Source: RTI Online, Department of Personnel and Training, Government of India. | लोक प्राधिकरणों की सूची: rtionline.gov.in। स्रोत: RTI Online, कार्मिक और प्रशिक्षण विभाग, भारत सरकार। | ప్రభుత్వ సంస్థల జాబితా: rtionline.gov.in. మూలం: RTI Online, సిబ్బంది మరియు శిక్షణ విభాగం, భారత ప్రభుత్వం. |
| `about.dataFonts` | Fonts: Noto Sans, Noto Sans Devanagari, Noto Sans Telugu, Noto Serif and Bricolage Grotesque, under the SIL Open Font License. | फ़ॉन्ट: Noto Sans, Noto Sans Devanagari, Noto Sans Telugu, Noto Serif और Bricolage Grotesque, SIL Open Font License के तहत। | ఫాంట్లు: Noto Sans, Noto Sans Devanagari, Noto Sans Telugu, Noto Serif, Bricolage Grotesque, SIL Open Font License కింద. |
| `about.privacyHeading` | Your privacy | आपकी निजता | మీ గోప్యత |
| `about.privacyDevice` | Your applications stay on this device. They are saved in the browser and the PDF is made on the phone; none of it is sent to our server. | आपके आवेदन इसी डिवाइस पर रहते हैं। वे ब्राउज़र में सहेजे जाते हैं और PDF फ़ोन पर ही बनता है; इनमें से कुछ भी हमारे सर्वर पर नहीं भेजा जाता। | మీ దరఖాస్తులు ఈ పరికరంలోనే ఉంటాయి. అవి బ్రౌజర్‌లో సేవ్ అవుతాయి, PDF ఫోన్‌లోనే తయారవుతుంది; వీటిలో ఏదీ మా సర్వర్‌కు పంపబడదు. |
| `about.privacyProblem` | When you describe a problem on the first page, the text is sent once to suggest an office, and is not stored. | जब आप पहले पेज पर समस्या बताते हैं, तो वह लिखा हुआ एक बार दफ़्तर सुझाने के लिए भेजा जाता है, और रखा नहीं जाता। | మొదటి పేజీలో మీరు సమస్యను చెప్పినప్పుడు, ఆ పాఠం కార్యాలయాన్ని సూచించడానికి ఒక్కసారి పంపబడుతుంది, దాచబడదు. |
| `about.privacyPush` | If you ask for a reminder, the server keeps only a push address for this browser and the time to send it. It never sees your name or what you asked. | अगर आप रिमाइंडर माँगते हैं, तो सर्वर सिर्फ़ इस ब्राउज़र का पुश पता और भेजने का समय रखता है। उसे आपका नाम या आपका सवाल कभी नहीं दिखता। | మీరు రిమైండర్ అడిగితే, సర్వర్ ఈ బ్రౌజర్ పుష్ చిరునామా, పంపాల్సిన సమయం మాత్రమే ఉంచుతుంది. మీ పేరు గానీ, మీరు అడిగింది గానీ దానికి ఎప్పుడూ కనిపించవు. |
| `about.privacyVoice` | If you use Speak, the recording is sent once to Cloudflare Workers AI to be written down. Neither the recording nor the words are stored. | अगर आप ‘बोलें’ इस्तेमाल करते हैं, तो रिकॉर्डिंग एक बार Cloudflare Workers AI को लिखने के लिए भेजी जाती है। न रिकॉर्डिंग रखी जाती है, न शब्द। | మీరు ‘మాట్లాడండి’ వాడితే, రికార్డింగ్ రాయడానికి ఒక్కసారి Cloudflare Workers AI కి పంపబడుతుంది. రికార్డింగ్ గానీ, మాటలు గానీ దాచబడవు. |
| `about.contactHeading` | Contact | संपर्क | సంప్రదించండి |
| `about.contact` | Report a problem or suggest a change on | कोई समस्या बताएँ या बदलाव सुझाएँ: | సమస్యను తెలియజేయండి లేదా మార్పు సూచించండి: |
| `about.repo` | the project's GitHub page | प्रोजेक्ट का GitHub पेज | ప్రాజెక్ట్ GitHub పేజీ |
| `notFound.title` | Page not found | पेज नहीं मिला | పేజీ కనబడలేదు |
| `notFound.heading` | This page is not in the file | यह पेज फ़ाइल में नहीं है | ఈ పేజీ ఫైల్‌లో లేదు |
| `notFound.body` | The address may be mistyped, or the page has moved. | पता गलत लिखा हो सकता है, या पेज कहीं और चला गया है। | చిరునామా తప్పుగా టైప్ అయి ఉండవచ్చు, లేదా పేజీ మారి ఉండవచ్చు. |
| `notFound.home` | Go to the first page | पहले पेज पर जाएँ | మొదటి పేజీకి వెళ్ళండి |
| `error.title` | Something went wrong | कुछ गड़बड़ हो गई | ఏదో తప్పు జరిగింది |
| `error.body` | The page could not be shown. Try again in a moment. | पेज नहीं दिखाया जा सका। थोड़ी देर में फिर से कोशिश करें। | పేజీని చూపించలేకపోయాం. కాసేపటి తర్వాత మళ్ళీ ప్రయత్నించండి. |
| `lib.question` | Question {n} {text} | सवाल {n}: {text} | ప్రశ్న {n}: {text} |
| `lib.why` | asks "why". The Act gives access to records, not explanations. Ask for the file notings, letters or orders that record the decision. | इसमें “क्यों” पूछा गया है। अधिनियम रिकॉर्ड देखने का अधिकार देता है, सफ़ाई माँगने का नहीं। फ़ैसला जिन फ़ाइल नोटिंग, पत्रों या आदेशों में दर्ज है, वे माँगें। | ఇందులో “ఎందుకు” అని అడిగారు. చట్టం రికార్డులు చూసే హక్కు ఇస్తుంది, వివరణలు కాదు. నిర్ణయాన్ని నమోదు చేసిన ఫైల్ నోటింగ్‌లు, లేఖలు లేదా ఉత్తర్వులు అడగండి. |
| `lib.whenWill` | asks "when will". Ask for the current status and the file notings on it. | इसमें “कब होगा” पूछा गया है। इसके बजाय मौजूदा स्थिति और उस पर फ़ाइल नोटिंग माँगें। | ఇందులో “ఎప్పుడు” అని అడిగారు. బదులుగా ప్రస్తుత స్థితి, దానిపై ఉన్న ఫైల్ నోటింగ్‌లు అడగండి. |
| `lib.actionAgainst` | asks for action against someone. Ask for copies of any action taken report or order instead. | इसमें किसी के खिलाफ़ कार्रवाई माँगी गई है। इसके बजाय की गई कार्रवाई की रिपोर्ट या आदेश की प्रतियाँ माँगें। | ఇందులో ఎవరిపైనో చర్య అడిగారు. బదులుగా తీసుకున్న చర్య నివేదిక లేదా ఉత్తర్వు ప్రతులు అడగండి. |
| `lib.words` | The application has more than 500 words. Rule 3 says it should ordinarily not contain more than five hundred words; shorten the questions. | आवेदन 500 शब्दों से लंबा है। नियम 3 के अनुसार इसमें आम तौर पर पाँच सौ से ज़्यादा शब्द नहीं होने चाहिए; सवाल छोटे करें। | దరఖాస్తులో 500 కంటే ఎక్కువ పదాలు ఉన్నాయి. నియమం 3 ప్రకారం సాధారణంగా ఐదు వందల పదాలకు మించకూడదు; ప్రశ్నలను చిన్నవి చేయండి. |
| `lib.noQuestions` | Add at least one question. | कम से कम एक सवाल जोड़ें। | కనీసం ఒక ప్రశ్న చేర్చండి. |
| `lib.bplNoRef` | Add the reference of your below poverty line certificate and attach a copy, or the fee will be charged. | अपने गरीबी रेखा से नीचे (BPL) प्रमाण-पत्र का संदर्भ जोड़ें और उसकी प्रति लगाएँ, नहीं तो शुल्क लिया जाएगा। | మీ దారిద్ర్య రేఖ దిగువ (BPL) ధృవపత్రం రిఫరెన్స్ చేర్చి, దాని ప్రతిని జత చేయండి, లేకపోతే రుసుము వసూలు చేస్తారు. |
| `lib.bplMismatch` | Fee mode is below poverty line, but the applicant is not marked as below poverty line. | शुल्क का तरीका गरीबी रेखा से नीचे (BPL) चुना है, पर आवेदक को BPL चिह्नित नहीं किया गया है। | రుసుము విధానం దారిద్ర్య రేఖ దిగువ (BPL) అని ఉంది, కానీ దరఖాస్తుదారు BPL అని గుర్తించబడలేదు. |
| `lib.state` | This goes to the State Public Information Officer. The central RTI Rules, 2012 do not apply; the State's own rules set the fee and how to pay it. | यह राज्य लोक सूचना अधिकारी (State PIO) को जाता है। केंद्र के RTI नियम, 2012 लागू नहीं होते; शुल्क और उसे देने का तरीका राज्य के अपने नियम तय करते हैं। | ఇది రాష్ట్ర పౌర సమాచార అధికారికి (State PIO) వెళ్తుంది. కేంద్ర RTI నియమాలు, 2012 వర్తించవు; రుసుము, దాన్ని చెల్లించే విధానం రాష్ట్ర సొంత నియమాలు నిర్ణయిస్తాయి. |
| `lib.noGrounds` | Pick at least one ground for the appeal. | अपील के लिए कम से कम एक आधार चुनें। | అప్పీల్‌కు కనీసం ఒక కారణం ఎంచుకోండి. |
| `lib.noReplyWithReply` | You entered a reply date and also chose “no reply within the time”. Check which is right. | आपने जवाब की तारीख भरी है और “समय पर कोई जवाब नहीं” भी चुना है। देखें कि कौन-सा सही है। | మీరు జవాబు తేదీ నమోదు చేశారు, “గడువులోగా జవాబు రాలేదు” అని కూడా ఎంచుకున్నారు. ఏది సరైనదో చూడండి. |
| `lib.stateMatter` | This is usually a State Government matter; file with the State's PIO, not on rtionline. | यह आम तौर पर राज्य सरकार का मामला होता है; राज्य के लोक सूचना अधिकारी (PIO) को भेजें, rtionline पर नहीं। | ఇది సాధారణంగా రాష్ట్ర ప్రభుత్వ విషయం; rtionline లో కాకుండా రాష్ట్ర పౌర సమాచార అధికారికి (PIO) పంపండి. |
| `lib.counting` | Counted from the day after filing, in calendar days, India time. | भेजने के अगले दिन से, कैलेंडर के दिनों में, भारतीय समय के अनुसार गिना गया। | పంపిన మరుసటి రోజు నుండి, క్యాలెండర్ రోజుల్లో, భారత కాలమానం ప్రకారం లెక్కించాం. |
| `lib.status.waiting` | Waiting for a reply | जवाब का इंतज़ार | జవాబు కోసం ఎదురుచూస్తున్నాం |
| `lib.status.overdue` | Reply overdue. No decision in time is a refusal (section 7(2)); you can file a first appeal | जवाब में देर हो गई। समय पर फ़ैसला न होना इनकार माना जाता है (धारा 7(2)); आप प्रथम अपील कर सकते हैं | జవాబు గడువు దాటింది. సమయానికి నిర్ణయం లేకపోవడం తిరస్కరణే (సెక్షన్ 7(2)); మీరు మొదటి అప్పీల్ వేయవచ్చు |
| `lib.status.open` | You can file a first appeal | आप प्रथम अपील कर सकते हैं | మీరు మొదటి అప్పీల్ వేయవచ్చు |
| `lib.status.closed` | Appeal window closed (late appeal possible with sufficient cause — s19(1) proviso) | अपील का समय खत्म (पर्याप्त कारण होने पर देर से अपील हो सकती है — धारा 19(1) का परंतुक) | అప్పీల్ గడువు ముగిసింది (తగిన కారణం ఉంటే ఆలస్యంగా అప్పీల్ వేయవచ్చు — సెక్షన్ 19(1) నిబంధన) |
