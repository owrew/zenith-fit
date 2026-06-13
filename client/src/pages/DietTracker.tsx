import { useEffect, useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { trpc } from "@/lib/trpc";
import { 
  Utensils, Plus, Trash2, ChevronLeft, ChevronRight, 
  Apple, Flame, Target, LogOut, Pencil, PieChart as PieIcon,
  Activity, Zap, Info
} from "lucide-react";
import { Link } from "wouter";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import { 
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip 
} from 'recharts';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export default function DietTracker() {
  const { user, loading: authLoading, logout } = useAuth();
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [isAddMealOpen, setIsAddMealOpen] = useState(false);
  const [editingMeal, setEditingMeal] = useState<any>(null);
  const [isEditTargetsOpen, setIsEditTargetsOpen] = useState(false);
  
  const [newMeal, setNewMeal] = useState({
    mealName: "",
    time: "",
    calories: 0,
    protein: 0,
    carbs: 0,
    fats: 0,
    description: ""
  });

  const [targets, setTargets] = useState({
    calories: 3200,
    protein: 210,
  });

  const utils = trpc.useUtils();

  const { data: meals, refetch: refetchMeals } = trpc.nutrition.getDailyMeals.useQuery(
    { date: selectedDate },
    { enabled: !!user }
  );

  const { data: nutrition, refetch: refetchNutrition } = trpc.nutrition.getDailyNutrition.useQuery(
    { date: selectedDate },
    { enabled: !!user }
  );

  useEffect(() => {
    if (nutrition) {
      setTargets({
        calories: nutrition.targetCalories || 3200,
        protein: Number(nutrition.targetProtein) || 210,
      });
    }
  }, [nutrition]);

  const addMealMutation = trpc.nutrition.addMeal.useMutation({
    onSuccess: () => {
      toast.success("Meal added to your plan!");
      setIsAddMealOpen(false);
      setNewMeal({ mealName: "", time: "", calories: 0, protein: 0, carbs: 0, fats: 0, description: "" });
      refetchMeals();
      refetchNutrition();
    }
  });

  const addQuickProteinMutation = trpc.nutrition.addQuickProtein.useMutation({
    onSuccess: () => {
      toast.success("Protein logged!");
      refetchNutrition();
    }
  });

  const updateMealMutation = trpc.nutrition.updateMeal.useMutation({
    onSuccess: () => {
      toast.success("Meal details updated");
      setEditingMeal(null);
      refetchMeals();
      refetchNutrition();
    }
  });

  const deleteMealMutation = trpc.nutrition.deleteMeal.useMutation({
    onSuccess: () => {
      toast.success("Meal removed");
      refetchMeals();
      refetchNutrition();
    }
  });

  const updateTargetsMutation = trpc.nutrition.updateNutritionTargets.useMutation({
    onSuccess: () => {
      toast.success("Daily targets updated");
      setIsEditTargetsOpen(false);
      refetchNutrition();
    }
  });

  const handleAddMeal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMeal.mealName) {
      toast.error("What did you eat?");
      return;
    }
    addMealMutation.mutate({ ...newMeal, date: selectedDate });
  };

  const handleEditMeal = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingMeal) {
      updateMealMutation.mutate({ 
        mealId: editingMeal.id, 
        date: selectedDate, 
        mealName: editingMeal.mealName,
        calories: editingMeal.calories,
        protein: editingMeal.protein,
        carbs: editingMeal.carbs,
        fats: editingMeal.fats,
        description: editingMeal.description,
        time: editingMeal.time
      });
    }
  };

  const handleUpdateTargets = (e: React.FormEvent) => {
    e.preventDefault();
    updateTargetsMutation.mutate({ 
      date: selectedDate, 
      targetCalories: targets.calories, 
      targetProtein: targets.protein 
    });
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  if (!user) return null;

  const proteinPercentage = Math.min(100, (Number(nutrition?.totalProtein) / Number(nutrition?.targetProtein)) * 100);
  const caloriesPercentage = Math.min(100, (Number(nutrition?.totalCalories) / Number(nutrition?.targetCalories)) * 100);

  const macroData = [
    { name: 'Protein', value: Math.round(Number(nutrition?.totalProtein) * 4) || 0, color: '#3b82f6' },
    { name: 'Carbs', value: Math.round(Number(nutrition?.totalCarbs) * 4) || 0, color: '#eab308' },
    { name: 'Fats', value: Math.round(Number(nutrition?.totalFats) * 9) || 0, color: '#ec4899' },
  ].filter(d => d.value > 0);

  const proteinRemaining = Math.max(0, Number(nutrition?.targetProtein) - Number(nutrition?.totalProtein));
  const caloriesRemaining = Math.max(0, Number(nutrition?.targetCalories) - Number(nutrition?.totalCalories));

  return (
    <div className="min-h-screen bg-[#0f172a] text-white">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-[#0f172a]/80 backdrop-blur-md border-b border-white/5 py-4 px-6">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-600/20">
              <Utensils className="text-white w-6 h-6" />
            </div>
            <h1 className="text-2xl font-black tracking-tighter">ZENITH <span className="text-emerald-500">DIET</span></h1>
          </div>
          
          <div className="flex items-center gap-4">
            <Link href="/">
              <Button variant="ghost" className="text-gray-400 hover:text-white hover:bg-white/5 font-bold">
                WORKOUTS
              </Button>
            </Link>
            <Button 
              variant="outline" 
              onClick={() => logout()}
              className="border-white/10 hover:bg-white/5 text-gray-400"
            >
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-10 relative">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          
          {/* Left Column: Macro Overview */}
          <div className="lg:col-span-1 space-y-8">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center justify-center gap-4 mb-8"
            >
              <Button 
                variant="ghost" 
                size="icon"
                onClick={() => {
                  const d = new Date(selectedDate);
                  d.setDate(d.getDate() - 1);
                  setSelectedDate(d.toISOString().split('T')[0]);
                }}
                className="text-white hover:bg-white/5"
              >
                <ChevronLeft className="h-6 w-6" />
              </Button>
              <div className="bg-white/5 px-6 py-3 rounded-2xl text-white font-black border border-white/10">
                {new Date(selectedDate).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' }).toUpperCase()}
              </div>
              <Button 
                variant="ghost" 
                size="icon"
                onClick={() => {
                  const d = new Date(selectedDate);
                  d.setDate(d.getDate() + 1);
                  setSelectedDate(d.toISOString().split('T')[0]);
                }}
                className="text-white hover:bg-white/5"
              >
                <ChevronRight className="h-6 w-6" />
              </Button>
            </motion.div>

            {/* Quick Protein Tracker */}
            <Card className="bg-white/5 border-white/10 p-8 rounded-[2rem] backdrop-blur-sm">
              <h3 className="font-black text-xl mb-6 flex items-center gap-2">
                <Zap className="text-blue-400" /> QUICK PROTEIN
              </h3>
              <div className="grid grid-cols-2 gap-3">
                {[10, 20, 25, 50].map(amount => (
                  <Button 
                    key={amount}
                    onClick={() => addQuickProteinMutation.mutate({ date: selectedDate, amount })}
                    className="bg-blue-600/10 hover:bg-blue-600/20 text-blue-400 font-black border-blue-500/20 h-12 rounded-xl"
                  >
                    +{amount}g
                  </Button>
                ))}
              </div>
            </Card>

            {/* Remaining Targets */}
            <Card className="bg-emerald-500/5 border-emerald-500/10 p-8 rounded-[2rem] backdrop-blur-sm">
              <h3 className="font-black text-xl mb-6 flex items-center gap-2 text-emerald-400">
                <Target className="w-5 h-5" /> REMAINING
              </h3>
              <div className="space-y-6">
                <div className="flex justify-between items-end">
                  <div>
                    <p className="text-[10px] font-black text-gray-500 uppercase">CALORIES</p>
                    <p className="text-2xl font-black">{caloriesRemaining}</p>
                  </div>
                  <p className="text-gray-500 font-bold mb-1">KCAL</p>
                </div>
                <div className="flex justify-between items-end">
                  <div>
                    <p className="text-[10px] font-black text-gray-500 uppercase">PROTEIN</p>
                    <p className="text-2xl font-black">{Math.round(proteinRemaining)}</p>
                  </div>
                  <p className="text-gray-500 font-bold mb-1">GRAMS</p>
                </div>
              </div>
            </Card>

            {/* Calories Progress */}
            <Card className="bg-white/5 border-white/10 p-8 rounded-[2rem] backdrop-blur-sm overflow-hidden relative">
              <div className="absolute top-0 right-0 w-32 h-32 bg-orange-500/10 blur-3xl rounded-full translate-x-10 -translate-y-10" />
              <div className="flex justify-between items-start mb-6 relative z-10">
                <div>
                  <p className="text-gray-500 text-xs font-black uppercase tracking-widest mb-1">ENERGY CONSUMPTION</p>
                  <div className="flex items-baseline gap-2">
                    <span className="text-4xl font-black">{nutrition?.totalCalories || 0}</span>
                    <span className="text-gray-500 font-bold">/ {nutrition?.targetCalories} KCAL</span>
                  </div>
                </div>
                <div className="p-3 bg-orange-500/20 rounded-2xl border border-orange-500/20">
                  <Flame className="w-6 h-6 text-orange-500" />
                </div>
              </div>
              <div className="relative h-4 bg-white/5 rounded-full mb-4 overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${caloriesPercentage}%` }}
                  className="absolute inset-0 bg-gradient-to-r from-orange-500 to-red-500 rounded-full"
                />
              </div>
              <p className="text-gray-400 text-sm font-bold">{Math.round(caloriesPercentage)}% of daily target reached</p>
            </Card>

            {/* Protein Progress */}
            <Card className="bg-white/5 border-white/10 p-8 rounded-[2rem] backdrop-blur-sm overflow-hidden relative">
              <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 blur-3xl rounded-full translate-x-10 -translate-y-10" />
              <div className="flex justify-between items-start mb-6 relative z-10">
                <div>
                  <p className="text-gray-500 text-xs font-black uppercase tracking-widest mb-1">PROTEIN INTAKE</p>
                  <div className="flex items-baseline gap-2">
                    <span className="text-4xl font-black">{Math.round(Number(nutrition?.totalProtein) || 0)}G</span>
                    <span className="text-gray-500 font-bold">/ {nutrition?.targetProtein}G</span>
                  </div>
                </div>
                <div className="p-3 bg-blue-500/20 rounded-2xl border border-blue-500/20">
                  <Apple className="w-6 h-6 text-blue-500" />
                </div>
              </div>
              <div className="relative h-4 bg-white/5 rounded-full mb-4 overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${proteinPercentage}%` }}
                  className="absolute inset-0 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full"
                />
              </div>
              <p className="text-gray-400 text-sm font-bold">{Math.round(proteinPercentage)}% of muscle building goal</p>
            </Card>

            {/* Macro Breakdown Chart */}
            <Card className="bg-white/5 border-white/10 p-8 rounded-[2rem] backdrop-blur-sm">
              <h3 className="font-black text-xl mb-6 flex items-center gap-2">
                <PieIcon className="text-emerald-400" /> MACRO CALORIES
              </h3>
              <div className="h-48 w-full relative">
                {macroData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={macroData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {macroData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <RechartsTooltip 
                        contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '12px', color: '#fff' }}
                        itemStyle={{ color: '#fff' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-gray-500 italic">No meals logged yet</div>
                )}
              </div>
              <div className="flex justify-between mt-6">
                <div className="text-center">
                  <div className="w-3 h-3 bg-blue-500 rounded-full mx-auto mb-1" />
                  <p className="text-[10px] font-black text-gray-500 uppercase">PRO</p>
                  <p className="font-bold">{Math.round(Number(nutrition?.totalProtein) || 0)}g</p>
                </div>
                <div className="text-center">
                  <div className="w-3 h-3 bg-yellow-500 rounded-full mx-auto mb-1" />
                  <p className="text-[10px] font-black text-gray-500 uppercase">CARB</p>
                  <p className="font-bold">{Math.round(Number(nutrition?.totalCarbs) || 0)}g</p>
                </div>
                <div className="text-center">
                  <div className="w-3 h-3 bg-pink-500 rounded-full mx-auto mb-1" />
                  <p className="text-[10px] font-black text-gray-500 uppercase">FAT</p>
                  <p className="font-bold">{Math.round(Number(nutrition?.totalFats) || 0)}g</p>
                </div>
              </div>
            </Card>
          </div>

          {/* Right Column: Meal Logging */}
          <div className="lg:col-span-2 space-y-8">
            <div className="flex justify-between items-center">
              <h2 className="text-3xl font-black tracking-tight">Daily Meals</h2>
              <div className="flex gap-3">
                <Button 
                  variant="outline"
                  onClick={() => setIsEditTargetsOpen(true)}
                  className="border-white/10 hover:bg-white/5 font-bold rounded-xl"
                >
                  TARGETS
                </Button>
                <Dialog open={isAddMealOpen} onOpenChange={setIsAddMealOpen}>
                  <DialogTrigger asChild>
                    <Button className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-lg shadow-emerald-600/20 px-6">
                      <Plus className="w-5 h-5 mr-2" /> ADD MEAL
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="bg-[#0f172a] border-white/10 text-white rounded-3xl">
                    <DialogHeader>
                      <DialogTitle className="text-2xl font-black">NEW MEAL</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={handleAddMeal} className="space-y-4 py-4">
                      <div className="space-y-2">
                        <Label className="text-gray-400 font-bold uppercase text-xs">Name</Label>
                        <Input 
                          placeholder="e.g. Morning Protein Shake" 
                          className="bg-white/5 border-white/10"
                          value={newMeal.mealName}
                          onChange={(e) => setNewMeal({...newMeal, mealName: e.target.value})}
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label className="text-gray-400 font-bold uppercase text-xs">Calories</Label>
                          <Input 
                            type="number"
                            className="bg-white/5 border-white/10"
                            value={newMeal.calories || ""}
                            onChange={(e) => setNewMeal({...newMeal, calories: parseInt(e.target.value) || 0})}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label className="text-gray-400 font-bold uppercase text-xs">Protein (g)</Label>
                          <Input 
                            type="number"
                            className="bg-white/5 border-white/10"
                            value={newMeal.protein || ""}
                            onChange={(e) => setNewMeal({...newMeal, protein: parseInt(e.target.value) || 0})}
                          />
                        </div>
                      </div>
                      <Button type="submit" className="w-full bg-emerald-600 font-black h-12 rounded-xl">SAVE MEAL</Button>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>
            </div>

            <AnimatePresence mode="popLayout">
              <div className="space-y-4">
                {meals && meals.length > 0 ? (
                  meals.map((meal: any) => (
                    <motion.div
                      layout
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      key={meal.id}
                    >
                      <Card className="bg-white/5 border-white/10 p-6 rounded-3xl hover:bg-white/10 transition-colors group">
                        <div className="flex justify-between items-center">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-1">
                              <span className="bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-lg text-[10px] font-black tracking-widest uppercase">
                                {meal.time || "LOGGED"}
                              </span>
                              <h3 className="text-xl font-black text-white">{meal.mealName}</h3>
                            </div>
                            <p className="text-gray-500 font-medium text-sm mb-4">{meal.description || "No notes added"}</p>
                            
                            <div className="flex gap-6">
                              <MacroBadge label="KCAL" value={meal.calories} color="text-orange-400" />
                              <MacroBadge label="PRO" value={`${Math.round(Number(meal.protein))}g`} color="text-blue-400" />
                              <MacroBadge label="CARB" value={`${Math.round(Number(meal.carbs))}g`} color="text-yellow-400" />
                              <MacroBadge label="FAT" value={`${Math.round(Number(meal.fats))}g`} color="text-pink-400" />
                            </div>
                          </div>
                          
                          <div className="flex gap-2">
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              onClick={() => setEditingMeal(meal)}
                              className="text-gray-500 hover:text-blue-400 hover:bg-blue-500/10 rounded-xl"
                            >
                              <Pencil className="w-5 h-5" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              onClick={() => deleteMealMutation.mutate({ mealId: meal.id, date: selectedDate })}
                              className="text-gray-500 hover:text-red-400 hover:bg-red-500/10 rounded-xl"
                            >
                              <Trash2 className="w-5 h-5" />
                            </Button>
                          </div>
                        </div>
                      </Card>
                    </motion.div>
                  ))
                ) : (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="py-20 text-center bg-white/5 rounded-[2rem] border-2 border-dashed border-white/5"
                  >
                    <p className="text-gray-500 font-black text-xl italic uppercase tracking-tighter">No food logs for this day</p>
                  </motion.div>
                )}
              </div>
            </AnimatePresence>

            {/* Nutrition Tip */}
            <Card className="bg-emerald-500/10 border border-emerald-500/20 p-8 rounded-[2rem] flex gap-6 items-start">
              <div className="p-4 bg-emerald-500/20 rounded-2xl">
                <Zap className="w-8 h-8 text-emerald-500" />
              </div>
              <div>
                <h3 className="text-emerald-400 font-black text-xl mb-2">FUEL YOUR POTENTIAL</h3>
                <p className="text-emerald-100/60 font-medium leading-relaxed">
                  Consuming protein within 2 hours after your workout significantly improves muscle protein synthesis. 
                  Aim for a mix of complex carbs and lean protein to optimize recovery.
                </p>
              </div>
            </Card>
          </div>
        </div>
      </main>

      {/* Edit Targets Dialog */}
      <Dialog open={isEditTargetsOpen} onOpenChange={setIsEditTargetsOpen}>
        <DialogContent className="bg-[#0f172a] border-white/10 text-white rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black">EDIT TARGETS</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUpdateTargets} className="space-y-6 py-4">
            <div className="space-y-2">
              <Label className="text-gray-400 font-bold uppercase text-xs">Daily Calorie Goal</Label>
              <Input 
                type="number" 
                value={targets.calories} 
                onChange={(e) => setTargets({...targets, calories: parseInt(e.target.value) || 0})}
                className="bg-white/5 border-white/10 h-14 text-2xl font-black" 
              />
            </div>
            <div className="space-y-2">
              <Label className="text-gray-400 font-bold uppercase text-xs">Daily Protein Goal (G)</Label>
              <Input 
                type="number" 
                value={targets.protein} 
                onChange={(e) => setTargets({...targets, protein: parseInt(e.target.value) || 0})}
                className="bg-white/5 border-white/10 h-14 text-2xl font-black" 
              />
            </div>
            <Button type="submit" className="w-full bg-blue-600 font-black h-12 rounded-xl uppercase">Update Plan</Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Meal Dialog */}
      <Dialog open={!!editingMeal} onOpenChange={(open) => !open && setEditingMeal(null)}>
        <DialogContent className="bg-[#0f172a] border-white/10 text-white rounded-3xl sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black">EDIT MEAL</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEditMeal} className="space-y-6 py-4">
            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-2 col-span-2">
                <Label className="text-gray-400 font-bold uppercase text-xs">Meal Name</Label>
                <Input 
                  value={editingMeal?.mealName || ""}
                  onChange={(e) => setEditingMeal({...editingMeal, mealName: e.target.value})}
                  className="bg-white/5 border-white/10 h-12"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-gray-400 font-bold uppercase text-xs">Calories</Label>
                <Input 
                  type="number"
                  value={editingMeal?.calories || 0}
                  onChange={(e) => setEditingMeal({...editingMeal, calories: parseInt(e.target.value) || 0})}
                  className="bg-white/5 border-white/10 h-12"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-gray-400 font-bold uppercase text-xs">Protein (g)</Label>
                <Input 
                  type="number"
                  value={editingMeal?.protein || 0}
                  onChange={(e) => setEditingMeal({...editingMeal, protein: parseInt(e.target.value) || 0})}
                  className="bg-white/5 border-white/10 h-12"
                />
              </div>
            </div>
            <Button type="submit" className="w-full bg-blue-600 font-black h-12 rounded-xl" disabled={updateMealMutation.isPending}>
              {updateMealMutation.isPending ? "UPDATING..." : "SAVE CHANGES"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function MacroBadge({ label, value, color }: any) {
  return (
    <div className="flex flex-col">
      <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest">{label}</span>
      <span className={`text-lg font-black ${color}`}>{value}</span>
    </div>
  );
}
