/* Sabtou defense: the speech, one entry per slide, one line per step.
 * lines[0] is said while the slide enters; lines[k] after click k.
 * The story (Amina and Karim) is an illustrative example, not a real case.
 * Every figure comes from the submitted thesis and the defense deck.
 */
window.SPEECH = {
  cover: { speaker: "Abdelmounaim", lines: [
    "Good morning, Mister President, and honourable members of the jury. I am Abdelmounaim Gacem, and with Houcine Aitrahmane we present our master's thesis, supervised by Mister Djouabri Abderazzak. Our project is Sabtou: a platform that helps people in Algeria get back what they lost, and return what they found.",
  ] },
  outline: { speaker: "Abdelmounaim", lines: [
    "We will go in six parts: the problem and our solution, the system, the prototype and its results, the market, the business model, and our roadmap.",
  ] },
  problem: { speaker: "Abdelmounaim", lines: [
    "Every day, people lose wallets, phones and papers, and others find them. One story.",
    "At nine in the morning, Amina loses her wallet in Bouira city centre. Her ID card and her bank card are inside.",
    "Forty minutes later, Karim finds it, and posts a photo in a Facebook group.",
    "By six, the post has scrolled away. Amina never saw it.",
    "Every channel works alone: desks keep private registers, posts disappear, word of mouth stays local. Nobody compares the lost reports with the found reports.",
  ] },
  solution: { speaker: "Abdelmounaim", lines: [
    "Sabtou does that comparison. Anyone reports a lost or found object in two minutes, from a phone, and our AI reads the words and the photos, in Arabic, French or English.",
    "So Amina's report and Karim's report meet. The AI sees the same object, the same city, the same day, and a similar photo, and alerts both of them, with the reasons.",
    "And three promises: it is free to report and search, it works on any phone with nothing to install, and contact details stay private until the finder approves.",
  ] },
  how: { speaker: "Abdelmounaim", lines: [
    "Here is the full cycle, on the real screens of our prototype.",
    "One: the owner reports the object: what, where, when, and photos if there are any.",
    "Two: the AI compares it with every found report and suggests the best ones. Here, eighty-four percent, with the reasons: same category, same colour, same place.",
    "Three: the owner claims the object by answering a question that only the real owner can answer.",
    "Four: the finder checks the answer and approves. Only then are contacts shared, for a handover in a public place.",
  ] },
  architecture: { speaker: "Abdelmounaim", lines: [
    "Behind the screens: a website in three languages, a server, one database, and an AI worker in the background.",
    "Follow one report: the server saves it, queues a job, and the AI worker processes it and writes the result back.",
    "The engine turns text and photos into numbers, picks possible matches, and scores each from zero to a hundred: shown from fifty-five, both people alerted from seventy. Two free, pre-trained models: no fee per request.",
  ] },
  innovation: { speaker: "Abdelmounaim", lines: [
    "So what is new? Today, the person who lost something does all the searching. With Sabtou, the system searches for them: all reports, all the time.",
    "The key is meaning. A report in Arabic, one in French and one in English say the same thing, and our model places them in the same spot, so they can be matched.",
    "That gives four things: meaning instead of keywords, three languages in one pool, photos as evidence, and every suggestion explained, with privacy until a verified claim.",
  ] },
  reward: { speaker: "Abdelmounaim", lines: [
    "Why would Karim report? Because of a reward. But if owners chose the amount, an impostor could offer more, and claims would become an auction.",
    "So there is no auction: one fixed amount per category, a thousand dinars for a phone, five hundred for a wallet. Money offers in messages are refused.",
    "The finder decides on evidence, not on the reward: who reported first, and the match score. The reward is paid in hand after the handover, with no commission.",
  ] },
  hotels: { speaker: "Abdelmounaim", lines: [
    "The same engine runs our first business product: Sabtou Hotels. Each hotel keeps a private register, and the AI ranks its items for the staff.",
    "A guest scans the QR poster and fills one form, without an account: the stay, the booking ID number, the item.",
    "The AI searches only that hotel's register, and it also uses the stay dates and the room.",
    "The staff check the booking and the ID, and approve.",
    "The guest collects it free at reception, or pays the courier plus five hundred dinars, in advance by card. A hundred and fifty go to the hotel; the hotel pays nothing.",
  ] },
  prototype: { speaker: "Abdelmounaim", lines: [
    "All of this is built: reports, AI matching and alerts, claims and the reward, payments, moderation, and Sabtou Hotels, in three languages. Here it is in Arabic, right to left.",
    "Behind it: two hundred and eighty-five automated tests, a hundred and thirteen API routes, about forty-three thousand lines of code, and no licence fees, because the stack is open source.",
  ] },
  results: { speaker: "Abdelmounaim", lines: [
    "And we measured it.",
    "Twelve objects, each described in Arabic, French and English: our multilingual model found the right object first in all seventy-two searches. An English-only model found twenty-three.",
    "On a test hotel register of thirty items, the right item came first for twenty-two of twenty-four guest requests, with no false alert. A report is processed in about six-tenths of a second, the server answers in under forty milliseconds, and the whole platform needs one point two gigabytes, with no graphics card. Houcine will now present the market.",
  ] },
  market: { speaker: "Houcine", lines: [
    "Thank you. Algeria has thirty-six point two million internet users.",
    "Almost all subscriptions are mobile, so a website with nothing to install is the right choice. And about three in four Algerians live in cities, where people are close together, which means more matches.",
    "People also mix Arabic, French and English, often in one sentence. Our single multilingual pool fits that exactly.",
    "The platform is open everywhere. We concentrate our promotion in three areas: Bouira, Algiers, and Adrar, with hotels as our first business customers.",
  ] },
  competition: { speaker: "Houcine", lines: [
    "What do people use today? Facebook groups and classified ads, where people still search by hand. Lost-property desks, one by one. Trackers, which must be bought before the loss. And most often, nothing.",
    "One place on this map is empty: a system that searches for you, for any object, with no preparation. That place is Sabtou.",
  ] },
  strategy: { speaker: "Houcine", lines: [
    "Nobody looks for a lost-and-found service until they lose something, so our strategy is to be there at that moment. First, we approach hotels directly, one by one. We grow public reports. We start in our three areas. We are visible when people search after a loss. And every returned object becomes our best advertisement.",
    "So we launch with two channels: the public platform, open everywhere, and Sabtou Hotels. Universities and transport operators come later, after the pilot.",
  ] },
  swot: { speaker: "Houcine", lines: [
    "Our SWOT.",
    "Strengths: matching in three languages and by photo, measured results, privacy, and two paid lines.",
    "Weaknesses: a new service whose reports must grow, a team of two, and contracts still to sign.",
    "Opportunities: a large mobile audience, hotel guests far from home, and other businesses after hotels.",
    "Threats: copycats, fraud, or a delayed parcel. Our response: hotels first, promotion in three areas, free reporting, and we measure every result.",
  ] },
  organization: { speaker: "Houcine", lines: [
    "The software produces the service: it does the repetitive work in under a second, and people only take the decisions. No stock, no premises.",
    "We are two founders. Abdelmounaim leads technology; I lead product and partners. Our partners are hotels, a courier, Chargily for payments, and Algerian hosting.",
    "We stay unpaid during the pilot. The company phase adds two developers, hotel support staff, and an accountant.",
  ] },
  revenue: { speaker: "Houcine", lines: [
    "Our rule: reporting, searching and claiming are always free. Finders never pay, and hotels never pay.",
    "Our main revenue is the hotel courier return. From Oran to Algiers, the courier is passed on at cost; our fee is five hundred dinars, a hundred and fifty go to the hotel, and about three hundred and thirty-three stay with us.",
    "Our second line is the public platform: owners pay to unlock a suggested match. Two hundred dinars for one, five hundred for three, or twelve hundred for ten, paid by EDAHABIA or CIB card.",
  ] },
  costs: { speaker: "Houcine", lines: [
    "The pilot costs about eighteen thousand three hundred dinars a month: servers in Algeria, legal fees and basic marketing. The company phase costs about two hundred and fifty-nine thousand a month, mostly salaries.",
    "Over five years, the optimistic case builds almost fourteen million dinars. Even the pessimistic case turns positive in year five.",
    "To form the company, we need about two point two four million dinars, mostly six months of running costs. That is within the range of ANADE and the Startup Label.",
  ] },
  breakeven: { speaker: "Houcine", lines: [
    "When do we break even?",
    "Hotels carry the model. Each courier return leaves about three hundred and thirty-three dinars, so thirty-six partner hotels at two returns a month, or only six hotels at ten, cover the whole pilot.",
    "Unlocks add a second line: in the optimistic case, they cover the pilot from about seven hundred reports a month. The real lever is the number of returns per hotel, and the pilot measures it from the first hotels.",
  ] },
  canvas: { speaker: "Houcine", lines: [
    "Here is the whole model on one page.",
    "Our customers: hotel guests and owners pay; finders and hotels use it for free.",
    "Our value: the platform does the comparing for them.",
    "Channels: the web and hotel QR codes.",
    "Relationships: self-service and alerts.",
    "Revenue: hotel deliveries first, then unlocks.",
    "Resources: the engine and the pool of reports.",
    "Activities: running the platform and signing hotels.",
    "Partners: hotels, a courier, Chargily, and Algerian hosts.",
    "And costs: about eighteen thousand three hundred dinars a month for the pilot.",
  ] },
  roadmap: { speaker: "Houcine", lines: [
    "Our roadmap. Today, the prototype is built and measured.",
    "In year one, we sign our first hotels in Bouira, Algiers and Adrar, open the platform across Algeria, and start courier returns.",
    "Then we form the company, add cities and hotels, and offer the service to airports, stations and shopping centres.",
    "In two to five years: a trusted national service, measured by the objects returned to their owners.",
    "We need three things: first hotels and users, a registered activity with live payments, and about two point two four million dinars. Abdelmounaim will conclude.",
  ] },
  conclusion: { speaker: "Abdelmounaim", lines: [
    "To conclude: Sabtou compares lost and found reports automatically, by meaning and by photo, in three languages. It is built and measured, and its model is clear: free for users and hotels, paid by hotel deliveries and unlocks. With Sabtou, Amina's and Karim's reports meet in under a second. We are ready for the pilot.",
    "Thank you for your attention. We welcome your questions.",
  ] },

  // Appendix: shown only if a question calls for it.
  appendix: { speaker: "", lines: ["Appendix: open the slide that answers the question, then come back here."] },
  scoring: { speaker: "", lines: ["If asked how a percentage is produced: details can only strengthen a pair that already looks alike; they never create one. Shown from 55 %, alert from 70 %."] },
  calibration: { speaker: "", lines: ["If asked about photos: the image model rates almost any two photos as similar, so below 0.65 now counts as no evidence. The confirmed pairs keep 60 to 85 %."] },
  hoteltest: { speaker: "", lines: ["Thesis Table 5.6. The test set was written before the first run, with look-alike items on purpose."] },
  performance: { speaker: "", lines: ["Thesis Table 5.7. Three-quarters of the memory is the two AI models; this sizes the servers."] },
  security: { speaker: "", lines: ["If asked about privacy: contact is shared only after approval; locked suggestions are stripped on the server."] },
  infrastructure: { speaker: "", lines: ["Thesis Chapter 4: one server for the pilot, seven for a regional company, eleven nationally."] },
  costdetail: { speaker: "", lines: ["Thesis Tables 6.3 and 6.4: 18,271 DZD a month for the pilot, 259,074 for the company."] },
  forecast: { speaker: "", lines: ["Thesis Tables 6.5 and 6.6: optimistic +13.96 M DZD cumulative; pessimistic positive in year five."] },
  risks: { speaker: "", lines: ["Each risk has a response already designed in the platform or in the plan."] },
  phases: { speaker: "", lines: ["The six phases of the project, from the architecture to the thesis."] },
  flow: { speaker: "", lines: ["The platform does the repetitive work; people take every decision."] },
  hotelscreens: { speaker: "", lines: ["The real screens of Sabtou Hotels: register, request form, poster, and parcel tracking in Arabic."] },
};
