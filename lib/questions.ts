export type Question = { text: string; options: string[] };

export const LETTERS = ["A", "B", "C", "D", "E", "F", "G", "H"] as const;
export const RELATIONSHIPS = ["Family", "Friend", "Colleague", "Other"] as const;

export const QUESTIONS: Question[] = [
  {
    text: "What happy nature do you wish Baby No. 2 inherits?",
    options: [
      "Always smiling and spreading happiness",
      "Kind-hearted and caring",
      "Intelligent and super curious",
      "Calm, peaceful and well-behaved",
    ],
  },
  {
    text: "What naughty nature would you love the baby to have?",
    options: [
      "A little mischievous troublemaker",
      "Master of innocent-looking expressions",
      "Always playing pranks on everyone",
      "Expert at escaping bedtime",
    ],
  },
  {
    text: "What special talent should Baby No. 2 possess?",
    options: [
      "Make everyone dance with cuteness",
      "Become a little genius",
      "Become a professional food lover",
      "Master the art of convincing parents",
    ],
  },
  {
    text: "What should be the baby's biggest strength?",
    options: [
      "Fearless and adventurous",
      "Smart and clever",
      "Loving and compassionate",
      "Confident and independent",
    ],
  },
  {
    text: "Who do you think Baby No. 2 will trouble the most?",
    options: [
      "Mom – No personal time anymore!",
      "Dad – Goodbye peaceful weekends!",
      "Elder sibling – Competition begins!",
      "Grandparents – Their new full-time boss!",
    ],
  },
  {
    text: "Who will spoil Baby No. 2 the most?",
    options: ["Mom", "Dad", "Grandparents", "Mama, Mami, Uncle and Aunties!"],
  },
  {
    text: "What will Baby No. 2 demand the most?",
    options: [
      "Milk every 30 minutes",
      "Unlimited cuddles",
      "Toys and shopping",
      "Attention from everyone",
    ],
  },
  {
    text: "What will be the baby's first major achievement?",
    options: [
      "Walking before everyone expects",
      "Speaking nonstop",
      "Becoming the family entertainer",
      "Controlling the entire household",
    ],
  },
  {
    text: "What should Baby No. 2's superpower be?",
    options: [
      "Stop everyone's anger with one smile",
      "Sleep peacefully throughout the night",
      "Make parents agree to everything",
      "Turn every crying moment into laughter",
    ],
  },
  {
    text: "What kind of sibling relationship do you wish for?",
    options: [
      "Best friends forever",
      "Partners in crime",
      "Always protecting each other",
      "Friendly competitors",
    ],
  },
  {
    text: "What do you think Baby No. 2's first word will be?",
    options: ["Mama!", "Dada!", "Papa!", "Give me food!"],
  },
  {
    text: "What profession do you predict Baby No. 2 will choose?",
    options: [
      "Doctor – The family's future personal physician!",
      "Engineer – Will fix everything, including family problems!",
      "IAS / Government Officer – Rules and regulations start at home!",
      "Pilot – Always ready to fly high!",
      "Lawyer – Will argue and win every family debate!",
      "Movie Actor / Actress – Born to be a superstar!",
      "Bank Manager – Will control everyone's pocket money!",
      "Soldier – Brave, disciplined and always protective!",
    ],
  },
  {
    text: "What kind of technology do you think Baby No. 2 will be obsessed with growing up?",
    options: [
      "Smartphones and gadgets",
      "Robots and artificial intelligence",
      "Gaming consoles and virtual reality",
      "Space technology and rockets",
    ],
  },
  {
    text: "What will happen when both siblings team up?",
    options: [
      "Parents will surrender!",
      "The house will become a playground",
      "Grandparents will become referees",
      "Everyone will need a vacation!",
    ],
  },
  {
    text: "What is your ultimate wish for Baby No. 2?",
    options: [
      "A life full of happiness and laughter",
      "Great health and endless adventures",
      "Success, confidence and courage",
      "A heart full of love and kindness",
    ],
  },
];

/** The exact text stored in the sheet, e.g. "B. Kind-hearted and caring". */
export const answerText = (question: number, option: number) =>
  `${LETTERS[option]}. ${QUESTIONS[question].options[option]}`;
