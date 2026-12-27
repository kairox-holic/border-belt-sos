/* Border-Belt SOS: offline survival cards (first aid, helplines, hospitals). */
window.DATA = {
  firstAid: [
    {
      icon: '🩸', title: { en: 'Bleeding', hi: 'खून बहना', doi: 'खून वगना' },
      steps: {
        en: ['Press the wound hard with a clean cloth.', 'Keep pressing for 10 minutes.', 'Raise the injured part above the heart.', 'Call 108 or 112.'],
        hi: ['साफ़ कपड़े से घाव पर ज़ोर से दबाएँ।', '10 मिनट तक दबाते रहें।', 'चोट वाले हिस्से को दिल से ऊपर रखें।', '108 या 112 पर कॉल करें।'],
        doi: ['साफ कपड़े कन्नै घाव उपर ज़ोर नाल दबाओ।', '10 मिनट तकर दबाई रक्खो।', 'सट्टे आले हिस्से गी दिल कोलों उपर रक्खो।', '108 जां 112 उपर कॉल करो।'],
      },
    },
    {
      icon: '🦴', title: { en: 'Broken bone', hi: 'टूटी हड्डी', doi: 'टुट्टी हड्डी' },
      steps: {
        en: ['Do not move the broken bone.', 'Support the limb with cloth or a stick.', 'Put a cold cloth on the swelling.', 'Call 108 or 112.'],
        hi: ['टूटी हड्डी को हिलाएँ नहीं।', 'कपड़े या लकड़ी से हिस्से को सहारा दें।', 'सूजन पर ठंडा कपड़ा रखें।', '108 या 112 पर कॉल करें।'],
        doi: ['टुट्टी हड्डी गी हिलाओ नेईं।', 'कपड़े जां सोट्टे कन्नै सहारा द्यो।', 'सूजन उपर ठंडा कपड़ा रक्खो।', '108 जां 112 उपर कॉल करो।'],
      },
    },
    {
      icon: '🔥', title: { en: 'Burns', hi: 'जलना', doi: 'सड़ना' },
      steps: {
        en: ['Cool the burn with clean running water for 10 minutes.', 'Do not put ice, oil or toothpaste.', 'Cover with a clean cloth.', 'Call 108 or 112.'],
        hi: ['जले हिस्से को 10 मिनट तक साफ़ बहते पानी से ठंडा करें।', 'बर्फ़, तेल या टूथपेस्ट न लगाएँ।', 'साफ़ कपड़े से ढकें।', '108 या 112 पर कॉल करें।'],
        doi: ['जले हिस्से गी 10 मिनट तकर साफ वगदे पाणी नाल ठंडा करो।', 'बर्फ, तेल जां टूथपेस्ट नईं लाओ।', 'साफ कपड़े कन्नै ढको।', '108 जां 112 उपर कॉल करो।'],
      },
    },
    {
      icon: '🐍', title: { en: 'Snake bite', hi: 'सर्पदंश', doi: 'सांप दा कट्ट' },
      steps: {
        en: ['Keep the person calm and still.', 'Keep the bitten part below the heart.', 'Do not cut, suck or tie it tight.', 'Go to hospital fast. Call 108.'],
        hi: ['मरीज़ को शांत और स्थिर रखें।', 'काटे हुए हिस्से को दिल से नीचे रखें।', 'चीरा न लगाएँ, मुँह से न चूसें, कसकर न बाँधें।', 'जल्दी अस्पताल जाएँ। 108 पर कॉल करें।'],
        doi: ['मरीज़ गी शांत ते स्थिर रक्खो।', 'कट्टे हुए हिस्से गी दिल कोलों थल्ले रक्खो।', 'चीरा नईं लाओ, मुँह नाल नईं चूसो, कस्स कन्नै नईं बन्नो।', 'छेती अस्पताल जाओ। 108 उपर कॉल करो।'],
      },
    },
    {
      icon: '🫁', title: { en: 'Not breathing (CPR)', hi: 'साँस नहीं (CPR)', doi: 'सांह नेईं (CPR)' },
      steps: {
        en: ['Check if the person responds. Shout for help.', 'Call 112 or 108.', 'Push hard in the centre of the chest 30 times.', 'Give 2 breaths. Repeat until help comes.'],
        hi: ['देखें कि व्यक्ति जवाब देता है या नहीं। मदद के लिए चिल्लाएँ।', '112 या 108 पर कॉल करें।', 'सीने के बीच में 30 बार ज़ोर से दबाएँ।', '2 बार साँस दें। मदद आने तक दोहराएँ।'],
        doi: ['देखो कि बंदा जवाब देआ ऐ जां नेईं। मदद खातिर चिल्लाओ।', '112 जां 108 उपर कॉल करो।', 'छाती दे बिच्कार 30 बारी ज़ोर नाल दबाओ।', '2 बारी सांह द्यो। मदद आने तकर दुहराओ।'],
      },
    },
    {
      icon: '🍽️', title: { en: 'Choking', hi: 'गले में कुछ फँसना', doi: 'गले च किश फस्सना' },
      steps: {
        en: ['Give 5 hard slaps on the back.', 'Give 5 quick pushes on the belly.', 'Repeat until the object comes out.', 'Call 108 if the person cannot breathe.'],
        hi: ['पीठ पर 5 ज़ोरदार थपकियाँ दें।', 'पेट पर 5 बार ऊपर की ओर दबाव दें।', 'चीज़ बाहर आने तक दोहराएँ।', 'साँस न आए तो 108 पर कॉल करें।'],
        doi: ['पिठ्ठ उपर 5 ज़ोरदार थपकी द्यो।', 'पेट उपर 5 बारी उपर गी दबाव द्यो।', 'चीज़ बाहर आने तकर दुहराओ।', 'सांह नईं आवे तां 108 उपर कॉल करो।'],
      },
    },
    {
      icon: '❄️', title: { en: 'Cold / snow exposure', hi: 'ठंड / बर्फ़ लगना', doi: 'ठंड / बर्फ लग्गना' },
      steps: {
        en: ['Move the person to a warm, dry place.', 'Remove wet clothes.', 'Cover with dry blankets or warm cloth.', 'Give a warm sweet drink if awake.'],
        hi: ['व्यक्ति को गर्म, सूखी जगह पर ले जाएँ।', 'गीले कपड़े हटाएँ।', 'सूखे कंबल या गर्म कपड़े से ढकें।', 'होश हो तो गर्म मीठा पेय दें।'],
        doi: ['बंदे गी गर्म ते सुक्की थाह लै जाओ।', 'गिल्ले कपड़े लाहो।', 'सुक्के कंबल जां गर्म कपड़े कन्नै ढको।', 'होश होवे तां गर्म मिट्ठा पाणी द्यो।'],
      },
    },
    {
      icon: '🧱', title: { en: 'Trapped under debris', hi: 'मलबे में फँसे', doi: 'मलबे च फस्से' },
      steps: {
        en: ['Stay calm. Cover your head with your arms.', 'Tap on a pipe or wall so rescuers hear you.', 'Save phone battery. Keep the screen off.', 'Send SOS in this app. It works offline.'],
        hi: ['शांत रहें। सिर को हाथों से ढकें।', 'पाइप या दीवार पर थपथपाएँ ताकि बचाव दल सुने।', 'फ़ोन की बैटरी बचाएँ। स्क्रीन बंद रखें।', 'इस ऐप में SOS भेजें। यह ऑफ़लाइन चलता है।'],
        doi: ['शांत रहो। सिर गी हत्थें कन्नै ढको।', 'पाइप जां कन्नै उपर थपथपाओ तां बचाव दल सुणे।', 'फोन दी बैटरी बचाओ। स्क्रीन बंद रक्खो।', 'इस ऐप च SOS भेजो। एह ऑफ़लाइन चलदा ऐ।'],
      },
    },
  ],
  helplines: [
    { num: '112', icon: '🆘', name: { en: 'All Emergency', hi: 'सभी आपात सेवाएँ', doi: 'सारी आपात सेवाएँ' }, note: { en: 'Police, fire, ambulance', hi: 'पुलिस, दमकल, एम्बुलेंस', doi: 'पुलिस, दमकल, एम्बुलेंस' } },
    { num: '108', icon: '🚑', name: { en: 'Ambulance', hi: 'एम्बुलेंस', doi: 'एम्बुलेंस' }, note: { en: 'Free emergency ambulance', hi: 'मुफ़्त आपात एम्बुलेंस', doi: 'मुफ्त आपात एम्बुलेंस' } },
    { num: '102', icon: '🚑', name: { en: 'Ambulance (Health)', hi: 'एम्बुलेंस (स्वास्थ्य)', doi: 'एम्बुलेंस (सेहत)' }, note: { en: 'Health department ambulance', hi: 'स्वास्थ्य विभाग एम्बुलेंस', doi: 'सेहत विभाग एम्बुलेंस' } },
    { num: '100', icon: '👮', name: { en: 'Police', hi: 'पुलिस', doi: 'पुलिस' }, note: { en: 'Police control room', hi: 'पुलिस कंट्रोल रूम', doi: 'पुलिस कंट्रोल रूम' } },
    { num: '101', icon: '🔥', name: { en: 'Fire & Emergency', hi: 'दमकल और आपात', doi: 'दमकल ते आपात' }, note: { en: 'Fire brigade', hi: 'दमकल विभाग', doi: 'दमकल विभाग' } },
    { num: '1070', icon: '🛟', name: { en: 'Rescue & Relief (J&K)', hi: 'बचाव और राहत (J&K)', doi: 'बचाओ ते राहत (J&K)' }, note: { en: 'Commissioner of Rescue & Relief', hi: 'बचाव और राहत आयुक्त', doi: 'बचाओ ते राहत आयुक्त' } },
    { num: '1098', icon: '🧒', name: { en: 'Child Helpline', hi: 'चाइल्ड हेल्पलाइन', doi: 'चाइल्ड हेल्पलाइन' }, note: { en: 'Help for children', hi: 'बच्चों के लिए मदद', doi: 'बाल्लें खातिर मदद' } },
    { num: '1091', icon: '👩', name: { en: 'Women Helpline', hi: 'महिला हेल्पलाइन', doi: 'महिला हेल्पलाइन' }, note: { en: 'Help for women', hi: 'महिलाओं के लिए मदद', doi: 'तियां खातिर मदद' } },
    { num: '1090', icon: '🕵️', name: { en: 'Crime Stopper', hi: 'क्राइम स्टॉपर', doi: 'क्राइम स्टॉपर' }, note: { en: 'Report crime or danger', hi: 'अपराध या ख़तरे की सूचना', doi: 'जुर्म जां खतरे दी खबर' } },
  ],
  shelterTips: {
    en: ['Go to the nearest Government School building.', 'Panchayat Ghar or Community Hall are safe shelter points.', 'Flood: move to high ground at once.', 'Landslide: move away from hillsides and nullahs.'],
    hi: ['नज़दीकी सरकारी स्कूल की इमारत में जाएँ।', 'पंचायत घर या कम्युनिटी हॉल सुरक्षित शरण स्थल हैं।', 'बाढ़: तुरंत ऊँची जगह पर जाएँ।', 'भूस्खलन: पहाड़ी ढलानों और नालों से दूर जाएँ।'],
    doi: ['नज्दीकी सरकारी स्कूल दी इमारत च जाओ।', 'पंचायत घर जां कम्युनिटी हॉल सुरक्षित शरण थाह न।', 'हड़: झट्ट ऊंची थाह उपर जाओ।', 'धरा खिसकने: पहाड़ी ढलानें ते नालें कोलों दूर जाओ।'],
  },
  districts: [
    {
      id: 'poonch', name: { en: 'Poonch', hi: 'पुंछ', doi: 'पुंछ' },
      places: [
        { icon: '🏥', kind: 'Hospital', phone: '01965220152', name: 'Raja Sukhdev Singh District Hospital, Poonch' },
        { icon: '☎️', kind: 'Health', phone: '01965220111', name: 'Chief Medical Officer, Poonch' },
        { icon: '🚓', kind: 'Police', phone: '01965220258', name: 'Police Control Room, Poonch' },
        { icon: '🔥', kind: 'Fire', phone: '01965220145', name: 'Fire & Emergency Station, Poonch' },
        { icon: '🔥', kind: 'Fire', phone: '01965226158', name: 'Fire & Emergency Station, Mendhar' },
        { icon: '🔥', kind: 'Fire', phone: '01965230060', name: 'Fire & Emergency Station, Surankote' },
      ],
    },
    {
      id: 'rajouri', name: { en: 'Rajouri', hi: 'राजौरी', doi: 'राजौरी' },
      places: [
        { icon: '🏥', kind: 'Hospital', phone: '01962262640', name: 'District Hospital, Kheora, Rajouri (CMO office)' },
        { icon: '🛟', kind: 'Control', phone: '01962295895', name: 'District Emergency Operation Centre, Rajouri' },
        { icon: '🔥', kind: 'Fire', phone: '01962262797', name: 'Fire & Emergency, Rajouri' },
        { icon: '🚓', kind: 'Police', phone: '100', name: 'Police Control Room' },
      ],
    },
    {
      id: 'jammu', name: { en: 'Jammu', hi: 'जम्मू', doi: 'जम्मू' },
      places: [
        { icon: '🏥', kind: 'Hospital', phone: '01912584290', name: 'Government Medical College (GMC), Bakshi Nagar, Jammu' },
        { icon: '🏥', kind: 'Hospital', phone: '01912547639', name: 'SMGS Hospital, Shalamar Road, Jammu' },
        { icon: '☎️', kind: 'Health', phone: '01912577608', name: 'Chief Medical Officer, Jammu' },
        { icon: '🔥', kind: 'Fire', phone: '101', name: 'Fire & Emergency Control Room, Jammu' },
      ],
    },
  ],
};
