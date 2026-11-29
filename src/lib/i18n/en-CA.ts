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

export const enCA = {
  app: {
    name: "Calorie Snap",
    description: "Snap your plate, see what's left today.",
  },
  somethingWentWrong: "Something went wrong. Please try again.",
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
    title: "Simulated example",
    placeholder: "The simulated example is coming soon.",
    back: "Back",
  },
  today: {
    title: "Today",
    placeholder: "Your day will show here soon.",
  },
  progress: {
    title: "Progress",
    placeholder: "Your progress will show here soon.",
  },
  scan: {
    title: "Snap your food",
    placeholder: "The camera is coming soon.",
    cancel: "Cancel",
  },
  foods: {
    title: "Foods",
    placeholder: "Your food list will show here soon.",
  },
  profile: {
    title: "Profile",
    placeholder: "Your details and daily numbers will show here soon.",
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
  format: { longDate, aboutWeeks, kg, number },
} as const;
