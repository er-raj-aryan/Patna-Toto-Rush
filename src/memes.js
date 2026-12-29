// Original Bhojpuri one-liners: [face, Bhojpuri, English meaning]
const MEMES = {
  pickup: [
    ['😄', 'आवऽ आवऽ, जगह बहुते बा!', 'Come on in, there is loads of room'],
    ['🤏', 'तनी खिसक के बइठऽ हो!', 'Shift over a little'],
    ['😎', 'एगो अउर सवारी, कमाई भारी!', 'One more rider, big earnings'],
  ],
  full: [['😵', 'बस करऽ भइया, ई टोटो ह, रेल ना!', 'Stop, this is a Toto, not a train']],
  drop: [
    ['🤑', 'पइसा आ गइल, मन हरसा गइल!', 'Money is in, heart is happy'],
    ['🕺', 'आज त पनीर बनी घरे!', 'Paneer at home tonight'],
  ],
  cow: [['🐄', 'गइया कहलस: पहिले हम!', 'The cow says: me first']],
  auto: [['😤', 'अरे देख के चलावऽ हो!', 'Watch how you drive']],
  challan: [['👮', 'चालान कट गइल बबुआ!', 'You just got a ticket']],
  wave: [['🫡', 'जा जा, आज छोड़ देनी!', 'Go on, you are let off today']],
  boost: [['🔥', 'लिट्टी खा के टोटो उड़ गइल!', 'One litti and the Toto is flying']],
  tilt: [['😱', 'अरे अरे! पलट जाई हो!', 'Whoa, it is going to tip']],
  flip: [['🙃', 'हो गइल खेला!', 'Well, that is that']],
};

const last = {};
export function meme(kind) {
  const list = MEMES[kind];
  last[kind] = ((last[kind] ?? -1) + 1) % list.length;
  return list[last[kind]];
}
