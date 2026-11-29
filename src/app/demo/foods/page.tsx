import { DEMO_FOODS } from "@/lib/demo/example";
import { FoodsReadOnly } from "../../(app)/FoodsReadOnly";

// Foods in the simulated example.
export default function DemoFoodsPage() {
  return <FoodsReadOnly foods={DEMO_FOODS} />;
}
