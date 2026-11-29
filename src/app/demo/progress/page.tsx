import { ProgressScreen } from "../../(app)/(tabs)/progress/ProgressScreen";
import { demoToday } from "../data";

export const dynamic = "force-dynamic";

// Progress in the simulated example: Now (est.) 81.8, Projected today 82.0, On plan, 38% of the way.
export default function DemoProgressPage() {
  const { today, data, days } = demoToday();
  return (
    <ProgressScreen
      fields={data.fields}
      today={today}
      startDate={data.startDate}
      checkIns={data.checkIns}
      days={days}
      readOnly
      dayHref={(date) => `/demo/progress/day/${date}`}
      profileHref="/demo/profile"
    />
  );
}
