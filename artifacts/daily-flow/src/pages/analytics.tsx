import { 
  useGetStreaks, 
  useGetWeeklyStats, 
  useGetHabitProgress 
} from "@workspace/api-client-react";
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell
} from "recharts";
import { Flame, Trophy, CheckCircle, TrendingUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function Analytics() {
  const { data: streaks, isLoading: loadingStreaks } = useGetStreaks();
  const { data: weeklyStats, isLoading: loadingWeekly } = useGetWeeklyStats();
  const { data: habitProgress, isLoading: loadingProgress } = useGetHabitProgress();

  const statsCards = [
    { label: "Current Streak", value: streaks?.currentStreak || 0, icon: Flame, color: "text-orange-500", bg: "bg-orange-500/10" },
    { label: "Longest Streak", value: streaks?.longestStreak || 0, icon: Trophy, color: "text-yellow-500", bg: "bg-yellow-500/10" },
    { label: "Total Completions", value: streaks?.totalCompletions || 0, icon: CheckCircle, color: "text-primary", bg: "bg-primary/10" },
    { label: "Completion Rate", value: `${Math.round(streaks?.completionRate || 0)}%`, icon: TrendingUp, color: "text-blue-500", bg: "bg-blue-500/10" },
  ];

  return (
    <div className="space-y-8 pb-10">
      <div>
        <h1 className="text-3xl font-display font-bold text-foreground">Analytics</h1>
        <p className="text-muted-foreground mt-1">Visualize your progress and stay motivated.</p>
      </div>

      {/* Top Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        {statsCards.map((stat, i) => (
          <Card key={i} className="border-border/50 rounded-2xl shadow-sm hover:shadow-md transition-all">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className={`p-3 rounded-xl ${stat.bg} ${stat.color}`}>
                  <stat.icon className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-1">{stat.label}</p>
                  <h3 className="text-2xl font-display font-bold text-foreground">{stat.value}</h3>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        {/* Weekly Bar Chart */}
        <Card className="border-border/50 rounded-2xl shadow-sm">
          <CardHeader>
            <CardTitle className="font-display">This Week's Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full">
              {!loadingWeekly && weeklyStats ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={weeklyStats} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6b7280' }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6b7280' }} />
                    <Tooltip cursor={{ fill: 'rgba(0,0,0,0.05)' }} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                    <Bar dataKey="completed" fill="var(--color-primary)" radius={[4, 4, 0, 0]} maxBarSize={40} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="w-full h-full flex items-center justify-center text-muted-foreground">Loading...</div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Habit Completion Rates */}
        <Card className="border-border/50 rounded-2xl shadow-sm">
          <CardHeader>
            <CardTitle className="font-display">Habit Success Rates</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {!loadingProgress && habitProgress ? (
                habitProgress.map((hp) => (
                  <div key={hp.habitId} className="space-y-2">
                    <div className="flex justify-between items-center text-sm font-medium">
                      <span className="text-foreground">{hp.habitName}</span>
                      <span className="text-muted-foreground">{Math.round(hp.completionRate)}%</span>
                    </div>
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <div 
                        className="h-full rounded-full transition-all duration-1000 ease-out" 
                        style={{ width: `${hp.completionRate}%`, backgroundColor: hp.color }}
                      />
                    </div>
                  </div>
                ))
              ) : (
                <div className="w-full py-20 flex items-center justify-center text-muted-foreground">Loading...</div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
