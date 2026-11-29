import { Card } from "@/components/Card";
import { enCA } from "@/lib/i18n/en-CA";

/** Foods in the simulated example (CS-21): the example's list, nothing to change. */
export function FoodsReadOnly({ foods }: { foods: readonly string[] }) {
  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="font-title text-title font-bold leading-tight tracking-tight">{enCA.foods.title}</h1>
        <p className="text-muted">{enCA.foods.intro}</p>
      </div>
      <Card className="flex flex-col gap-3">
        <h2 className="font-semibold">{enCA.foodList.listTitle(foods.length)}</h2>
        <ul className="flex flex-wrap gap-2">
          {foods.map((name) => (
            <li key={name} className="flex min-h-touch items-center rounded-chip bg-primary px-4 text-[15px] font-medium text-white">
              {name}
            </li>
          ))}
        </ul>
        <p className="text-label text-muted">{enCA.demo.readOnly}</p>
      </Card>
    </>
  );
}
