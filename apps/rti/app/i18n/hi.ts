// AI-drafted translation — needs review by a native speaker before release.
// Every string is listed for review in docs/translations-review.md.
// Hindi. Same keys as en.ts (the type below fails if one is missing). RTI,
// PIO and First Appellate Authority stay in English in brackets where people
// know them that way; section numbers stay as digits.
import type { Key } from "./en";

export const hi: Record<Key, string> = {
  "site.name": "RTI साथी",
  "site.description":
    "सूचना का अधिकार (RTI) आवेदन लिखिए, अपने फ़ोन पर उसका PDF बनाइए और हर समय-सीमा पर नज़र रखिए।",
  "nav.label": "मुख्य",
  "nav.write": "लिखें",
  "nav.cases": "मेरे आवेदन",
  "nav.act": "अधिनियम",
  "nav.about": "परिचय",
  skip: "मुख्य सामग्री पर जाएँ",
  "footer.disclaimer": "यह सरकारी साइट नहीं है। यह कानूनी सलाह नहीं है।",
  "footer.about": "RTI साथी के बारे में",
  "lang.label": "भाषा",
  "lang.reviewNote":
    "यह अनुवाद AI की मदद से तैयार किया गया है और अभी एक मूल भाषी इसकी जाँच कर रहे हैं। अगर कुछ ठीक न लगे, तो English चुनें।",
  "lang.englishDraft":
    "आवेदन अंग्रेज़ी में लिखा जाता है, क्योंकि यह अधिकारी के पास जाता है। आप जो लिखते हैं, वह ठीक वैसा ही रहता है जैसा आपने लिखा।",
  "lang.englishAppeal":
    "अपील अंग्रेज़ी में लिखी जाती है, क्योंकि यह अधिकारी के पास जाती है। आप जो लिखते हैं, वह ठीक वैसा ही रहता है जैसा आपने लिखा।",

  "voice.speak": "बोलें",
  "voice.stop": "रोकें",
  "voice.listening": "सुन रहे हैं… 1:00 में से {time}",
  "voice.working": "आपकी बात लिखी जा रही है…",
  "voice.done": "आपकी बात जोड़ दी गई। इसे जाँचें और जो गलत हो उसे बदलें।",
  "voice.nothing": "कुछ सुनाई नहीं दिया। फ़ोन के पास आकर फिर से बोलें।",
  "voice.denied":
    "इस साइट के लिए माइक्रोफ़ोन बंद है। ब्राउज़र की सेटिंग में इसे चालू करें, या लिखकर भरें।",
  "voice.failed": "इसे लिखा नहीं जा सका। फिर से कोशिश करें, या लिखकर भरें।",
  "voice.busy": "अभी बहुत बार कोशिश हो चुकी है। थोड़ी देर रुकें, या लिखकर भरें।",
  "voice.resting": "आज के लिए आवाज़ की सुविधा आराम कर रही है। कृपया लिखकर भरें।",
  "voice.privacy":
    "आपकी रिकॉर्डिंग एक बार लिखने के लिए भेजी जाती है, और रखी नहीं जाती।",
  "noscript.device":
    "यह पेज आपके आवेदन इसी डिवाइस पर रखता है, जिसके लिए JavaScript चाहिए। आगे बढ़ने के लिए इसे चालू करें; आप जो लिखते हैं वह हमारे सर्वर पर नहीं भेजा जाता।",

  "home.title": "RTI साथी: सरकार से जानकारी माँगें",
  "home.heading": "आपको सरकार से क्या चाहिए?",
  "home.lede":
    "अपनी समस्या बताइए। हम बताएँगे कि किस दफ़्तर को लिखना है, और सूचना का अधिकार अधिनियम के तहत आवेदन लिखने में मदद करेंगे।",
  "home.problem": "समस्या अपने शब्दों में लिखें",
  "home.problemHint": "जैसे: मेरा EPF निकासी का दावा मार्च से रुका हुआ है।",
  "home.find": "दफ़्तर खोजें",
  "home.finding": "दफ़्तर खोजा जा रहा है…",
  "home.privacy":
    "आप यहाँ जो लिखते हैं, वह एक बार दफ़्तर सुझाने के लिए इस्तेमाल होता है और रखा नहीं जाता।",
  "home.fileWith": "इन्हें लिखें",
  "home.others": "यह भी हो सकता है",
  "home.write": "मेरा आवेदन लिखें",
  "home.writeTo": "{name} को लिखें",
  "home.writeState": "राज्य के लोक सूचना अधिकारी (State PIO) को आवेदन लिखें",
  "home.noMatch":
    "इसके लिए कोई दफ़्तर नहीं मिला। आप फिर भी आवेदन लिख सकते हैं और दफ़्तर का नाम खुद भर सकते हैं।",
  "home.writeAnyway": "मेरा आवेदन लिखें",
  "home.empty": "पहले समस्या बताइए।",
  "home.ministry": "{ministry} के अधीन",
  "home.factsHeading": "सूचना का अधिकार, चार पंक्तियों में",
  "home.fact.right":
    "हर नागरिक किसी भी लोक प्राधिकरण से उसके पास रखे रिकॉर्ड, फ़ाइलें, पत्र और आदेश माँग सकता है।",
  "home.fact.fee":
    "केंद्र सरकार के दफ़्तर के लिए शुल्क 10 रुपये है। अगर आप गरीबी रेखा से नीचे (BPL) हैं, तो कोई शुल्क नहीं।",
  "home.fact.feeRule": "RTI नियम, 2012, नियम 3",
  "home.fact.time":
    "दफ़्तर को 30 दिन में जवाब देना होता है, या 48 घंटे में अगर जानकारी किसी के जीवन या स्वतंत्रता से जुड़ी हो।",
  "home.fact.appeal":
    "जवाब न मिले, या इनकार आपको गलत लगे: 30 दिन के अंदर प्रथम अपील करें।",
  "home.startBlank": "दफ़्तर पहले से पता है?",
  "home.startBlankLink": "खाली आवेदन शुरू करें",

  "cite.section": "धारा {n}",
  "cite.read": "अधिनियम की {n} पढ़ें",

  "draft.title": "अपना RTI आवेदन लिखें",
  "draft.description":
    "कुछ सवालों के जवाब दें; आवेदन साथ-साथ बनता जाता है और इसी डिवाइस पर रहता है।",
  "draft.heading": "आपका आवेदन",
  "draft.lede":
    "लिखते-लिखते इसी डिवाइस पर सहेजा जाता है। आप जो लिखते हैं, वह हमारे सर्वर पर नहीं भेजा जाता।",
  "draft.formLabel": "आवेदन बनाने वाले सवाल",
  "draft.part.applicant": "आपकी जानकारी",
  "draft.part.authority": "दफ़्तर",
  "draft.part.request": "आप क्या जानना चाहते हैं",
  "draft.part.fee": "शुल्क",
  "draft.name": "पूरा नाम",
  "draft.address": "डाक पता",
  "draft.phone": "फ़ोन (वैकल्पिक)",
  "draft.email": "ईमेल (वैकल्पिक)",
  "draft.bpl": "मैं गरीबी रेखा से नीचे (BPL) हूँ",
  "draft.bplRef": "प्रमाण-पत्र का संदर्भ",
  "draft.state": "यह राज्य सरकार का दफ़्तर है",
  "draft.office": "दफ़्तर",
  "draft.officeHint":
    "जैसा rtionline.gov.in पर लिखा है, जैसे Employees Provident Fund Organisation।",
  "draft.ministry": "मंत्रालय या विभाग",
  "draft.subject": "विषय",
  "draft.subjectHint": "एक पंक्ति, जैसे: मेरे EPF निकासी दावे की स्थिति।",
  "draft.question": "सवाल {n}",
  "draft.removeQuestion": "सवाल {n} हटाएँ",
  "draft.addQuestion": "सवाल जोड़ें",
  "draft.periodFrom": "अवधि, कब से (वैकल्पिक)",
  "draft.periodTo": "अवधि, कब तक (वैकल्पिक)",
  "draft.periodFromHint": "जैसे, 1 April 2025",
  "draft.periodToHint": "जैसे, 31 March 2026",
  "draft.format": "जानकारी किस रूप में चाहिए",
  "draft.format.copy": "प्रतियाँ",
  "draft.format.inspection": "निरीक्षण",
  "draft.format.electronic": "इलेक्ट्रॉनिक रूप में",
  "draft.feeMode": "शुल्क कैसे देंगे",
  "draft.fee.ipo": "भारतीय पोस्टल ऑर्डर (IPO)",
  "draft.fee.dd": "डिमांड ड्राफ़्ट",
  "draft.fee.online": "ऑनलाइन भुगतान किया",
  "draft.feeNone": "कोई शुल्क नहीं: आप गरीबी रेखा से नीचे हैं।",
  "draft.feeState": "शुल्क और उसे देने का तरीका राज्य के अपने नियम तय करते हैं।",
  "draft.date": "आवेदन पर तारीख",
  "draft.sheetLabel": "आवेदन",
  "draft.showSheet": "आवेदन दिखाएँ",
  "draft.hideSheet": "आवेदन छिपाएँ",
  "draft.pdf": "PDF डाउनलोड करें",
  "draft.pdfMaking": "PDF बन रहा है…",
  "draft.pdfDone": "PDF डाउनलोड हो गया।",
  "draft.pdfFailed": "PDF नहीं बन सका। अपना कनेक्शन जाँचें और फिर से कोशिश करें।",
  "draft.cannotSave": "यह ब्राउज़र ड्राफ़्ट सहेज नहीं सकता।",
  "draft.saveFailed": "सहेजा नहीं जा सका।",
  "draft.stamp": "भेजने के लिए तैयार",
  "draft.stampNote": "पूरा है। एक बार और जाँचें, फिर PDF डाउनलोड करें।",
  "draft.toFinish": "पूरा करने के लिए: {list}।",
  "draft.need.name": "आपका नाम",
  "draft.need.address": "आपका पता",
  "draft.need.office": "दफ़्तर",
  "draft.need.subject": "विषय",
  "draft.need.question": "एक सवाल",
  "draft.need.warnings": "सवालों के पास लिखी टिप्पणियाँ",
  "draft.saved": "इस डिवाइस पर सहेजा गया",
  "draft.next": "भेजने के बाद इसे भेजा हुआ चिह्नित करें:",
  "draft.nextLink": "मेरे आवेदन",
  "draft.notFound": "वह आवेदन इस डिवाइस पर नहीं है। एक नया आवेदन शुरू किया गया।",

  "cases.title": "मेरे आवेदन",
  "cases.description": "इस डिवाइस पर सहेजे गए ड्राफ़्ट और भेजे गए RTI आवेदन।",
  "cases.heading": "मेरे आवेदन",
  "cases.lede":
    "सिर्फ़ इसी डिवाइस पर रखे जाते हैं। दूसरे फ़ोन पर ले जाने के लिए बैकअप फ़ाइल सहेजें।",
  "cases.empty": "इस डिवाइस पर अभी कोई आवेदन नहीं है।",
  "cases.start": "आवेदन लिखें",
  "cases.untitled": "बिना शीर्षक का आवेदन",
  "cases.draft": "ड्राफ़्ट",
  "cases.filedOn": "{date} को भेजा गया",
  "cases.replyDue": "जवाब की अंतिम तारीख {date}",
  "cases.open": "{subject} खोलें",
  "cases.edit": "ड्राफ़्ट बदलें",
  "cases.markFiled": "भेजा हुआ चिह्नित करें",
  "cases.filedDate": "भेजने की तारीख",
  "cases.filedVia": "आपने कैसे भेजा",
  "cases.via.pio": "डाक से या हाथ से लोक सूचना अधिकारी (PIO) को",
  "cases.via.apio": "सहायक लोक सूचना अधिकारी (APIO) के ज़रिए (5 दिन और)",
  "cases.via.online": "rtionline.gov.in पर",
  "cases.saveFiled": "भेजा हुआ सहेजें",
  "cases.cancel": "रद्द करें",
  "cases.delete": "मिटाएँ",
  "cases.deleteTitle": "यह आवेदन मिटाएँ?",
  "cases.deleteBody":
    "“{subject}” सिर्फ़ इसी डिवाइस पर रखा है। मिटाने के बाद यह वापस नहीं आ सकता, जब तक आपके पास बैकअप फ़ाइल न हो।",
  "cases.deleteConfirm": "मिटा दें",
  "cases.deleted": "मिटा दिया गया।",
  "cases.backupHeading": "दूसरे फ़ोन पर ले जाएँ",
  "cases.backupLede": "अपने सभी आवेदनों की बैकअप फ़ाइल सहेजें, फिर उसे दूसरे फ़ोन पर खोलें।",
  "cases.export": "बैकअप फ़ाइल सहेजें",
  "cases.exported": "बैकअप फ़ाइल डाउनलोड हो गई।",
  "cases.import": "बैकअप फ़ाइल से वापस लाएँ",
  "cases.restored": "{n} सहेजे गए आवेदन वापस लाए गए।",
  "cases.restoredOne": "1 सहेजा गया आवेदन वापस लाया गया।",
  "cases.badFile": "वह फ़ाइल पढ़ी नहीं जा सकी।",
  "cases.loading": "आपके आवेदन खुल रहे हैं…",

  "case.title": "आवेदन की समय-सीमाएँ",
  "case.description": "जवाब कब तक आना है और आप कब अपील कर सकते हैं।",
  "case.missing":
    "यह आवेदन इस डिवाइस पर नहीं है। हो सकता है यह मिटा दिया गया हो, या किसी दूसरे फ़ोन पर सहेजा गया हो।",
  "case.back": "सभी आवेदन",
  "case.to": "{office} को",
  "case.filed": "{date} को भेजा गया, {via}।",
  "case.filedVia.pio": "डाक से या हाथ से लोक सूचना अधिकारी (PIO) को",
  "case.filedVia.apio": "सहायक लोक सूचना अधिकारी (APIO) के ज़रिए",
  "case.filedVia.online": "rtionline.gov.in पर",
  "case.calendarLabel": "जवाब की अंतिम तारीख",
  "case.daysLeft": "{n} दिन बाकी",
  "case.dayLeft": "1 दिन बाकी",
  "case.dueToday": "आज अंतिम दिन",
  "case.overdue": "{n} दिन देर",
  "case.overdueOne": "1 दिन देर",
  "case.replyBy": "जवाब की अंतिम तारीख",
  "case.appealBy": "प्रथम अपील {date} तक",
  "case.reasons": "ये तारीखें क्यों",
  "case.remind": "मुझे याद दिलाएँ",
  "case.reminding": "रिमाइंडर लगाया जा रहा है…",
  "case.reminded": "हम {date} की सुबह रिमाइंडर भेजेंगे।",
  "case.remindNote":
    "इस फ़ोन से सिर्फ़ एक पुश पता और तारीख बाहर जाती है; रिमाइंडर के शब्द फ़ोन पर ही चुने जाते हैं।",
  "case.push.unsupported":
    "यह ब्राउज़र रिमाइंडर नहीं दिखा सकता। इसके बजाय तारीख अपने कैलेंडर में जोड़ें।",
  "case.push.denied":
    "इस साइट के लिए सूचनाएँ बंद हैं। रिमाइंडर पाने के लिए ब्राउज़र की सेटिंग में इन्हें चालू करें।",
  "case.push.unset":
    "इस साइट पर रिमाइंडर अभी चालू नहीं हैं। इसके बजाय तारीख अपने कैलेंडर में जोड़ें।",
  "case.push.failed": "रिमाइंडर नहीं लगा। बाद में फिर से कोशिश करें।",
  "case.reply": "जवाब मिल गया",
  "case.replyDate": "जवाब की तारीख",
  "case.saveReply": "जवाब की तारीख सहेजें",
  "case.replied": "{date} को जवाब मिला।",
  "case.appeal": "प्रथम अपील लिखें",
  "case.appealLede":
    "अगर समय पर जवाब नहीं आया, या जवाब में इनकार किया गया या आपकी माँगी बात छोड़ दी गई।",
  "case.viewDraft": "आवेदन देखें",

  "appeal.title": "प्रथम अपील लिखें",
  "appeal.description": "धारा 19(1) के तहत प्रथम अपील, आपके आवेदन से बनी।",
  "appeal.heading": "प्रथम अपील",
  "appeal.lede":
    "आपके सहेजे गए आवेदन से बनी। यह उसी दफ़्तर के प्रथम अपीलीय प्राधिकारी (First Appellate Authority) को जाती है।",
  "appeal.part.appellant": "आपकी जानकारी",
  "appeal.part.authority": "दफ़्तर",
  "appeal.part.application": "आपका आवेदन और जवाब",
  "appeal.part.grounds": "आप अपील क्यों कर रहे हैं",
  "appeal.authority": "लोक प्राधिकरण",
  "appeal.appRef": "आवेदन का संदर्भ (वैकल्पिक)",
  "appeal.replyRef": "जवाब का संदर्भ (वैकल्पिक)",
  "appeal.grounds": "आधार",
  "appeal.ground.no-reply": "समय पर कोई जवाब नहीं",
  "appeal.ground.incomplete": "जवाब में मेरी माँगी बात छोड़ दी गई",
  "appeal.ground.refused": "जानकारी देने से इनकार किया गया",
  "appeal.ground.fee": "मुझसे गलत शुल्क माँगा गया",
  "appeal.refusedUnder": "जवाब में बताई गई धारा",
  "appeal.refusedUnderHint": "जैसा जवाब में लिखा है, जैसे 8(1)(j)।",
  "appeal.chooseSection": "धारा चुनें",
  "appeal.needSection": "जवाब में बताई गई धारा चुनें।",
  "appeal.need.grounds": "एक आधार",
  "appeal.need.office": "दफ़्तर",
  "appeal.need.late": "देर क्यों हुई",
  "appeal.details": "अपने शब्दों में (वैकल्पिक)",
  "appeal.late": "अपील में देर क्यों हुई",
  "appeal.lateHint":
    "तीस दिन {date} को पूरे हो गए। पर्याप्त कारण होने पर अधिकारी इसे फिर भी स्वीकार कर सकते हैं।",
  "appeal.date": "अपील पर तारीख",
  "appeal.pdfName": "rti-first-appeal.pdf",

  "act.title": "सूचना का अधिकार अधिनियम, 2005",
  "act.description":
    "RTI अधिनियम धारा-दर-धारा पढ़ें, हर हिस्से के आधिकारिक हवाले के साथ। अधिनियम का पाठ अंग्रेज़ी में है।",
  "act.heading": "सूचना का अधिकार अधिनियम, 2005",
  "act.lede":
    "18 नवंबर 2025 तक का पाठ, कार्मिक और प्रशिक्षण विभाग (DoPT) के आधिकारिक PDF से। पाठ अंग्रेज़ी में है।",
  "act.source": "आधिकारिक पाठ (PDF, DoPT)",
  "act.section": "धारा {n}",
  "act.back": "सभी धाराएँ",
  "act.prev": "पिछली: {id}",
  "act.next": "अगली: {id}",
  "act.notes": "आधिकारिक पाठ में टिप्पणियाँ",
  "act.cite": "हवाला",
  "act.sourceLabel": "स्रोत:",
  "act.asOn": "18 नवंबर 2025 तक।",
  "act.search": "अधिनियम में खोजें",
  "act.searchHint": "अपने शब्दों में, जैसे “जवाब देने की समय सीमा”।",
  "act.searchButton": "खोजें",
  "act.results": "अधिनियम के वे हिस्से जो “{q}” का जवाब दे सकते हैं",
  "act.noResults":
    "इन शब्दों से अधिनियम में कुछ नहीं मिला। दूसरे शब्द आज़माएँ, या नीचे धाराएँ पढ़ें।",
  "search.keywordOnly": "केवल शब्दों से मिलान ({reason})।",

  "about.title": "RTI साथी के बारे में",
  "about.description":
    "RTI साथी क्या है, इसका डेटा कहाँ से आता है और क्या आपके डिवाइस पर रहता है।",
  "about.heading": "RTI साथी के बारे में",
  "about.what":
    "RTI साथी सूचना का अधिकार अधिनियम, 2005 के तहत आवेदन लिखने, अपने फ़ोन पर उसका PDF बनाने, और जवाब व प्रथम अपील की तारीखों पर नज़र रखने में आपकी मदद करता है।",
  "about.notOfficialHeading": "सरकारी नहीं, कानूनी सलाह नहीं",
  "about.notOfficial":
    "यह भारत सरकार की साइट नहीं है और किसी सरकारी दफ़्तर से जुड़ी नहीं है। आवेदन में तय शब्द और अधिनियम की धारा संख्याएँ इस्तेमाल होती हैं। यह कानूनी सलाह नहीं है: भेजने से पहले इसे पढ़ें, और मामला उलझा हो तो किसी वकील या RTI कार्यकर्ता से पूछें।",
  "about.dataHeading": "डेटा कहाँ से आता है",
  "about.dataAct":
    "अधिनियम का पाठ: कार्मिक और प्रशिक्षण विभाग का सूचना का अधिकार अधिनियम, 2005 (संशोधित) का PDF, 18 नवंबर 2025 तक।",
  "about.dataAuthorities":
    "लोक प्राधिकरणों की सूची: rtionline.gov.in। स्रोत: RTI Online, कार्मिक और प्रशिक्षण विभाग, भारत सरकार।",
  "about.dataFonts":
    "फ़ॉन्ट: Noto Sans, Noto Sans Devanagari, Noto Sans Telugu, Noto Serif और Bricolage Grotesque, SIL Open Font License के तहत।",
  "about.privacyHeading": "आपकी निजता",
  "about.privacyDevice":
    "आपके आवेदन इसी डिवाइस पर रहते हैं। वे ब्राउज़र में सहेजे जाते हैं और PDF फ़ोन पर ही बनता है; इनमें से कुछ भी हमारे सर्वर पर नहीं भेजा जाता।",
  "about.privacyProblem":
    "जब आप पहले पेज पर समस्या बताते हैं, तो वह लिखा हुआ एक बार दफ़्तर सुझाने के लिए भेजा जाता है, और रखा नहीं जाता।",
  "about.privacyPush":
    "अगर आप रिमाइंडर माँगते हैं, तो सर्वर सिर्फ़ इस ब्राउज़र का पुश पता और भेजने का समय रखता है। उसे आपका नाम या आपका सवाल कभी नहीं दिखता।",
  "about.privacyVoice":
    "अगर आप ‘बोलें’ इस्तेमाल करते हैं, तो रिकॉर्डिंग एक बार Cloudflare Workers AI को लिखने के लिए भेजी जाती है। न रिकॉर्डिंग रखी जाती है, न शब्द।",
  "about.contactHeading": "संपर्क",
  "about.contact": "कोई समस्या बताएँ या बदलाव सुझाएँ:",
  "about.repo": "प्रोजेक्ट का GitHub पेज",

  "notFound.title": "पेज नहीं मिला",
  "notFound.heading": "यह पेज फ़ाइल में नहीं है",
  "notFound.body": "पता गलत लिखा हो सकता है, या पेज कहीं और चला गया है।",
  "notFound.home": "पहले पेज पर जाएँ",
  "error.title": "कुछ गड़बड़ हो गई",
  "error.body": "पेज नहीं दिखाया जा सका। थोड़ी देर में फिर से कोशिश करें।",

  "lib.question": "सवाल {n}: {text}",
  "lib.why":
    "इसमें “क्यों” पूछा गया है। अधिनियम रिकॉर्ड देखने का अधिकार देता है, सफ़ाई माँगने का नहीं। फ़ैसला जिन फ़ाइल नोटिंग, पत्रों या आदेशों में दर्ज है, वे माँगें।",
  "lib.whenWill":
    "इसमें “कब होगा” पूछा गया है। इसके बजाय मौजूदा स्थिति और उस पर फ़ाइल नोटिंग माँगें।",
  "lib.actionAgainst":
    "इसमें किसी के खिलाफ़ कार्रवाई माँगी गई है। इसके बजाय की गई कार्रवाई की रिपोर्ट या आदेश की प्रतियाँ माँगें।",
  "lib.words":
    "आवेदन 500 शब्दों से लंबा है। नियम 3 के अनुसार इसमें आम तौर पर पाँच सौ से ज़्यादा शब्द नहीं होने चाहिए; सवाल छोटे करें।",
  "lib.noQuestions": "कम से कम एक सवाल जोड़ें।",
  "lib.bplNoRef":
    "अपने गरीबी रेखा से नीचे (BPL) प्रमाण-पत्र का संदर्भ जोड़ें और उसकी प्रति लगाएँ, नहीं तो शुल्क लिया जाएगा।",
  "lib.bplMismatch":
    "शुल्क का तरीका गरीबी रेखा से नीचे (BPL) चुना है, पर आवेदक को BPL चिह्नित नहीं किया गया है।",
  "lib.state":
    "यह राज्य लोक सूचना अधिकारी (State PIO) को जाता है। केंद्र के RTI नियम, 2012 लागू नहीं होते; शुल्क और उसे देने का तरीका राज्य के अपने नियम तय करते हैं।",
  "lib.noGrounds": "अपील के लिए कम से कम एक आधार चुनें।",
  "lib.noReplyWithReply":
    "आपने जवाब की तारीख भरी है और “समय पर कोई जवाब नहीं” भी चुना है। देखें कि कौन-सा सही है।",
  "lib.stateMatter":
    "यह आम तौर पर राज्य सरकार का मामला होता है; राज्य के लोक सूचना अधिकारी (PIO) को भेजें, rtionline पर नहीं।",
  "lib.counting":
    "भेजने के अगले दिन से, कैलेंडर के दिनों में, भारतीय समय के अनुसार गिना गया।",
  "lib.status.waiting": "जवाब का इंतज़ार",
  "lib.status.overdue":
    "जवाब में देर हो गई। समय पर फ़ैसला न होना इनकार माना जाता है (धारा 7(2)); आप प्रथम अपील कर सकते हैं",
  "lib.status.open": "आप प्रथम अपील कर सकते हैं",
  "lib.status.closed":
    "अपील का समय खत्म (पर्याप्त कारण होने पर देर से अपील हो सकती है — धारा 19(1) का परंतुक)",
};
