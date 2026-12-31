// Original Bhojpuri lines: [face, Bhojpuri, English meaning]. Add as many as you like.
// Lines are dealt like cards: none repeats until every line of that kind has played.
const F = (face, rows) => rows.map(([line, meaning]) => [face, line, meaning]);

const MEMES = {
  pickup: F('😄', [['आवऽ आवऽ, जगह बहुते बा!', 'Come on in, loads of room'], ['तनी खिसक के बइठऽ हो!', 'Shift over a little'], ['एगो अउर सवारी, कमाई भारी!', 'One more rider, big earnings'], ['बइठऽ चाची, उड़ा के ले चलब!', 'Sit, aunty, I will fly you there'], ['झोरा गोदी में रखऽ भइया!', 'Keep your bag on your lap'], ['खुल्ला पइसा बा नू?', 'You have change, right?']]),
  full: F('😵', [['बस करऽ भइया, ई टोटो ह, रेल ना!', 'This is a Toto, not a train'], ['अब त हवो ना घुसी!', 'Not even air can get in now'], ['छत पर मत चढ़ऽ हो!', 'Do not climb on the roof'], ['टोटो कराहत बा!', 'The Toto is groaning']]),
  drop: F('🤑', [['पइसा आ गइल, मन हरसा गइल!', 'Money is in, heart is happy'], ['आज त पनीर बनी घरे!', 'Paneer at home tonight'], ['राम राम, फेर मिलब!', 'Goodbye, see you again'], ['बोहनी बढ़िया भइल!', 'A fine first sale'], ['जेब गरम, दिमाग ठंडा!', 'Warm pocket, cool head']]),
  cow: F('🐄', [['गइया कहलस: पहिले हम!', 'The cow says: me first'], ['गऊ माता, तनी साइड दीं!', 'Mother cow, please move aside'], ['ई सड़क ह कि गोशाला?', 'Is this a road or a cowshed?']]),
  auto: F('😤', [['अरे देख के चलावऽ हो!', 'Watch how you drive'], ['आँख घरे छोड़ अइलऽ का?', 'Did you leave your eyes at home?'], ['ठोक देलऽ नू!', 'You went and hit it']]),
  autowala: F('🛺', [['बहुत जगह बा, आ जाईं!', 'Plenty of room, hop in'], ['जंक्शन, जंक्शन, एक सीट खाली!', 'Junction, one seat free'], ['टोटो छोड़ीं, ऑटो पकड़ीं!', 'Leave the Toto, take the auto'], ['हार्न मत मारऽ, कान बा हमरो!', 'Stop honking, I have ears'], ['गांधी मैदान दस रुपिया!', 'Gandhi Maidan, ten rupees']]),
  rival: F('😏', [['ई सवारी हमार रहल!', 'That rider was mine'], ['धीरे चलबऽ त भुखले रहबऽ!', 'Drive slow and you go hungry'], ['पीछे-पीछे आवऽ बबुआ!', 'Follow me, kiddo'], ['आज के राजा हम!', 'I am king today']]),
  rangdar: F('🕶️', [['ए टोटो! रंगदारी निकालऽ!', 'Hey Toto, pay up'], ['एह इलाका में टैक्स लागेला!', 'This area has a tax'], ['चाय-पानी के खर्चा दऽ!', 'Pay for my tea'], ['कमाई खूब होता, तनी हमरो!', 'Good earnings, some for me too']]),
  dodged: F('😮‍💨', [['बच गइनी रे बाप!', 'Phew, escaped'], ['रंगदार देखते रह गइल!', 'The goon could only stare']]),
  kinnar: F('🙏', [['खुश रहऽ बेटा, तोहार टोटो ना पलटी!', 'Be happy, your Toto will not tip'], ['दूध नहा, पूत फलऽ, कमाई बढ़े!', 'May you prosper and earn more'], ['भगवान तोहार भला करस!', 'God bless you']]),
  chatter: F('🗣️', [['गंगा जी के हवा, मन तर!', 'Ganga breeze, happy soul'], ['लिट्टी चोखा खइलऽ कि ना?', 'Had litti chokha yet?'], ['जाम में फँसनी त गइल दिन!', 'Stuck in a jam, day gone'], ['साँझ के मरीन ड्राइव, का कहे के!', 'Marine Drive at dusk, wow'], ['मोबाइल बाद में, सड़क पहिले!', 'Road first, phone later'], ['का हाल बा पटना?', 'How are you, Patna?'], ['ठंडा बा, मफलर बान्ह लऽ!', 'It is cold, wear a muffler'], ['खाजा लेत अइहऽ!', 'Bring some khaja']]),
  wave: F('👮', [['जा जा, आज छोड़ देनी!', 'Go, let off today'], ['ठीक बा, निकलऽ!', 'Fine, move along']]),
  challan: F('👮', [['चालान कट गइल बबुआ!', 'You got a ticket'], ['आठ आदमी? थाना चलबऽ?', 'Eight people? Want to visit the station?']]),
  boost: F('🔥', [['लिट्टी खा के टोटो उड़ गइल!', 'One litti and the Toto flies'], ['अब रोक सकऽ त रोकऽ!', 'Stop me if you can']]),
  tilt: F('😱', [['अरे अरे! पलट जाई हो!', 'Whoa, it will tip'], ['सम्हार के भइया!', 'Careful, brother']]),
  flip: F('🙃', [['हो गइल खेला!', 'Well, that is that'], ['टोटो आराम करत बा!', 'The Toto is taking a rest']]),
  rivalbump: F('💥', [['अरे ठोक देलस रे!', 'He rammed me'], ['आँख बा कि बटन?', 'Are those eyes or buttons?'], ['टोटो बा, बम्पर कार ना!', 'It is a Toto, not a bumper car'], ['तोहार लाइसेंस कहाँ बा?', 'Where is your licence?']]),
  nearmiss: F('😅', [['बाल-बाल बचनी!', 'Missed by a hair'], ['का ड्राइवरी बा!', 'What driving'], ['हीरो बनत बाड़ऽ!', 'Acting the hero']]),
  finish: F('🏁', [['दिन पूरा, घरे चलीं!', 'Shift over, home time']]),
};

const bags = {};
let previous = '';
export function meme(kind) {
  if (!bags[kind]?.length) bags[kind] = [...MEMES[kind]].sort(() => Math.random() - 0.5);
  const bag = bags[kind];
  if (bag.length > 1 && bag.at(-1)[1] === previous) bag.unshift(bag.pop());
  const next = bag.pop();
  previous = next[1];
  return next;
}
