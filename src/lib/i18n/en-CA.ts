// Every user-facing string (Canadian English) and the number and date formatters.
// Components never hard-code copy: they read it from here. Q12: the app name is this one string.
// CS-20: a test (src/lib/rules/tone.test.ts) checks every string here for banned words.
import type { ErrorCode, IsoDate } from "@/lib/rules/types";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** "April 14, 2027" (CS-07). */
function longDate(date: IsoDate): string {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  return `${MONTHS[m - 1]} ${d}, ${y}`;
}

/** "about 20 weeks" / "about 8.5 weeks" / "about 1 week": one decimal, whole numbers without ".0" (CS-07). */
function aboutWeeks(weeks: number): string {
  const n = Number.isInteger(weeks) ? String(weeks) : weeks.toFixed(1);
  return `about ${n} ${weeks === 1 ? "week" : "weeks"}`;
}

/** "10.0 kg": weights always with one decimal. */
const kg = (value: number) => `${value.toFixed(1)} kg`;

/** "1,580": thousands separators. */
const number = (value: number) => value.toLocaleString("en-CA");

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "Tuesday, Nov 24" (Today's date line). */
function dayTitle(date: IsoDate): string {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  return `${WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]}, ${SHORT_MONTHS[m - 1]} ${d}`;
}

/** "Sun, Nov 22" (Daily history). */
function shortDay(date: IsoDate): string {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  return `${WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]!.slice(0, 3)}, ${SHORT_MONTHS[m - 1]} ${d}`;
}

/** "Sep 29" (chart labels). */
function monthDay(date: IsoDate): string {
  const [, m, d] = date.split("-").map(Number) as [number, number, number];
  return `${SHORT_MONTHS[m - 1]} ${d}`;
}

/** "Mar 1, 2027" (the Projection card). */
function monthDayYear(date: IsoDate): string {
  return `${monthDay(date)}, ${date.slice(0, 4)}`;
}

/** "8:10 AM" from minutes since local midnight (the prototype's clock). */
function clock(minutes: number): string {
  const h = Math.floor(minutes / 60) % 24;
  const m = minutes % 60;
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

export const enCA = {
  app: {
    name: "Calorie Snap",
    description: "Snap your plate, see what's left today.",
  },
  somethingWentWrong: "Something went wrong. Please try again.",
  /** Shown instead of a page that can't be reached (T21). */
  offline: {
    title: "We can't reach Calorie Snap",
    body: "Check your internet connection, then try again. Meals you already added are saved.",
    retry: "Try again",
  },
  /** The Home Screen tip on Today (T21). Each step is written for that phone's browsers. */
  installHint: {
    title: "Add Calorie Snap to your Home Screen",
    steps: {
      iphone: "It opens full screen, like your other apps. Tap Share, then Add to Home Screen. If you don't see Share, open the menu in Safari's address bar. If you don't see Add to Home Screen, tap View More. You may need to sign in again the first time you open it there.",
      android: "It opens full screen, like your other apps. Open your browser's ⋮ menu, then tap Add to Home screen or Install app.",
    },
    hide: "Hide this tip",
  },
  signIn: {
    title: "Sign in",
    intro: "We'll email you a 6-digit code. No password needed.",
    emailLabel: "Email",
    emailPlaceholder: "you@example.com",
    sendCode: "Email me a code",
    codeTitle: "Check your email",
    codeSent: (email: string) => `Enter the code we sent to ${email}.`,
    codeLabel: "6-digit code",
    submitCode: "Sign in",
    resend: "Send a new code",
    resendIn: (seconds: number) => `Send a new code in ${seconds} s`,
    otherEmail: "Use another email",
    errors: {
      INVALID_EMAIL: "That doesn't look like an email address.",
      INVALID_CODE: "Enter all 6 digits.",
      RESEND_TOO_SOON: (seconds: number) => `Please wait ${seconds} s before asking for another code.`,
      TOO_MANY_CODES: "Too many codes for now. Please try again in a while.",
      TOO_MANY_REQUESTS: "Too many tries. Please wait a few minutes and try again.",
      SEND_FAILED: "We couldn't send the code. Please try again.",
      CODE_REJECTED: "That code isn't right or has expired. Please check it.",
    },
  },
  start: {
    title: "What do you like to eat?",
    intro: "Add the foods you enjoy to your list. You can change it any time in the Foods tab.",
    eligibility: "For adults 18+. Not for use during pregnancy or breastfeeding.",
    continue: "Continue",
    saveList: "Save my list",
    justLooking: "Just looking? See a simulated example",
    skip: "Skip for now",
  },
  foodList: {
    addLabel: "Add a food",
    addPlaceholder: "e.g. chicken, rice, bananas",
    add: "Add",
    added: (name: string) => `Added: ${name}`,
    listTitle: (count: number) => `My food list · ${count} ${count === 1 ? "food" : "foods"}`,
    nothingYet: "Nothing yet.",
    tapToAdd: "Or tap to add",
  },
  demo: {
    banner: "Simulated example with sample data",
    startFresh: "Start fresh",
    signIn: "Sign in to start",
    readOnly: "This is the simulated example. Start fresh to log your own meals.",
  },
  today: {
    title: "Today",
    left: "left",
    over: "over",
    ringLabel: (kcal: number, over: boolean) => (over ? `${kcal} kcal over` : `${kcal} kcal left`),
    dailyLimit: "Daily limit",
    eaten: "Eaten",
    deficitSoFar: "Deficit so far",
    kcal: (value: string | number) => `${value} kcal`,
    endsNear: (kcal: number) => `Ends near ${kcal} if you eat to your limit`,
    incomplete: "Fill in your profile to see what's left today.",
    goToProfile: "Go to Profile",
    macros: "Macros",
    protein: "Protein",
    carbs: "Carbs",
    fat: "Fat",
    grams: (eaten: number, target: number) => `${eaten} / ${target} g`,
    toGo: (g: number) => `${g} g to go`,
    goalMet: "goal met",
    onTarget: "on target",
    gramsOver: (g: number) => `${g} g over`,
    tip: (g: number, kcal: number) => `You still need ${g} g protein in ${kcal} kcal. Lean options like chicken, fish, eggs or tofu fit best.`,
    suggestions: "Meal suggestions",
    suggestionsLine: (kcal: number) => `From foods you like · each fits your ${kcal} kcal left`,
    suggest: "Suggest a meal",
    another: "Suggest another",
    logThis: "Log this",
    noFoods: "Add foods you like to get ideas",
    goToFoods: "Go to Foods",
    tooLittle: "Nothing big left today · a piece of fruit or tea fits",
    noneFit: "None of the ideas from your foods fit what's left today. Add more foods you like for more ideas.",
    youLike: (foods: string[]) => `You like ${(foods.length > 1 ? `${foods.slice(0, -1).join(", ")} & ${foods.at(-1)}` : (foods[0] ?? "")).toLowerCase()}`,
    ideaTag: { balanced: "Balanced", high_protein: "High protein", light: "Light" },
    ideaMacros: (p: number, c: number, f: number) => `P ${p}g · C ${c}g · F ${f}g`,
    serving: "1 serving",
    log: "Food log",
    addFood: "+ Add food",
    addFoodLabel: "Add food",
    empty: "Nothing logged yet today. Snap your first meal.",
    snap: "Snap your food",
    mealType: { breakfast: "Breakfast", lunch: "Lunch", dinner: "Dinner", snack: "Snack" },
    mealDetail: (type: string, time: string, p: number, c: number, f: number) => `${type} · ${time} · P ${p}g · C ${c}g · F ${f}g`,
    removed: "Meal removed",
    removeFailed: "We couldn't remove that meal. Please try again.",
    undoFailed: "We couldn't put that meal back.",
    footer: (kcal: string) => `You burn about ${kcal} kcal a day. This is an estimate from your profile, used to work out your deficit.`,
  },
  progress: {
    title: "Progress",
    intro: "Estimated from the calories you log. No daily weigh-ins needed.",
    incomplete: "Fill in your profile and your goal to see your progress.",
    goToProfile: "Go to Profile",
    start: "Start",
    now: "Now (est.)",
    goal: "Goal",
    weight: "Weight",
    soFar: (kg: number) => (kg >= 0 ? `about −${kg.toFixed(1)} kg so far` : `about +${(-kg).toFixed(1)} kg so far`),
    fewDays: (logged: number) => `Log 3 days to see your weight trend. So far: ${logged} of 3.`,
    legendPlan: "Plan",
    legendYou: "You (est.)",
    legendCheckIn: "Check-in",
    legendKeepGoing: "If you keep going",
    goalLine: (kg: string) => `Goal ${kg}`,
    today: "Today",
    projectedToday: "Projected today",
    youToday: "You today",
    difference: "Difference",
    status: { on_plan: "On plan", ahead: "Ahead of plan", behind: "Behind plan" },
    way: (percent: number, kg: string) => `${percent}% of the way · about ${kg} to go`,
    projection: "Projection",
    projectionLine: (limit: number, goal: string, date: string, pace: string) =>
      `Stick to ${limit} kcal a day and you reach ${goal} around ${date}. That is about ${pace} kg a week.`,
    averageLine: (kcal: number) => `So far you have averaged a ${kcal} kcal daily deficit.`,
    reached: "You've reached your goal weight.",
    checkIn: "Check-in",
    lastWeighIn: (when: string, date: string, due: boolean) =>
      due ? `Last weigh-in was ${when} (${date}). A quick check keeps the estimate honest.` : `Last weigh-in was ${when} (${date}).`,
    ago: (days: number) => (days === 0 ? "today" : days === 1 ? "yesterday" : days < 14 ? `${days} days ago` : `${Math.floor(days / 7)} weeks ago`),
    weightToday: "Today's weight",
    save: "Save",
    checkInSaved: "Saved. Your numbers are updated.",
    planVsYou: "Plan vs you",
    planVsYouLine: {
      on_plan: "On plan · You are right where your plan says you should be.",
      ahead: "Ahead of plan · You are below your plan line.",
      behind: "Behind plan · that's OK, small steps.",
    },
    encouragementTitle: "A thought for today",
    another: "Show another",
    /** Q19: 12 lines for the owner to approve. None mention weight lost or eating less. */
    encouragement: [
      "Small steps, every day. You are doing exactly that.",
      "Showing up is the hard part, and you keep doing it.",
      "Every meal you log is something new you know about your day.",
      "Progress isn't a straight line. Keep going.",
      "You're building a habit, one day at a time.",
      "Be as kind to yourself as you'd be to a friend.",
      "Rest, water and a walk count too.",
      "Some days are easier than others. Both count.",
      "You know more about your days than you did last week.",
      "Steady beats perfect.",
      "Take a moment to notice what's going well.",
      "Tomorrow is a fresh page, whatever today was.",
    ],
    bmi: "BMI (est.)",
    bmiRange: { underweight: "Underweight range", healthy: "Healthy range", overweight: "Overweight range", obesity: "Obesity range" },
    bmiScale: (value: string, range: string) => `BMI ${value}, ${range.toLowerCase()}`,
    weighIns: (count: number) => `Weigh-ins (${count} ${count === 1 ? "entry" : "entries"})`,
    startLabel: "Start",
    change: (kg: number) => (kg === 0 ? "no change" : `${kg > 0 ? "+" : "−"}${Math.abs(kg).toFixed(1)} kg`),
    deficit: "Calorie deficit",
    vsMaintenance: (burn: string) => `vs ${burn} kcal maintenance`,
    lastFullDays: (count: number) => (count === 1 ? "Last full day" : `Last ${count} full days`),
    totalDeficit: (kcal: string) => `${kcal} kcal total deficit`,
    equals: (kg: string) => `Equals about ${kg} kg of fat lost (7,700 kcal ≈ 1 kg)`,
    noFullDays: "No full days logged in the last week yet.",
    limitLine: (limit: number, deficit: number, pace: string) =>
      `Eating to your ${limit} kcal limit every day is a ${deficit} kcal daily deficit, about ${pace} kg a week.`,
    chipValue: (deficit: number) => (deficit >= 0 ? `−${deficit}` : `+${-deficit}`),
    chipLabel: {
      day: (day: string, deficit: number) => (deficit >= 0 ? `${day}: ${deficit} kcal deficit` : `${day}: ${-deficit} kcal over what you burn`),
      notLogged: (day: string) => `${day}: not logged`,
      today: (kcal: number) => `Today: about ${kcal} kcal deficit if you eat to your limit`,
    },
    weekdayLetters: ["S", "M", "T", "W", "T", "F", "S"],
    weekdays: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
    week: "Calories this week",
    average: (kcal: number) => `avg ${kcal}/day`,
    legendUnder: "Under limit",
    legendOver: "Over limit",
    legendLimit: "Daily limit",
    barLabel: (day: string, kcal: number | null) => (kcal === null ? `${day}: not logged` : `${day}: ${kcal} kcal`),
    history: "Daily history",
    streak: (days: number) => `${days}-day streak on target`,
    tapHint: "Tap a day to see what you ate.",
    statusLabel: { under: "Under", over: "Over", too_low: "Too low", not_logged: "Not logged" },
    rowLabel: (day: string, eaten: number | null, status: string, deficit: number | null) =>
      eaten === null ? `${day}: not logged` : `${day}: ${eaten} kcal, ${status}, ${deficit !== null && deficit >= 0 ? `${deficit} kcal deficit` : `${-(deficit ?? 0)} kcal over what you burn`}`,
    chartSummary: (from: string, to: string, startKg: string, goalKg: string, now: string, checkIns: string, keepGoing: string | null) =>
      `Weight chart from ${from} to ${to}. Plan: ${startKg} down to ${goalKg}. Your estimated weight today: ${now}.` +
      (checkIns ? ` Check-ins: ${checkIns}.` : "") +
      (keepGoing ? ` If you keep going: ${goalKg} around ${keepGoing}.` : ""),
  },
  scan: {
    title: "Snap your food",
    cancel: "Cancel",
    kcalLeft: (kcal: number) => (kcal < 0 ? `${-kcal} kcal over` : `${kcal} kcal left`),
    manual: "Forgot a photo? Add it manually",
    recent: "Or log a recent meal",
    recentDetail: (kcal: number, protein: number) => `${kcal} kcal · ${protein} g protein`,
    addAgain: (name: string) => `Add ${name} again`,
    addFailed: "We couldn't add that meal. Please try again.",
    frameHint: "Fit the whole plate in the frame, shot from above.",
    shutter: "Take a photo",
    upload: "Upload",
    uploadLabel: "Upload a photo",
    reading: "Reading your photo…",
    retake: "Retake",
    addManually: "Add it manually",
    confident: (percent: number) => `Estimated from photo · ${percent}% confident`,
    lowConfidence: "Not sure about this one · check the items",
    found: "What we found",
    foundHint: "Wrong? Swap or remove items",
    itemDetail: (amount: string | null, kcal: number) => (amount ? `${amount} · ${kcal} kcal` : `${kcal} kcal`),
    swap: (name: string) => `Swap: ${name}`,
    noteTitle: "Add a note to correct the estimate:",
    noteHint: 'Photos can\'t see oil, butter or sauces. Try "cooked in butter", "no rice", "didn\'t finish" or "+150 kcal".',
    noteLabel: "Your note",
    applyNote: "Apply note",
    noteChips: {
      cooked_in_oil: "Cooked in oil",
      butter: "Butter",
      extra_cheese: "Extra cheese",
      extra_sauce: "Extra sauce",
      bigger_portion: "Bigger portion",
      smaller_portion: "Smaller portion",
      didnt_finish: "Didn't finish",
    },
    updatedAdded: (name: string, kcal: number) => `Updated: added ${name.toLowerCase()} (+${kcal} kcal)`,
    updatedScaled: (label: string) => `Updated: ${label.toLowerCase()}`,
    updatedKcal: (kcal: number) => `Updated: ${kcal > 0 ? "+" : "−"}${Math.abs(kcal)} kcal`,
    updatedFromNote: "Updated from your note",
    savedWith: (notes: string) => `Saved with this meal: "${notes}"`,
  },
  day: {
    back: "‹ Progress",
    eatenOf: (eaten: string, limit: string) => `Eaten ${eaten} / ${limit} kcal`,
    tooLow: (minimum: number) => `Below the safe minimum of ${minimum} kcal. Eating this little often can cost muscle, energy and mood.`,
    deficit: "Calorie deficit",
    kcal: (kcal: string) => `${kcal} kcal`,
    fat: (grams: number) => `That's about ${grams} g of fat burned (est.)`,
    macros: "Macros",
    short: (g: number) => `${g} g short`,
    whatYouAte: (count: number) => `What you ate · ${count} ${count === 1 ? "item" : "items"}`,
    nothing: "Nothing logged this day.",
    edit: (name: string) => `Change ${name}`,
    editTitle: "Change this meal",
    save: "Save",
    cancel: "Cancel",
    saveFailed: "We couldn't change that meal. Please try again.",
  },
  manual: {
    title: "Add it manually",
    back: "‹ Back to camera",
    searchLabel: "Search for a food or meal",
    searchPlaceholder: "e.g. pizza, oatmeal, apple",
    results: "Results",
    noResults: "Nothing found. Try another word, or quick add it below.",
    popular: "Popular foods",
    macros: (p: number, c: number, f: number) => `P ${p}g · C ${c}g · F ${f}g`,
    pick: (name: string, kcal: number) => `${name}, ${kcal} kcal`,
    quickTitle: "Not on the list? Quick add",
    quickFood: "Food",
    quickKcal: "kcal",
    continue: "Continue",
  },
  review: {
    portion: "Portion",
    portionValue: (p: number) => `${p}×`,
    less: "Decrease portion",
    more: "Increase portion",
    whichMeal: "Which meal?",
    afterLeft: (kcal: number) => `After this you'll have ${kcal} kcal left.`,
    afterOver: (kcal: number) => `After this you'll be ${kcal} kcal over your limit.`,
    add: "Add to today",
    back: "Back",
    kcal: "kcal",
  },
  foods: {
    title: "Foods",
    intro: "Keep a list of the foods you enjoy.",
    tapToAdd: "Or tap to add common foods",
  },
  profile: {
    title: "Profile",
    intro: "Your body, your goal and your daily numbers.",
    saved: "Saved",
    about: {
      title: "About you",
      subtitle: "Used to work out what your body burns",
      sex: "Sex",
      female: "Female",
      male: "Male",
      age: "Age",
      years: "years",
      height: "Height",
      cm: "cm",
      startWeight: "Start weight",
      kg: "kg",
      activity: "How active are you?",
      light: "Light",
      moderate: "Moderate",
      active: "Active",
      activityLine: { light: "Little or no exercise", moderate: "Exercise 3–5 days a week", active: "Hard exercise 6–7 days a week" },
    },
    goal: {
      title: "Your goal",
      subtitle: "How much you want to lose, and how fast",
      goalWeight: "Goal weight",
      toLose: "To lose",
      toLoseEmpty: "– kg",
      pace: "Pace",
      paceOption: (kg: number, capped: boolean) => `${kg === 1 ? "1 kg" : kg}${capped ? "*" : ""}`,
      perWeekRecommended: "Per week. Recommended for most people.",
      perWeek: "Per week.",
      capped: (cap: string) => `* Capped at ${cap} kg for you, about 1% of your body weight, to protect muscle.`,
      timelineEmpty: "Fill in your details to see your timeline.",
      timeline: (kg: string, weeks: string, date: string) => `Lose ${kg} in ${weeks}, by ${date}.`,
      reached: "You're at your goal weight.",
    },
    numbers: {
      title: "Your daily numbers",
      subtitle: "Worked out from steps 1 and 2, and used across the app",
      empty: "Fill in About you to see your numbers.",
      burn: "You burn",
      eatUpTo: "Eat up to",
      protein: "Protein",
      kcalPerDay: "kcal/day",
      gPerDay: "g/day",
      deficit: (kcal: number) => `That's a ${kcal} kcal daily deficit.`,
      capped: (cap: string) => `Pace limited to ${cap} kg a week, about 1% of your body weight. Faster loss tends to cost muscle.`,
      minimum: (minimum: number, pace: string) =>
        `Your limit stays at the safe minimum of ${minimum} kcal, so your pace is about ${pace} kg a week.`,
    },
    example: {
      title: "Example data",
      fresh: "You are starting from scratch. Load the example to see how the app looks after a few weeks.",
      viewing: "You are viewing a simulated example: 8 weeks of sample meals and check-ins. Start fresh to clear it and begin today.",
      load: "Load simulated example",
      startFresh: "Start fresh",
    },
    support: {
      title: "Food or your body feeling hard?",
      text: "You don't have to figure it out alone. In Canada, NEDIC offers a free, confidential helpline and chat about eating and body image.",
      call: "Call 1-866-633-4220",
      chat: "Chat at nedic.ca",
      medical:
        "Calorie Snap gives estimates, not medical advice. Check with a doctor before losing weight if you have a health condition or take medication.",
    },
  },
  yourData: {
    title: "Your data",
    text: "Get a copy of what you've logged, or delete your account and everything in it.",
    textDemo: "These are for your own data. The example isn't in the download. Deleting your account deletes your own data and the example.",
    download: "Download my data",
    downloadWait: "You've downloaded your data a few times just now. Please try again in 10 minutes.",
    downloadFailed: "We couldn't get your data ready. Please try again.",
    privacy: "Privacy",
    deleteButton: "Delete my account",
    deleteAsk: "Delete your account?",
    deleteAskNote: "This deletes your profile, foods, meals and check-ins for good. It can't be undone. To keep a copy, download your data first.",
    keep: "Keep my account",
    deleteConfirm: "Delete for good",
    deleting: "Deleting…",
    deleteFailed: "We couldn't delete your account, so it's still here. Please try again.",
    deleted: "Your account and what you logged are deleted.",
  },
  // Draft for the owner's review (T22, Q11). Keep it true: change it in the same PR as anything that changes what is kept or sent.
  privacy: {
    title: "Privacy",
    intro: "Calorie Snap is a private beta for adults. Here's what it keeps, what it sends to other services, and how to get a copy or delete it.",
    updated: "Last updated November 30, 2026.",
    backToProfile: "Back to Profile",
    backToSignIn: "Back to sign in",
    sections: [
      {
        title: "What we keep",
        lines: [
          "Your email address, to sign you in.",
          "Your profile: sex, age and when you entered it, height, start weight and date, how active you are, your goal and your pace.",
          "Your time zone, so your days start at midnight, and when you confirmed that Calorie Snap is right for you.",
          "The foods you like.",
          "Your meals: the name, the time, the calories and macros, the items, your notes, how the meal was added and how sure a photo estimate was.",
          "Your check-ins (your weight on a day).",
          "Each time an estimate is asked for: the time, how it went, the AI model and how much it was used. This is for the daily limit and our costs. It has no photo and no food in it.",
          "If you load the simulated example, its sample meals and check-ins, until you choose Start fresh.",
        ],
      },
      {
        title: "Why",
        lines: [
          "To work out your daily numbers, keep your log and show your progress, and to keep the app working.",
          "We don't sell your information or use it for ads.",
          "What you log isn't shown to other people who use the app. The person who runs the beta can reach the database, to keep it working.",
        ],
      },
      {
        title: "Photos and AI",
        lines: [
          "When AI estimates are on, the photo is sent to Anthropic, the company whose AI estimates the meal. If you type a note to correct an estimate, the photo is sent again with your note.",
          "We don't add your name, email, weight or account to it. Try not to include people, papers or screens in the photo, or personal details in a note.",
          "Calorie Snap doesn't store the photo. Anthropic may keep what it receives for a limited time, under its own terms.",
          "You can always add a meal without a photo.",
        ],
      },
      {
        title: "Services we use",
        lines: [
          "Supabase stores your account and what you log, in Canada, and handles sign-in.",
          "Railway runs the app, in the United States. What you enter and see passes through it.",
          "Resend sends the email with your sign-in code, so it gets your email address.",
          "Anthropic makes the AI estimates, as described above.",
          "Some of this happens outside Canada, including in the United States, where that country's laws apply to it.",
        ],
      },
      {
        title: "On your device",
        lines: [
          "Cookies keep you signed in and, during the beta, remember that you entered the beta password.",
          "Your browser keeps which meal ideas it has shown you, so they don't repeat, and whether you hid the Home Screen tip. It also keeps a page to show when Calorie Snap can't be reached, with nothing about you in it. It keeps no photos for Calorie Snap.",
          "There are no advertising or tracking cookies.",
        ],
      },
      {
        title: "Your choices",
        lines: [
          "You can see and change your profile, foods and meals in the app.",
          "Download my data, on Profile, gives you a file with your profile, foods, meals and check-ins. Your email address and the record of estimates aren't in the file: ask us if you want them.",
          "Delete my account, on Profile, deletes your account, everything you logged and the record of estimates from our database right away. We keep your information until then.",
          "The services above may keep their own records for a time, such as sign-in and email records that can include your email address. Deleting your account doesn't remove those.",
        ],
      },
      {
        title: "Questions",
        lines: [
          "To ask a question, get a correction or make a complaint, contact the person who invited you to the beta.",
          "You can also contact the Office of the Privacy Commissioner of Canada at priv.gc.ca.",
        ],
      },
    ],
  },
  tabs: {
    label: "Main",
    today: "Today",
    progress: "Progress",
    scan: "Snap your food",
    foods: "Foods",
    profile: "Profile",
  },
  chip: {
    add: (name: string) => `Add ${name}`,
    remove: (name: string) => `Remove ${name}`,
  },
  toast: {
    undo: "Undo",
  },
  /** /preview (development and staging only): sample values from the prototype. */
  preview: {
    title: "Components",
    note: "Every building block, with sample numbers from the prototype.",
    buttons: "Buttons",
    main: "Add to today",
    secondary: "Retake",
    dark: "Apply note",
    disabled: "Saving…",
    chips: "Chips",
    chipFoods: ["Chicken", "Rice", "Eggs"],
    chipExtras: ["Sauce or dressing", "Cooking oil"],
    chipNotes: ["Cooked in oil", "Didn't finish"],
    segmented: "Segmented",
    sex: "Sex",
    female: "Female",
    male: "Male",
    pace: "Pace",
    paces: ["0.25", "0.5", "0.75", "1 kg"],
    section: "Numbered section",
    sectionTitle: "About you",
    sectionSubtitle: "Used to work out what your body burns",
    ring: "Ring",
    ringUnder: "1030 kcal left",
    ringOver: "180 kcal over",
    ringLeft: "left",
    ringOverWord: "over",
    macros: "Macro bars",
    protein: "Protein",
    carbs: "Carbs",
    fat: "Fat",
    proteinDetail: "71 / 135 g · 64 g to go",
    carbsDetail: "120 / 275 g · 155 g to go",
    fatDetail: "75 / 65 g · 10 g over",
    tiles: "Tiles",
    start: "Start",
    now: "Now (est.)",
    goal: "Goal",
    rows: "Rows",
    rowTitle: "Greek yogurt & berries",
    rowDetail: "Breakfast · 8:10 AM · P 22g · C 34g · F 6g",
    rowValue: "280 kcal",
    rowTitle2: "Chicken burrito bowl",
    rowDetail2: "Lunch · 12:45 PM · P 42g · C 68g · F 18g",
    rowValue2: "620 kcal",
    toast: "Toast",
    showToast: "Show a toast",
    toastText: "Meal removed",
    darkCard: "Dark card",
    darkLine: "You burn 2830 kcal/day · Eat up to 2280 kcal/day",
  },
  gate: {
    title: "Calorie Snap is being tested",
    note: "Enter the password you were given to continue.",
    label: "Password",
    submit: "Continue",
    wrong: "That password isn't right.",
    tooMany: "Too many tries. Please wait a few minutes and try again.",
  },
  /** The copy for each rule's error code (DESIGN.md "Rules"). */
  errors: {
    NOT_ELIGIBLE: "Please confirm you're 18 or older and not pregnant or breastfeeding.",
    AGE_UNDER_18: "Calorie Snap is for adults 18 and older.",
    PROFILE_INCOMPLETE: "Fill in your details to see your numbers.",
    GOAL_NOT_BELOW: "Your goal needs to be at least 1 kg below your current weight.",
    GOAL_TOO_LOW: "That goal is below a healthy weight for your height.",
    OUT_OF_RANGE: "That number looks outside the usual range. Please check it.",
    NO_FOOD_FOUND: "We couldn't see food in this photo.",
    SCAN_LIMIT: "You've hit today's photo limit · add it manually.",
    ESTIMATE_FAILED: "We couldn't estimate this photo. You can add it manually.",
    NOTE_NOT_UNDERSTOOD: "We couldn't use that note; change the items instead.",
    FOOD_EMPTY: "Type a food to add it.",
    FOOD_DUPLICATE: "That food is already on your list.",
    FOOD_LIST_FULL: "Your list is full. Remove a food to add another.",
    MEAL_INVALID: "Something in this meal needs a look. Please check it.",
  } satisfies Record<ErrorCode, string>,
  format: { longDate, aboutWeeks, kg, number, dayTitle, clock, monthDay, monthDayYear, shortDay },
} as const;
