import { useQueryClient } from "@tanstack/react-query";
import { format, subDays, startOfDay, isSameDay } from "date-fns";
import confetti from "canvas-confetti";
import { Flame, Calendar as CalendarIcon, CheckCircle2, Circle } from "lucide-react";
import { 
  useGetMe, 
  useGetHabits, 
  useGetTodayCompletions, 
  useGetStreaks, 
  useGetHeatmapData,
  useToggleCompletion,
  getGetTodayCompletionsQueryKey,
  getGetHeatmapDataQueryKey,
  getGetStreaksQueryKey,
  getGetHabitProgressQueryKey,
  getGetWeeklyStatsQueryKey
} from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export default function Dashboard() {
  const queryClient = useQueryClient();
  const { data: user } = useGetMe();
  const { data: habits, isLoading: loadingHabits } = useGetHabits();
  const { data: completions, isLoading: loadingCompletions } = useGetTodayCompletions();
  const { data: streaks, isLoading: loadingStreaks } = useGetStreaks();
  const { data: heatmapData } = useGetHeatmapData();

  const toggleMutation = useToggleCompletion({
    mutation: {
      onSuccess: (res) => {
        if (res.completed) {
          confetti({
            particleCount: 100,
            spread: 70,
            origin: { y: 0.6 },
            colors: ['#22c55e', '#10b981', '#4ade80']
          });
        }
        // Invalidate all related queries
        queryClient.invalidateQueries({ queryKey: getGetTodayCompletionsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetHeatmapDataQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetStreaksQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetHabitProgressQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetWeeklyStatsQueryKey() });
      }
    }
  });

  const activeHabits = habits?.filter(h => h.isActive) || [];
  const completedIds = new Set(completions?.map(c => c.habitId) || []);
  
  const todayStr = format(new Date(), 'EEEE, MMMM do');
  const progress = activeHabits.length > 0 ? Math.round((completedIds.size / activeHabits.length) * 100) : 0;

  // Heatmap generation
  const today = startOfDay(new Date());
  const heatmapDays = Array.from({ length: 365 }, (_, i) => {
    const d = subDays(today, 364 - i);
    return d;
  });

  const getHeatmapColor = (date: Date) => {
    if (!heatmapData) return "bg-muted/50";
    const str = format(date, 'yyyy-MM-dd');
    const dayData = heatmapData.find(d => d.date.startsWith(str));
    if (!dayData || dayData.count === 0) return "bg-muted/50";
    
    const ratio = dayData.count / dayData.total;
    if (ratio < 0.3) return "bg-primary/30";
    if (ratio < 0.6) return "bg-primary/60";
    if (ratio < 0.9) return "bg-primary/80";
    return "bg-primary";
  };

  if (loadingHabits || loadingStreaks || loadingCompletions) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-32 w-full rounded-2xl" />
        <div className="grid md:grid-cols-3 gap-6">
          <Skeleton className="h-64 rounded-2xl col-span-2" />
          <Skeleton className="h-64 rounded-2xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-10">
      {/* Hero Welcome */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">
            Good morning, {user?.name?.split(' ')[0]}!
          </h1>
          <p className="text-muted-foreground mt-1 flex items-center gap-2">
            <CalendarIcon className="w-4 h-4" /> {todayStr}
          </p>
        </div>
        
        {/* Current Streak Badge */}
        <div className="bg-gradient-to-br from-orange-500/10 to-red-500/10 border border-orange-500/20 px-6 py-4 rounded-2xl flex items-center gap-4">
          <div className="bg-gradient-to-br from-orange-400 to-red-500 text-white p-3 rounded-xl shadow-lg shadow-orange-500/30">
            <Flame className="w-6 h-6" />
          </div>
          <div>
            <div className="text-sm font-semibold text-orange-600/80 uppercase tracking-wider">Current Streak</div>
            <div className="text-2xl font-display font-extrabold text-foreground">
              {streaks?.currentStreak || 0} <span className="text-lg text-muted-foreground font-sans font-medium">Days</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Today's Habits */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-display font-bold text-foreground">Today's Habits</h2>
            <div className="text-sm font-medium text-muted-foreground bg-muted px-3 py-1 rounded-full">
              {completedIds.size} / {activeHabits.length} Done
            </div>
          </div>
          
          {/* Progress Bar */}
          <div className="h-3 bg-muted rounded-full overflow-hidden">
            <div 
              className="h-full bg-primary transition-all duration-1000 ease-out rounded-full" 
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className="space-y-3 mt-6">
            {activeHabits.length === 0 ? (
              <Card className="border-dashed border-2 bg-transparent shadow-none">
                <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                  <Target className="w-12 h-12 text-muted-foreground/50 mb-4" />
                  <p className="text-lg font-medium text-foreground">No active habits yet</p>
                  <p className="text-muted-foreground mb-4">Start by creating your first daily habit.</p>
                </CardContent>
              </Card>
            ) : (
              activeHabits.map((habit) => {
                const isDone = completedIds.has(habit.id);
                return (
                  <div 
                    key={habit.id}
                    onClick={() => toggleMutation.mutate({ data: { habitId: habit.id } })}
                    className={cn(
                      "group p-4 rounded-2xl border transition-all duration-300 cursor-pointer flex items-center justify-between bg-card",
                      isDone 
                        ? "border-primary/30 shadow-sm bg-primary/5" 
                        : "border-border hover:border-primary/30 hover:shadow-md hover:-translate-y-0.5"
                    )}
                  >
                    <div className="flex items-center gap-4">
                      <div 
                        className={cn(
                          "w-12 h-12 rounded-xl flex items-center justify-center text-2xl shadow-sm transition-all",
                          isDone ? "opacity-70 scale-95 grayscale" : "scale-100"
                        )}
                        style={{ backgroundColor: `${habit.color}20` }} // 20 hex is 12% opacity
                      >
                        {habit.icon}
                      </div>
                      <div>
                        <h3 className={cn(
                          "font-semibold text-lg transition-colors",
                          isDone ? "text-muted-foreground line-through decoration-primary/50" : "text-foreground group-hover:text-primary"
                        )}>
                          {habit.name}
                        </h3>
                        {habit.description && (
                          <p className="text-sm text-muted-foreground">{habit.description}</p>
                        )}
                      </div>
                    </div>
                    <button 
                      className={cn(
                        "w-8 h-8 rounded-full flex items-center justify-center transition-all",
                        isDone ? "text-primary" : "text-muted-foreground/30 group-hover:text-primary/50"
                      )}
                    >
                      {isDone ? <CheckCircle2 className="w-8 h-8 drop-shadow-sm" /> : <Circle className="w-8 h-8" />}
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column / Heatmap Overview */}
        <div className="space-y-6">
          <h2 className="text-2xl font-display font-bold text-foreground">Activity Map</h2>
          <Card className="shadow-lg shadow-black/5 rounded-2xl overflow-hidden border-border/50">
            <CardContent className="p-6">
              <div className="flex gap-1 overflow-x-auto pb-2 scrollbar-thin flex-row-reverse" dir="rtl">
                {/* We render an actual grid for the 365 days. 7 rows. */}
                <div className="grid grid-rows-7 grid-flow-col gap-1 w-max" dir="ltr">
                  {heatmapDays.map((date, i) => (
                    <div 
                      key={i} 
                      className={cn("w-3 h-3 rounded-[2px] transition-colors hover:ring-2 hover:ring-foreground/20", getHeatmapColor(date))}
                      title={`${format(date, 'MMM d, yyyy')}`}
                    />
                  ))}
                </div>
              </div>
              <div className="mt-6 flex items-center justify-between text-xs text-muted-foreground font-medium">
                <span>Less</span>
                <div className="flex gap-1">
                  <div className="w-3 h-3 rounded-[2px] bg-muted/50" />
                  <div className="w-3 h-3 rounded-[2px] bg-primary/30" />
                  <div className="w-3 h-3 rounded-[2px] bg-primary/60" />
                  <div className="w-3 h-3 rounded-[2px] bg-primary/80" />
                  <div className="w-3 h-3 rounded-[2px] bg-primary" />
                </div>
                <span>More</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
