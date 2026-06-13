import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { trpc } from "@/lib/trpc";
import { 
  FileText, Download, ChevronLeft, Calendar, 
  TrendingUp, Activity, PieChart as PieIcon,
  Table as TableIcon, FileDown, ArrowDownRight, ArrowUpRight
} from "lucide-react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, 
  Tooltip, ResponsiveContainer, LineChart, Line, AreaChart, Area
} from 'recharts';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { toast } from "sonner";
import { useMemo } from "react";

export default function Reports() {
  const { user } = useAuth();
  const { data: reportData, isLoading } = trpc.progress.getReportData.useQuery(undefined, { enabled: !!user });

  const metrics = useMemo(() => {
    if (!reportData) return null;

    // Weekly metrics (last 7 days of logs)
    const weekNutrition = reportData.nutritionHistory.slice(-7);
    const totalCalories = weekNutrition.reduce((sum, n) => sum + n.totalCalories, 0);
    const avgProtein = weekNutrition.length > 0 
      ? weekNutrition.reduce((sum, n) => sum + parseFloat(n.totalProtein as any), 0) / weekNutrition.length 
      : 0;

    // Monthly metrics (weight change)
    const weightLogs = reportData.metrics;
    let weightChange = 0;
    if (weightLogs.length >= 2) {
      weightChange = parseFloat(weightLogs[0].weight as any) - parseFloat(weightLogs[weightLogs.length - 1].weight as any);
    }

    // Measurement changes
    const mLogs = reportData.measurements;
    let waistChange = 0;
    if (mLogs.length >= 2) {
      waistChange = parseFloat(mLogs[0].waist as any) - parseFloat(mLogs[mLogs.length - 1].waist as any);
    }

    return {
      totalCalories,
      avgProtein: Math.round(avgProtein),
      weightChange: weightChange.toFixed(1),
      waistChange: waistChange.toFixed(1)
    };
  }, [reportData]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0f172a] flex items-center justify-center">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  if (!user || !reportData) return null;

  const exportPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(22);
    doc.text("ZENITH FIT - PERFORMANCE REPORT", 14, 20);
    
    doc.setFontSize(12);
    doc.text(`User: ${user.name || user.email}`, 14, 30);
    doc.text(`Generated: ${new Date().toLocaleDateString()}`, 14, 37);

    // Stats Summary
    doc.setFontSize(16);
    doc.text("Stats Summary", 14, 50);
    const stats = [
      ["Total Workouts", reportData.stats?.totalCompleted.toString() || "0"],
      ["This Week %", `${reportData.stats?.weekCompletion}%` || "0%"],
      ["This Month %", `${reportData.stats?.monthCompletion}%` || "0%"],
      ["Weekly Calories", metrics?.totalCalories.toString() || "0"],
      ["Avg Protein", `${metrics?.avgProtein}g` || "0g"],
    ];
    autoTable(doc, {
      startY: 55,
      head: [['Metric', 'Value']],
      body: stats,
    });

    // Workout History
    doc.setFontSize(16);
    doc.text("Recent Workout History", 14, (doc as any).lastAutoTable.finalY + 15);
    const history = reportData.history.map((h: any) => [h.date, h.dayOfWeek, `${h.completionPercentage}%`, h.isCompleted ? "YES" : "NO"]);
    autoTable(doc, {
      startY: (doc as any).lastAutoTable.finalY + 20,
      head: [['Date', 'Day', 'Completion', 'Done']],
      body: history,
    });

    doc.save("Zenith_Fit_Report.pdf");
    toast.success("PDF Report downloaded!");
  };

  const exportCSV = () => {
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "Type,Date,Value1,Value2,Value3,Value4,Value5\n";
    
    reportData.history.forEach((h: any) => {
      csvContent += `Workout,${h.date},${h.dayOfWeek},${h.completionPercentage},${h.isCompleted}\n`;
    });
    
    reportData.measurements.forEach((m: any) => {
      csvContent += `Measurement,${m.date},${m.chest},${m.waist},${m.arms},${m.shoulders},${m.thighs}\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "Zenith_Fit_Data.csv");
    document.body.appendChild(link);
    link.click();
    toast.success("CSV Data exported!");
  };

  const completionData = reportData.history.map((h: any) => ({
    date: h.date.split('-').slice(1).join('/'),
    percentage: parseFloat(h.completionPercentage as any)
  })).slice(-14);

  return (
    <div className="min-h-screen bg-[#0f172a] text-white">
      <header className="sticky top-0 z-50 bg-[#0f172a]/80 backdrop-blur-md border-b border-white/5 py-4 px-6">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-600/20">
              <FileText className="text-white w-6 h-6" />
            </div>
            <h1 className="text-2xl font-black tracking-tighter">ZENITH <span className="text-indigo-500">REPORTS</span></h1>
          </div>
          
          <Link href="/">
            <Button variant="ghost" className="text-gray-400 hover:text-white hover:bg-white/5 font-bold">
              <ChevronLeft className="w-4 h-4 mr-2" /> DASHBOARD
            </Button>
          </Link>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-10">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-12 gap-6">
          <div>
            <h2 className="text-4xl font-black mb-2">Performance Analytics</h2>
            <p className="text-gray-400 font-bold uppercase tracking-widest text-sm">Review your progress and export data</p>
          </div>
          <div className="flex gap-3">
            <Button onClick={exportCSV} variant="outline" className="border-white/10 hover:bg-white/5 font-bold rounded-xl h-12">
              <TableIcon className="w-5 h-5 mr-2" /> EXPORT CSV
            </Button>
            <Button onClick={exportPDF} className="bg-indigo-600 hover:bg-indigo-700 text-white font-black rounded-xl h-12 px-6 shadow-lg shadow-indigo-600/20">
              <FileDown className="w-5 h-5 mr-2" /> DOWNLOAD PDF
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mb-10">
           <SummaryStat label="WEEKLY CALORIES" value={metrics?.totalCalories || 0} unit="KCAL" icon={<Calendar className="text-indigo-400" />} />
           <SummaryStat label="AVG PROTEIN" value={metrics?.avgProtein || 0} unit="G" icon={<Activity className="text-emerald-400" />} />
           <SummaryStat 
             label="WEIGHT CHANGE" 
             value={`${Number(metrics?.weightChange) > 0 ? '+' : ''}${metrics?.weightChange}`} 
             unit="KG" 
             icon={Number(metrics?.weightChange) <= 0 ? <ArrowDownRight className="text-emerald-400" /> : <ArrowUpRight className="text-orange-400" />} 
           />
           <SummaryStat 
             label="WAIST CHANGE" 
             value={`${Number(metrics?.waistChange) > 0 ? '+' : ''}${metrics?.waistChange}`} 
             unit="CM" 
             icon={Number(metrics?.waistChange) <= 0 ? <ArrowDownRight className="text-emerald-400" /> : <ArrowUpRight className="text-orange-400" />} 
           />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-10">
          <Card className="bg-white/5 border-white/10 p-8 rounded-[2rem] lg:col-span-2">
            <h3 className="font-black text-xl mb-8 flex items-center gap-2">
              <Activity className="text-indigo-400" /> COMPLETION TREND (LAST 14 DAYS)
            </h3>
            <div className="h-64 w-full">
              {completionData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={completionData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
                    <XAxis dataKey="date" stroke="#64748b" fontSize={10} axisLine={false} tickLine={false} />
                    <YAxis stroke="#64748b" fontSize={10} axisLine={false} tickLine={false} tickFormatter={(val) => `${val}%`} />
                    <Tooltip 
                      cursor={{ fill: '#ffffff05' }}
                      contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '12px' }}
                    />
                    <Bar dataKey="percentage" fill="#6366f1" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-gray-500 italic">No activity data available</div>
              )}
            </div>
          </Card>

          <Card className="bg-white/5 border-white/10 p-8 rounded-[2rem]">
            <h3 className="font-black text-xl mb-8 flex items-center gap-2">
              <TrendingUp className="text-emerald-400" /> OVERALL PROGRESS
            </h3>
            <div className="space-y-8">
              <SummaryItem label="TOTAL WORKOUTS" value={reportData.stats?.totalCompleted || 0} color="text-indigo-400" />
              <SummaryItem label="EFFICIENCY" value={`${reportData.stats?.weekCompletion || 0}%`} color="text-emerald-400" />
              <SummaryItem label="CONSISTENCY" value={`${reportData.stats?.monthCompletion || 0}%`} color="text-blue-400" />
              <SummaryItem label="AWARDS" value={reportData.achievements.length || 0} color="text-yellow-400" />
            </div>
          </Card>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <Card className="bg-white/5 border-white/10 p-8 rounded-[2rem]">
            <h3 className="font-black text-xl mb-6 flex items-center gap-2">
              <PieIcon className="text-pink-400" /> MEASUREMENT LOGS
            </h3>
            <div className="space-y-4">
              {reportData.measurements.slice(0, 5).map((m: any, i: number) => (
                <div key={i} className="flex justify-between items-center p-4 bg-white/2 rounded-2xl border border-white/5">
                  <div>
                    <p className="text-[10px] font-black text-gray-500 uppercase">{new Date(m.date).toLocaleDateString()}</p>
                    <p className="font-black">Chest: {m.chest}cm | Waist: {m.waist}cm</p>
                  </div>
                  <ChevronLeft className="w-4 h-4 text-gray-600 rotate-180" />
                </div>
              ))}
              {reportData.measurements.length === 0 && (
                <p className="text-center text-gray-500 italic py-10">No measurements logged yet</p>
              )}
            </div>
          </Card>

          <Card className="bg-white/5 border-white/10 p-8 rounded-[2rem]">
            <h3 className="font-black text-xl mb-6 flex items-center gap-2">
              <Calendar className="text-blue-400" /> MONTHLY HISTORY
            </h3>
            <div className="space-y-4">
              {reportData.history.slice(0, 5).map((h: any, i: number) => (
                <div key={i} className="flex justify-between items-center p-4 bg-white/2 rounded-2xl border border-white/5">
                  <div>
                    <p className="text-[10px] font-black text-gray-500 uppercase">{h.date}</p>
                    <p className="font-black">{h.dayOfWeek.toUpperCase()}</p>
                  </div>
                  <div className={`px-3 py-1 rounded-lg text-[10px] font-black ${h.isCompleted ? 'bg-emerald-500/20 text-emerald-400' : 'bg-orange-500/20 text-orange-400'}`}>
                    {h.isCompleted ? 'COMPLETED' : `${Math.round(parseFloat(h.completionPercentage as any))}%`}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </main>
    </div>
  );
}

function SummaryItem({ label, value, color }: { label: string, value: string | number, color: string }) {
  return (
    <div>
      <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1">{label}</p>
      <p className={`text-4xl font-black ${color}`}>{value}</p>
    </div>
  );
}

function SummaryStat({ label, value, unit, icon }: { label: string, value: string | number, unit: string, icon: React.ReactNode }) {
  return (
    <Card className="bg-white/5 border-white/10 p-6 rounded-3xl flex items-center gap-4">
      <div className="p-3 bg-white/5 rounded-2xl">{icon}</div>
      <div>
        <p className="text-[10px] font-black text-gray-500 uppercase">{label}</p>
        <div className="flex items-baseline gap-1">
          <span className="text-2xl font-black">{value}</span>
          <span className="text-[10px] text-gray-500 font-bold">{unit}</span>
        </div>
      </div>
    </Card>
  );
}
