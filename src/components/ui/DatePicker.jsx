import { format } from "date-fns";
import { Calendar as CalendarIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

export function DatePicker({ range, id, setStartDate, setEndDate }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          data-empty={!range?.from}
          className="data-[empty=true]:text-muted-foreground w-full justify-start text-left font-normal"
        >
          <CalendarIcon />
          {range?.from ? (
            range.to ? (
              `${format(range.from, "PP")} - ${format(range.to, "PP")}`
            ) : (
              format(range.from, "PP")
            )
          ) : (
            <span>Pick a date</span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0">
        <Calendar
          id={id}
          mode="range"
          selected={range}
          onSelect={(range) => {
            // Clicking the chosen day again clears the range. A range of one
            // day ends where it starts.
            setStartDate(range?.from ?? "");
            setEndDate(range?.to ?? range?.from ?? "");
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
