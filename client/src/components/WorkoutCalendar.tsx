import React, { useState } from "react";
import { Calendar } from "@/components/ui/calendar";
import { Card } from "@/components/ui/card";
import { trpc } from "@/lib/trpc";
import { motion } from "framer-motion";
import { CheckCircle2, Circle, Activity } from "lucide-react";

export function WorkoutCalendar({ onSelectDate }: { onSelectDate?: (date: Date) => void }) {
  const [date, setDate] = useState<Date | undefined>(new Date());
  const month = date ? `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}` : "";
  
  const { data: history } = trpc.progress.getMonthlyHistory.useQuery(
    { month },
    { enabled: !!month }
  );

  const handleSelect = (newDate: Date | undefined) => {
    setDate(newDate);
    if (newDate && onSelectDate) {
      onSelectDate(newDate);
    }
  };

  const modifiers = {
    completed: history?.filter((h: any) => h.isCompleted).map((h: any) => new Date(h.date)) || [],
    partial: history?.filter((h: any) => !h.isCompleted && parseFloat(h.completionPercentage as any) > 0).map((h: any) => new Date(h.date)) || [],
  };

  const modifiersStyles = {
    completed: { color: 'white', backgroundColor: '#10b981' },
    partial: { color: 'white', backgroundColor: '#f59e0b' },
  };

  return (
    <Card className="bg-white/5 border-white/10 p-6 rounded-[2rem] backdrop-blur-sm">
      <div className="flex items-center gap-3 mb-6">
        <Activity className="text-purple-500 w-5 h-5" />
        <h3 className="font-black text-xl">ACTIVITY</h3>
      </div>
      
      <div className="flex justify-center mb-6">
        <Calendar
          mode="single"
          selected={date}
          onSelect={handleSelect}
          modifiers={modifiers}
          modifiersStyles={modifiersStyles}
          className="rounded-md border-0"
        />
      </div>

      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-emerald-500 rounded-full" />
          <span className="text-xs font-bold text-gray-400">100% COMPLETED</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-amber-500 rounded-full" />
          <span className="text-xs font-bold text-gray-400">PARTIAL WORKOUT</span>
        </div>
      </div>
    </Card>
  );
}
